import os

from odoo import api, fields, models
from odoo.exceptions import ValidationError


class InfinitiSettings(models.Model):
    _inherit = "infiniti.settings"

    notifications_enabled = fields.Boolean(
        "Activar notificaciones WhatsApp",
        default=True,
        help=(
            "Envía avisos automáticos por WhatsApp al confirmar pedidos y al iniciar "
            "o terminar la fabricación."
        ),
    )
    evolution_api_url = fields.Char(
        "URL de Evolution API",
        default="https://evapi.adtr3s.tech",
        help="Si se deja vacía se usa la variable de entorno EVOLUTION_API_URL.",
    )
    evolution_instance = fields.Char(
        "Instancia de Evolution API",
        default="Infiniti",
        help="Instancia de WhatsApp conectada en Evolution API.",
    )
    evolution_api_key = fields.Char(
        "API key de Evolution API",
        help="Si se deja vacía se usa la variable de entorno EVOLUTION_API_KEY.",
    )
    evolution_webhook_base_url = fields.Char(
        "URL pública de Odoo para webhooks",
        default=lambda self: os.environ.get("EVOLUTION_WEBHOOK_BASE_URL")
        or "https://taller.adtr3s.tech",
        help="URL base pública desde la que Evolution API llamará a /evolution/webhook/<token>.",
    )
    evolution_forward_webhook_url = fields.Char(
        "Reenviar webhook a",
        help=(
            "URL opcional (p. ej. n8n) que recibe una copia de cada webhook de Evolution API "
            "después de procesarlo en Odoo. Si está vacía se usa EVOLUTION_FORWARD_WEBHOOK_URL."
        ),
    )
    evolution_webhook_url = fields.Char(
        "URL de webhook en Odoo",
        compute="_compute_evolution_webhook_url",
        readonly=True,
        help="Endpoints que debe tener configurado Evolution API para esta instancia.",
    )
    notification_country_code = fields.Char(
        "Código de país por defecto",
        default="593",
        help="Prefijo aplicado a los números locales sin código de país (Ecuador: 593).",
    )
    admin_notification_phone = fields.Char(
        "WhatsApp para avisos internos",
        help="Número que recibe el aviso de nuevos pedidos. Vacío para no enviar avisos internos.",
    )
    daily_summary_enabled = fields.Boolean(
        "Activar resumen diario de pedidos",
        default=True,
        help="Envía cada día el resumen de pedidos por WhatsApp y correo (según destinatarios configurados).",
    )
    daily_summary_whatsapp_to = fields.Char(
        "WhatsApp para el resumen diario",
        help="Si se deja vacío se usa el WhatsApp para avisos internos.",
    )
    daily_summary_email_to = fields.Char(
        "Correo para el resumen diario",
        help="Si se deja vacío se usa el correo de la empresa o del administrador.",
    )

    @api.constrains("notification_country_code")
    def _check_notification_country_code(self):
        for record in self:
            code = (record.notification_country_code or "").strip()
            if code and not code.isdigit():
                raise ValidationError(
                    "El código de país debe contener solo dígitos (por ejemplo, 593)."
                )

    @api.depends("evolution_webhook_base_url")
    def _compute_evolution_webhook_url(self):
        params = self.env["ir.config_parameter"].sudo()
        token = (
            os.environ.get("EVOLUTION_WEBHOOK_TOKEN")
            or params.get_param("infiniti_notifications.webhook_token")
            or ""
        ).strip()
        for record in self:
            base_url = (
                record.evolution_webhook_base_url
                or os.environ.get("EVOLUTION_WEBHOOK_BASE_URL")
                or ""
            ).strip().rstrip("/")
            record.evolution_webhook_url = (
                f"{base_url}/evolution/webhook/{token}" if base_url and token else False
            )

    def action_open_notification_test_wizard(self):
        self.ensure_one()
        phone = (
            self.admin_notification_phone
            or os.environ.get("EVOLUTION_ADMIN_PHONE")
            or ""
        )
        return {
            "type": "ir.actions.act_window",
            "name": "Enviar notificación de prueba",
            "res_model": "infiniti.notification.test.wizard",
            "view_mode": "form",
            "target": "new",
            "context": {"default_phone": phone},
        }

    def action_send_daily_summary_now(self):
        self.ensure_one()
        logs = self.env["infiniti.notification"].sudo().send_daily_summary(force=True)
        return {
            "type": "ir.actions.act_window",
            "name": "Resumen diario enviado",
            "res_model": "infiniti.notification",
            "view_mode": "list,form",
            "domain": [("id", "in", logs.ids)],
        }

    def action_configure_evolution_webhook(self):
        self.ensure_one()
        result = self.env["infiniti.notification"].sudo().configure_evolution_webhook()
        return {
            "type": "ir.actions.client",
            "tag": "display_notification",
            "params": {
                "title": "Webhook de Evolution API",
                "message": f"Webhook configurado: {result.get('url')}",
                "type": "success",
                "sticky": False,
            },
        }
