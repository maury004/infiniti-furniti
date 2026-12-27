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
    notification_country_code = fields.Char(
        "Código de país por defecto",
        default="593",
        help="Prefijo aplicado a los números locales sin código de país (Ecuador: 593).",
    )
    admin_notification_phone = fields.Char(
        "WhatsApp para avisos internos",
        help="Número que recibe el aviso de nuevos pedidos. Vacío para no enviar avisos internos.",
    )

    @api.constrains("notification_country_code")
    def _check_notification_country_code(self):
        for record in self:
            code = (record.notification_country_code or "").strip()
            if code and not code.isdigit():
                raise ValidationError(
                    "El código de país debe contener solo dígitos (por ejemplo, 593)."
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
