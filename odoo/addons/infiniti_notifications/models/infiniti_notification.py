import json
import logging
import os
import re
import urllib.error
import urllib.parse
import urllib.request

from odoo import api, fields, models

from .infiniti_notification_template import EVENT_SELECTION

_logger = logging.getLogger(__name__)

EVENT_CODES = {code for code, _label in EVENT_SELECTION}
MAX_ATTEMPTS = 3


class InfinitiNotification(models.Model):
    _name = "infiniti.notification"
    _description = "Notificación WhatsApp"
    _order = "id desc"

    event = fields.Selection(
        EVENT_SELECTION,
        string="Evento",
        required=True,
        default="custom",
        index=True,
    )
    recipient_type = fields.Selection(
        [
            ("customer", "Cliente"),
            ("admin", "Administrador"),
            ("test", "Prueba"),
        ],
        string="Destinatario",
        default="customer",
        required=True,
    )
    partner_id = fields.Many2one("res.partner", string="Cliente", ondelete="set null")
    phone = fields.Char("WhatsApp destino", index=True)
    template_id = fields.Many2one(
        "infiniti.notification.template",
        string="Plantilla",
        ondelete="set null",
    )
    body = fields.Text("Mensaje")
    state = fields.Selection(
        [
            ("queued", "En cola"),
            ("sending", "Enviando"),
            ("sent", "Enviada"),
            ("error", "Error"),
            ("skipped", "Omitida"),
        ],
        string="Estado",
        default="queued",
        required=True,
        index=True,
    )
    attempts = fields.Integer("Intentos", default=0, readonly=True)
    last_error = fields.Text("Último error", readonly=True)
    response_message_id = fields.Char("ID de mensaje", readonly=True)
    response_status = fields.Char("Estado Evolution API", readonly=True)
    sent_at = fields.Datetime("Enviada el", readonly=True)
    sale_order_id = fields.Many2one("sale.order", string="Pedido", ondelete="set null", index=True)
    configuration_id = fields.Many2one(
        "infiniti.configuration",
        string="Configuración",
        ondelete="set null",
        index=True,
    )
    production_id = fields.Many2one(
        "mrp.production",
        string="Orden de fabricación",
        ondelete="set null",
        index=True,
    )
    company_id = fields.Many2one(
        "res.company",
        string="Empresa",
        required=True,
        default=lambda self: self.env.company,
    )

    # ------------------------------------------------------------------
    # Configuración y helpers
    # ------------------------------------------------------------------
    @api.model
    def _notifications_enabled(self):
        env_flag = (os.environ.get("EVOLUTION_NOTIFICATIONS_ENABLED") or "").strip().lower()
        if env_flag in ("0", "false", "no", "off"):
            return False
        settings = self.env["infiniti.settings"].sudo().get_settings()
        return bool(settings.notifications_enabled)

    @api.model
    def _evolution_config(self):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        url = (
            settings.evolution_api_url
            or os.environ.get("EVOLUTION_API_URL")
            or "https://evapi.adtr3s.tech"
        ).strip().rstrip("/")
        instance = (
            settings.evolution_instance
            or os.environ.get("EVOLUTION_INSTANCE")
            or "Infiniti"
        ).strip()
        api_key = (
            settings.evolution_api_key or os.environ.get("EVOLUTION_API_KEY") or ""
        ).strip()
        if not url or not instance or not api_key:
            return None
        return {
            "url": url,
            "instance": instance,
            "api_key": api_key,
            "country_code": (settings.notification_country_code or "593").strip(),
            "timeout": 15,
        }

    @api.model
    def _normalize_phone(self, raw_phone, country_code="593"):
        raw = (raw_phone or "").strip()
        if not raw:
            return None
        digits = re.sub(r"\D", "", raw)
        if not digits:
            return None
        cc = re.sub(r"\D", "", country_code or "")
        if raw.startswith("+"):
            full = digits
        elif digits.startswith("00"):
            full = digits[2:]
        else:
            if digits.startswith("0"):
                digits = digits.lstrip("0")
            if cc and not digits.startswith(cc):
                full = f"{cc}{digits}"
            else:
                full = digits
        # Quita el 0 de marcación local si vino después del código de país
        # (p. ej. +593 09 8480 3554 -> 593984803554).
        if cc and full.startswith(cc) and len(full) > len(cc) and full[len(cc)] == "0":
            full = f"{cc}{full[len(cc) + 1:]}"
        if len(full) < 8 or len(full) > 15:
            return None
        return full

    @api.model
    def _partner_phone(self, partner):
        if not partner:
            return ""
        mobile = ""
        if "mobile" in partner._fields:
            mobile = partner.mobile or ""
        return (mobile or partner.phone or "").strip()

    @api.model
    def _build_context(
        self,
        partner=None,
        sale_order=None,
        production=None,
        configuration=None,
    ):
        company = (
            sale_order.company_id
            if sale_order
            else (production.company_id if production else self.env.company)
        )
        product_name = ""
        if configuration and configuration.display_name:
            product_name = configuration.display_name
        if not product_name and production and production.product_id:
            product_name = production.product_id.display_name
        if not product_name and sale_order:
            config_lines = sale_order.order_line.filtered(
                lambda line: getattr(line, "infiniti_configuration_id", False)
            )
            if config_lines:
                product_name = config_lines[0].name
            elif sale_order.order_line:
                product_name = sale_order.order_line[0].name
        return {
            "company_name": company.name or "Infiniti Furniti",
            "customer_name": partner.name if partner else "cliente",
            "order_name": (
                sale_order.name
                if sale_order
                else (production.name if production else "")
            ),
            "product_name": product_name or "tu mueble",
            "order_total": (
                sale_order.currency_id.format(sale_order.amount_total)
                if sale_order
                else ""
            ),
            "phone": self._partner_phone(partner),
            "production_name": production.name if production else "",
        }

    def _post_evolution_send_text(self, config, phone, text):
        instance = urllib.parse.quote(config["instance"], safe="")
        url = f"{config['url']}/message/sendText/{instance}"
        payload = {
            "number": phone,
            "text": text,
            "linkPreview": False,
        }
        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "apikey": config["api_key"],
                "Content-Type": "application/json",
                "User-Agent": "InfinitiFurniti-Odoo/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=config.get("timeout", 15)) as response:
                raw_body = response.read().decode("utf-8", errors="replace")
                status = response.status
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")[:500]
            raise RuntimeError(f"Evolution API HTTP {exc.code}: {body}") from exc
        except Exception as exc:
            raise RuntimeError(f"Evolution API error: {exc}") from exc
        if status >= 400:
            raise RuntimeError(f"Evolution API HTTP {status}: {raw_body[:500]}")
        try:
            return json.loads(raw_body) if raw_body else {}
        except ValueError:
            return {"raw": raw_body[:500]}

    # ------------------------------------------------------------------
    # Encolado y envío
    # ------------------------------------------------------------------
    @api.model
    def _queue_event(
        self,
        event,
        *,
        partner=None,
        sale_order=None,
        production=None,
        configuration=None,
        recipient_type="customer",
    ):
        try:
            return self._create_event_log(
                event,
                partner=partner,
                sale_order=sale_order,
                production=production,
                configuration=configuration,
                recipient_type=recipient_type,
            )
        except Exception:
            _logger.exception("No se pudo encolar la notificación %s", event)
            return self.browse()

    @api.model
    def _create_event_log(
        self,
        event,
        *,
        partner=None,
        sale_order=None,
        production=None,
        configuration=None,
        recipient_type="customer",
    ):
        if event not in EVENT_CODES:
            return self.browse()
        if not self._notifications_enabled():
            return self.browse()

        configuration = configuration or (
            production.infiniti_configuration_id if production else None
        )
        if not sale_order and configuration:
            sale_order = configuration.sale_order_id
        if not partner and sale_order:
            partner = sale_order.partner_id

        if event != "custom":
            duplicate_domain = [
                ("event", "=", event),
                ("state", "!=", "skipped"),
            ]
            if sale_order:
                duplicate_domain.append(("sale_order_id", "=", sale_order.id))
            if production:
                duplicate_domain.append(("production_id", "=", production.id))
            if recipient_type == "admin":
                duplicate_domain.append(("recipient_type", "=", "admin"))
            if self.sudo().search_count(duplicate_domain, limit=1):
                return self.browse()

        template = (
            self.env["infiniti.notification.template"]
            .sudo()
            .search([("code", "=", event), ("active", "=", True)], limit=1)
        )
        if not template:
            return self.browse()

        settings = self.env["infiniti.settings"].sudo().get_settings()
        raw_phone = ""
        if recipient_type == "admin":
            raw_phone = (
                settings.admin_notification_phone
                or os.environ.get("EVOLUTION_ADMIN_PHONE")
                or ""
            )
            if not raw_phone:
                return self.browse()
        elif partner:
            raw_phone = self._partner_phone(partner)

        phone = self._normalize_phone(raw_phone, settings.notification_country_code)
        context = self._build_context(
            partner=partner,
            sale_order=sale_order,
            production=production,
            configuration=configuration,
        )
        company = (
            sale_order.company_id
            if sale_order
            else (production.company_id if production else self.env.company)
        )
        values = {
            "event": event,
            "recipient_type": recipient_type if recipient_type in ("customer", "admin") else "test",
            "partner_id": partner.id if partner else False,
            "template_id": template.id,
            "phone": phone or raw_phone or "",
            "body": template.render(context),
            "state": "queued",
            "attempts": 0,
            "sale_order_id": sale_order.id if sale_order else False,
            "configuration_id": configuration.id if configuration else False,
            "production_id": production.id if production else False,
            "company_id": company.id,
        }
        if not phone:
            values.update(
                {
                    "state": "skipped",
                    "last_error": "El cliente no tiene un teléfono/WhatsApp válido.",
                    "attempts": MAX_ATTEMPTS,
                }
            )
        log = self.sudo().create(values)
        if phone and not self._evolution_config():
            log.write(
                {
                    "state": "error",
                    "last_error": (
                        "Evolution API no configurada: define URL, instancia y API key "
                        "en Ajustes del configurador o variables de entorno."
                    ),
                    "attempts": MAX_ATTEMPTS,
                }
            )
        return log

    @api.model
    def send_custom(
        self,
        phone,
        body,
        *,
        event="custom",
        partner=None,
        template=None,
        sale_order=None,
        production=None,
        configuration=None,
    ):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        normalized = self._normalize_phone(phone, settings.notification_country_code)
        if event not in EVENT_CODES:
            event = "custom"
        log = self.sudo().create(
            {
                "event": event,
                "recipient_type": "test",
                "partner_id": partner.id if partner else False,
                "template_id": template.id if template else False,
                "phone": normalized or (phone or ""),
                "body": body or "",
                "state": "queued",
                "attempts": 0,
                "sale_order_id": sale_order.id if sale_order else False,
                "configuration_id": configuration.id if configuration else False,
                "production_id": production.id if production else False,
                "company_id": self.env.company.id,
            }
        )
        if not normalized:
            log.write(
                {
                    "state": "skipped",
                    "last_error": "Teléfono inválido o vacío.",
                    "attempts": MAX_ATTEMPTS,
                }
            )
            return log
        if not (body or "").strip():
            log.write(
                {
                    "state": "error",
                    "last_error": "El mensaje está vacío.",
                    "attempts": MAX_ATTEMPTS,
                }
            )
            return log
        log._attempt_send()
        return log

    def _attempt_send(self):
        self.ensure_one()
        if self.state == "sent":
            return True
        self.write({"state": "sending", "attempts": (self.attempts or 0) + 1})
        config = self._evolution_config()
        if not config:
            self.write(
                {
                    "state": "error",
                    "last_error": (
                        "Evolution API no configurada: define URL, instancia y API key "
                        "en Ajustes del configurador o variables de entorno."
                    ),
                }
            )
            return False
        if not self.phone:
            self.write(
                {
                    "state": "skipped",
                    "last_error": "Sin teléfono de destino.",
                }
            )
            return False
        try:
            response = self._post_evolution_send_text(
                config,
                self.phone,
                self.body or "",
            )
        except Exception as exc:
            self.write({"state": "error", "last_error": str(exc)[:2000]})
            _logger.warning(
                "Fallo enviando notificación %s a %s: %s",
                self.event,
                self.phone,
                exc,
            )
            return False
        message = response.get("message") if isinstance(response.get("message"), dict) else {}
        key = response.get("key") if isinstance(response.get("key"), dict) else message.get("key", {})
        message_id = key.get("id") or response.get("id") or ""
        status = response.get("status") or message.get("status") or "sent"
        self.write(
            {
                "state": "sent",
                "last_error": False,
                "response_message_id": str(message_id),
                "response_status": str(status),
                "sent_at": fields.Datetime.now(),
            }
        )
        return True

    def action_send_now(self):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        for record in self.sudo():
            if record.state == "sent":
                continue
            normalized = self._normalize_phone(record.phone, settings.notification_country_code)
            if not normalized:
                record.write(
                    {
                        "state": "skipped",
                        "last_error": "Teléfono inválido o vacío.",
                        "attempts": MAX_ATTEMPTS,
                    }
                )
                continue
            if normalized != record.phone:
                record.write({"phone": normalized})
            record._attempt_send()
        return True

    @api.model
    def _cron_process_queue(self, limit=50):
        if not self._notifications_enabled():
            return 0
        logs = self.sudo().search(
            [
                ("state", "in", ["queued", "error"]),
                ("attempts", "<", MAX_ATTEMPTS),
            ],
            order="id asc",
            limit=limit,
        )
        processed = 0
        for log in logs:
            if log._attempt_send():
                processed += 1
            else:
                processed += 1
        return processed
