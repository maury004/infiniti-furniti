import html
import json
import logging
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, time, timedelta

import pytz

from odoo import api, fields, models
from odoo.exceptions import UserError

from .infiniti_notification_template import EVENT_SELECTION

_logger = logging.getLogger(__name__)

EVENT_CODES = {code for code, _label in EVENT_SELECTION}
MAX_ATTEMPTS = 3


class InfinitiNotification(models.Model):
    _name = "infiniti.notification"
    _description = "Notificación WhatsApp / correo"
    _order = "id desc"

    event = fields.Selection(
        EVENT_SELECTION,
        string="Evento",
        required=True,
        default="custom",
        index=True,
    )
    channel = fields.Selection(
        [
            ("whatsapp", "WhatsApp"),
            ("email", "Correo electrónico"),
        ],
        string="Canal",
        default="whatsapp",
        required=True,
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
    email_to = fields.Char("Correo destino")
    subject = fields.Char("Asunto")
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
    response_status = fields.Char("Estado externo", readonly=True)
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

    def _post_evolution_json(self, config, path, payload, timeout=None):
        url = f"{config['url']}{path}"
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
            with urllib.request.urlopen(request, timeout=timeout or config.get("timeout", 15)) as response:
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

    def _post_evolution_send_text(self, config, phone, text):
        instance = urllib.parse.quote(config["instance"], safe="")
        payload = {
            "number": phone,
            "text": text,
            "linkPreview": False,
        }
        return self._post_evolution_json(
            config,
            f"/message/sendText/{instance}",
            payload,
        )

    # ------------------------------------------------------------------
    # Encolado y envío WhatsApp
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
                ("channel", "=", "whatsapp"),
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
            "channel": "whatsapp",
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
        recipient_type="test",
    ):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        normalized = self._normalize_phone(phone, settings.notification_country_code)
        if event not in EVENT_CODES:
            event = "custom"
        if recipient_type not in ("customer", "admin", "test"):
            recipient_type = "test"
        log = self.sudo().create(
            {
                "event": event,
                "channel": "whatsapp",
                "recipient_type": recipient_type,
                "partner_id": partner.id if partner else False,
                "template_id": template.id if template else False,
                "phone": normalized or (phone or ""),
                "body": body or "",
                "state": "queued",
                "attempts": 0,
                "sale_order_id": sale_order.id if sale_order else False,
                "configuration_id": configuration.id if configuration else False,
                "production_id": production.id if production else False,
                "company_id": (
                    sale_order.company_id.id
                    if sale_order
                    else (production.company_id.id if production else self.env.company.id)
                ),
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
        if self.channel == "email":
            return self._attempt_send_email()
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

    def _attempt_send_email(self):
        self.ensure_one()
        if self.state == "sent":
            return True
        self.write({"state": "sending", "attempts": (self.attempts or 0) + 1})
        if not self.email_to:
            self.write(
                {
                    "state": "skipped",
                    "last_error": "Sin correo de destino configurado.",
                }
            )
            return False
        mail_server = self.env["ir.mail_server"].sudo().search([("active", "=", True)], limit=1)
        if not mail_server:
            self.write(
                {
                    "state": "error",
                    "last_error": (
                        "No hay servidor SMTP configurado en Odoo (Ajustes → Técnico → "
                        "Correo saliente) para enviar el resumen por correo."
                    ),
                }
            )
            return False
        company = self.company_id or self.env.company
        email_from = (
            company.email
            or self.env.user.email
            or self.env["ir.config_parameter"].sudo().get_param("mail.default.from")
            or mail_server.smtp_user
            or "noreply@localhost"
        )
        body_html = (
            "<div style='font-family:Arial,sans-serif;font-size:14px;line-height:1.5'>"
            + html.escape(self.body or "").replace("\n", "<br/>")
            + "</div>"
        )
        try:
            mail = self.env["mail.mail"].sudo().create(
                {
                    "subject": self.subject or "Notificación",
                    "body_html": body_html,
                    "email_to": self.email_to,
                    "email_from": email_from,
                    "auto_delete": True,
                    "model": "infiniti.notification",
                    "res_id": self.id,
                }
            )
            mail.send(auto_commit=False, raise_exception=False)
            if mail.state == "exception" or mail.failure_reason:
                raise RuntimeError(mail.failure_reason or "Error SMTP al enviar el correo.")
        except Exception as exc:
            self.write({"state": "error", "last_error": str(exc)[:2000]})
            _logger.warning("Fallo enviando correo %s: %s", self.event, exc)
            return False
        self.write(
            {
                "state": "sent",
                "last_error": False,
                "response_status": mail.state or "sent",
                "sent_at": fields.Datetime.now(),
            }
        )
        return True

    def action_send_now(self):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        for record in self.sudo():
            if record.state == "sent":
                continue
            if record.channel == "email":
                record._attempt_send_email()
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
                ("channel", "=", "whatsapp"),
                ("state", "in", ["queued", "error"]),
                ("attempts", "<", MAX_ATTEMPTS),
            ],
            order="id asc",
            limit=limit,
        )
        processed = 0
        for log in logs:
            log._attempt_send()
            processed += 1
        return processed

    # ------------------------------------------------------------------
    # Ubicación de entrega y webhook de Evolution API
    # ------------------------------------------------------------------
    @api.model
    def send_delivery_location_request(self, order):
        order.ensure_one()
        template = (
            self.env["infiniti.notification.template"]
            .sudo()
            .search([("code", "=", "delivery_location_request"), ("active", "=", True)], limit=1)
        )
        if not template:
            return self.browse()
        settings = self.env["infiniti.settings"].sudo().get_settings()
        partner = order.partner_id
        raw_phone = self._partner_phone(partner)
        phone = self._normalize_phone(raw_phone, settings.notification_country_code)
        if not phone:
            return self.sudo().create(
                {
                    "event": "delivery_location_request",
                    "channel": "whatsapp",
                    "recipient_type": "customer",
                    "partner_id": partner.id if partner else False,
                    "template_id": template.id,
                    "phone": raw_phone or "",
                    "body": template.render(
                        self._build_context(partner=partner, sale_order=order)
                    ),
                    "state": "skipped",
                    "attempts": MAX_ATTEMPTS,
                    "last_error": "El cliente no tiene un teléfono/WhatsApp válido.",
                    "sale_order_id": order.id,
                    "company_id": order.company_id.id,
                }
            )
        body = template.render(self._build_context(partner=partner, sale_order=order))
        log = self.send_custom(
            phone,
            body,
            event="delivery_location_request",
            partner=partner,
            template=template,
            sale_order=order,
            recipient_type="customer",
        )
        if log.state == "sent":
            order.write({"infiniti_delivery_location_requested_at": fields.Datetime.now()})
        return log

    @api.model
    def _phone_matches_order(self, order, phone):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        order_phone = self._normalize_phone(
            self._partner_phone(order.partner_id),
            settings.notification_country_code,
        )
        return bool(order_phone and order_phone == phone)

    @api.model
    def _find_delivery_order_for_phone(self, phone, text="", allow_open_fallback=True):
        Order = self.env["sale.order"].sudo()
        if text:
            match = re.search(r"\b(S\d{4,})\b", text.upper())
            if match:
                order = Order.search(
                    [("name", "=", match.group(1)), ("state", "in", ("sale", "done"))],
                    limit=1,
                )
                if order and self._phone_matches_order(order, phone):
                    return order
        candidates = Order.search(
            [("state", "in", ("sale", "done"))],
            order="id desc",
            limit=150,
        )
        matched = [order for order in candidates if self._phone_matches_order(order, phone)]
        if not matched:
            return Order.browse()
        pending = [
            order
            for order in matched
            if order.infiniti_delivery_location_requested_at
            and not order.infiniti_delivery_location_received_at
        ]
        if pending:
            return pending[0]
        if not allow_open_fallback:
            requested = [
                order for order in matched if order.infiniti_delivery_location_requested_at
            ]
            return requested[0] if requested else Order.browse()
        for order in matched:
            if not order.infiniti_delivery_location_received_at:
                return order
        return matched[0]

    @api.model
    def _record_delivery_location(
        self,
        phone,
        *,
        lat=None,
        lng=None,
        address="",
        source="whatsapp_location",
        message_id="",
        allow_open_fallback=True,
    ):
        order = self._find_delivery_order_for_phone(
            phone,
            text=address if source == "whatsapp_text" else "",
            allow_open_fallback=allow_open_fallback,
        )
        if not order:
            return order
        values = {
            "infiniti_delivery_location_received_at": fields.Datetime.now(),
            "infiniti_delivery_location_source": source,
        }
        if address:
            values["infiniti_delivery_location_address"] = address[:500]
        if lat is not None and lng is not None:
            values["infiniti_delivery_location_lat"] = lat
            values["infiniti_delivery_location_lng"] = lng
        if message_id:
            values["infiniti_delivery_location_message_id"] = str(message_id)
        order.write(values)

        notes = ["Ubicación de entrega recibida por WhatsApp."]
        if address:
            notes.append(f"Dirección / referencia: {address}")
        if lat is not None and lng is not None:
            notes.append(f"Coordenadas: {lat}, {lng}")
            notes.append(f"Mapa: https://www.google.com/maps?q={lat},{lng}")
        order.message_post(body="\n".join(notes))
        return order

    def _extract_message_content(self, message):
        if not isinstance(message, dict):
            return None, None
        for wrapper in (
            "ephemeralMessage",
            "viewOnceMessage",
            "viewOnceMessageV2",
            "documentWithCaptionMessage",
        ):
            inner = message.get(wrapper)
            if isinstance(inner, dict) and isinstance(inner.get("message"), dict):
                return self._extract_message_content(inner["message"])
        location = message.get("locationMessage") or message.get("liveLocationMessage")
        if isinstance(location, dict):
            return "location", location
        text = message.get("conversation")
        if isinstance(text, str) and text.strip():
            return "text", text.strip()
        extended = message.get("extendedTextMessage")
        if isinstance(extended, dict):
            text = extended.get("text")
            if isinstance(text, str) and text.strip():
                return "text", text.strip()
        return None, None

    @api.model
    def _sender_phone_from_key(self, key, item, country_code):
        candidates = []
        for container in (key, item):
            if not isinstance(container, dict):
                continue
            for field_name in (
                "remoteJidAlt",
                "participantAlt",
                "remoteJid",
                "participant",
                "sender",
            ):
                value = container.get(field_name)
                if value:
                    candidates.append(str(value))
        for candidate in candidates:
            if candidate.endswith("@g.us") or candidate.endswith("@lid"):
                continue
            local = candidate.split("@")[0].split(":")[0]
            if not local.isdigit():
                continue
            phone = self._normalize_phone(local, country_code)
            if phone:
                return phone
        return None

    @api.model
    def _log_unmatched_location(self, phone, lat, lng, address, source, message_id):
        body_parts = [f"Ubicación recibida de +{phone} sin pedido asociado."]
        if address:
            body_parts.append(f"Dirección / referencia: {address}")
        if lat is not None and lng is not None:
            body_parts.append(f"Coordenadas: {lat}, {lng}")
            body_parts.append(f"Mapa: https://www.google.com/maps?q={lat},{lng}")
        if message_id:
            body_parts.append(f"ID de mensaje: {message_id}")
        return self.sudo().create(
            {
                "event": "delivery_location_unmatched",
                "channel": "whatsapp",
                "recipient_type": "admin",
                "phone": phone,
                "body": "\n".join(body_parts),
                "state": "skipped",
                "attempts": MAX_ATTEMPTS,
                "last_error": (
                    "No hay un pedido confirmado con ese teléfono; "
                    f"ubicación recibida por {source} sin asignar."
                ),
                "company_id": self.env.company.id,
            }
        )

    @api.model
    def _handle_evolution_webhook(self, payload):
        event = str(payload.get("event") or "").replace("_", ".").lower()
        if event != "messages.upsert":
            return []
        settings = self.env["infiniti.settings"].sudo().get_settings()
        country_code = settings.notification_country_code or "593"
        data = payload.get("data")
        items = data if isinstance(data, list) else [data]
        handled = []
        for item in items:
            if not isinstance(item, dict):
                continue
            key = item.get("key") or {}
            if key.get("fromMe"):
                continue
            phone = self._sender_phone_from_key(key, item, country_code)
            if not phone:
                continue
            kind, content = self._extract_message_content(item.get("message") or {})
            if kind == "location":
                try:
                    lat = float(content.get("degreesLatitude", content.get("latitude")))
                    lng = float(content.get("degreesLongitude", content.get("longitude")))
                except (TypeError, ValueError):
                    continue
                address = " ".join(
                    part for part in (content.get("name"), content.get("address")) if part
                ).strip() or "Ubicación compartida por WhatsApp"
                order = self._record_delivery_location(
                    phone,
                    lat=lat,
                    lng=lng,
                    address=address,
                    source="whatsapp_location",
                    message_id=key.get("id"),
                    allow_open_fallback=True,
                )
                if order:
                    handled.append((order.id, "location"))
                else:
                    self._log_unmatched_location(
                        phone,
                        lat,
                        lng,
                        address,
                        "whatsapp_location",
                        key.get("id"),
                    )
                    handled.append(("unmatched", "location"))
            elif kind == "text":
                order = self._record_delivery_location(
                    phone,
                    address=content,
                    source="whatsapp_text",
                    message_id=key.get("id"),
                    allow_open_fallback=False,
                )
                if order:
                    handled.append((order.id, "text"))
        return handled

    @api.model
    def configure_evolution_webhook(self):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        config = self._evolution_config()
        if not config:
            raise UserError(
                "Evolution API no está configurada. Revisa URL, instancia y API key."
            )
        token = (
            os.environ.get("EVOLUTION_WEBHOOK_TOKEN")
            or self.env["ir.config_parameter"].sudo().get_param("infiniti_notifications.webhook_token")
            or ""
        ).strip()
        if not token:
            raise UserError("Falta el token del webhook; actualiza el módulo para generarlo.")
        base_url = (
            settings.evolution_webhook_base_url
            or os.environ.get("EVOLUTION_WEBHOOK_BASE_URL")
            or ""
        ).strip().rstrip("/")
        if not base_url:
            raise UserError("Configura la URL pública de Odoo para webhooks.")
        webhook_url = f"{base_url}/evolution/webhook/{token}"
        instance = urllib.parse.quote(config["instance"], safe="")
        payload = {
            "webhook": {
                "enabled": True,
                "url": webhook_url,
                "events": ["MESSAGES_UPSERT"],
                "webhookByEvents": False,
                "webhookBase64": False,
            }
        }
        response = self._post_evolution_json(
            config,
            f"/webhook/set/{instance}",
            payload,
            timeout=20,
        )
        return {"url": webhook_url, "response": response}

    # ------------------------------------------------------------------
    # Resumen diario de pedidos
    # ------------------------------------------------------------------
    @api.model
    def _build_daily_summary_values(self, day, company):
        tz_name = (
            self.env.context.get("tz")
            or self.env.user.tz
            or company.partner_id.tz
            or "UTC"
        )
        try:
            tz = pytz.timezone(tz_name)
        except Exception:
            tz = pytz.utc
        local_start = tz.localize(datetime.combine(day, time.min))
        local_end = local_start + timedelta(days=1)
        start_utc = local_start.astimezone(pytz.utc).replace(tzinfo=None)
        end_utc = local_end.astimezone(pytz.utc).replace(tzinfo=None)

        Order = self.env["sale.order"].sudo()
        orders = Order.search(
            [
                ("company_id", "=", company.id),
                ("state", "in", ("sale", "done")),
                ("create_date", ">=", start_utc),
                ("create_date", "<", end_utc),
            ],
            order="create_date asc, id asc",
        )
        status_labels = dict(
            Order._fields["infiniti_delivery_status"].selection
            if "infiniti_delivery_status" in Order._fields
            else []
        )
        order_lines = []
        orders_total = 0.0
        for order in orders:
            orders_total += order.amount_total
            status_label = status_labels.get(
                order.infiniti_delivery_status, order.infiniti_delivery_status or ""
            )
            order_lines.append(
                f"• {order.name} — {order.partner_id.name or 'Cliente'} — "
                f"{order.currency_id.format(order.amount_total)} — {status_label}"
            )

        Production = self.env["mrp.production"].sudo()
        productions = Production.search(
            [
                ("company_id", "=", company.id),
                ("state", "not in", ("done", "cancel")),
            ],
            order="id desc",
            limit=20,
        )
        production_lines = []
        business_labels = (
            dict(Production._fields["infiniti_business_state"].selection)
            if "infiniti_business_state" in Production._fields
            else {}
        )
        for production in productions:
            sale_name = ""
            if (
                "infiniti_configuration_id" in production._fields
                and production.infiniti_configuration_id
                and production.infiniti_configuration_id.sale_order_id
            ):
                sale_name = production.infiniti_configuration_id.sale_order_id.name
            state_label = business_labels.get(
                getattr(production, "infiniti_business_state", False),
                production.state,
            )
            suffix = f" — {sale_name}" if sale_name else ""
            production_lines.append(f"• {production.name}{suffix} — {state_label}")

        scheduled_orders = Order.search(
            [
                ("company_id", "=", company.id),
                ("state", "in", ("sale", "done")),
                ("infiniti_delivery_scheduled_date", "!=", False),
                ("infiniti_delivery_scheduled_date", ">=", start_utc),
            ],
            order="infiniti_delivery_scheduled_date asc",
            limit=20,
        )
        scheduled_lines = []
        for order in scheduled_orders:
            scheduled_local = fields.Datetime.context_timestamp(
                self, order.infiniti_delivery_scheduled_date
            )
            address = order.infiniti_delivery_location_address or "Sin dirección"
            scheduled_lines.append(
                f"• {order.name} — {order.partner_id.name or 'Cliente'} — "
                f"{scheduled_local.strftime('%d/%m/%Y %H:%M')} — {address}"
            )

        pending_orders = Order.search(
            [
                ("company_id", "=", company.id),
                ("state", "in", ("sale", "done")),
                ("infiniti_delivery_status", "in", ["not_requested", "pending_location", "location_received"]),
            ],
            order="id desc",
            limit=20,
        )
        pending_lines = []
        for order in pending_orders:
            status_label = status_labels.get(
                order.infiniti_delivery_status, order.infiniti_delivery_status or ""
            )
            pending_lines.append(
                f"• {order.name} — {order.partner_id.name or 'Cliente'} — {status_label}"
            )

        return {
            "summary_date": day.strftime("%d/%m/%Y"),
            "company_name": company.name or "Infiniti Furniti",
            "orders_count": len(orders),
            "orders_total": company.currency_id.format(orders_total),
            "orders_list": "\n".join(order_lines) or "Sin pedidos registrados hoy.",
            "production_pending": "\n".join(production_lines) or "Sin órdenes en producción.",
            "deliveries_scheduled": "\n".join(scheduled_lines) or "Sin entregas agendadas.",
            "deliveries_pending_location": "\n".join(pending_lines)
            or "Sin entregas pendientes de ubicación.",
        }

    @api.model
    def _create_daily_summary_email_log(self, template, values, company, email_to):
        subject = template.render_subject(values)
        body = template.render(values)
        log = self.sudo().create(
            {
                "event": "daily_orders_summary_email",
                "channel": "email",
                "recipient_type": "admin",
                "template_id": template.id,
                "subject": subject,
                "body": body,
                "email_to": email_to or False,
                "state": "queued",
                "attempts": 0,
                "company_id": company.id,
            }
        )
        if not email_to:
            log.write(
                {
                    "state": "skipped",
                    "attempts": MAX_ATTEMPTS,
                    "last_error": "Sin correo destinatario configurado para el resumen diario.",
                }
            )
            return log
        log._attempt_send_email()
        return log

    @api.model
    def send_daily_summary(self, day=None, force=False, company=None):
        settings = self.env["infiniti.settings"].sudo().get_settings()
        if not force and not settings.daily_summary_enabled:
            return self.browse()
        company = company or self.env.company
        day = fields.Date.to_date(day) if day else fields.Date.context_today(self)
        values = self._build_daily_summary_values(day, company)
        logs = self.browse()
        Template = self.env["infiniti.notification.template"].sudo()

        wa_template = Template.search(
            [("code", "=", "daily_orders_summary_whatsapp"), ("active", "=", True)],
            limit=1,
        )
        if wa_template:
            phone = (
                settings.daily_summary_whatsapp_to
                or settings.admin_notification_phone
                or os.environ.get("EVOLUTION_ADMIN_PHONE")
                or ""
            ).strip()
            body = wa_template.render(values)
            if phone:
                wa_log = self.send_custom(
                    phone,
                    body,
                    event="daily_orders_summary_whatsapp",
                    template=wa_template,
                    recipient_type="admin",
                )
            else:
                wa_log = self.sudo().create(
                    {
                        "event": "daily_orders_summary_whatsapp",
                        "channel": "whatsapp",
                        "recipient_type": "admin",
                        "template_id": wa_template.id,
                        "body": body,
                        "state": "skipped",
                        "attempts": MAX_ATTEMPTS,
                        "last_error": "Sin WhatsApp configurado para el resumen diario.",
                        "company_id": company.id,
                    }
                )
            logs |= wa_log

        email_template = Template.search(
            [("code", "=", "daily_orders_summary_email"), ("active", "=", True)],
            limit=1,
        )
        if email_template:
            admin_user = self.env.ref("base.user_admin", raise_if_not_found=False) or self.env.user
            email_to = (
                settings.daily_summary_email_to
                or company.email
                or admin_user.email
                or ""
            ).strip()
            logs |= self._create_daily_summary_email_log(
                email_template, values, company, email_to
            )
        return logs

    @api.model
    def _cron_send_daily_summary(self):
        self.send_daily_summary(force=False)
        return True
