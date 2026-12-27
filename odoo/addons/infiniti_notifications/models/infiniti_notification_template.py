import re

from odoo import fields, models

EVENT_SELECTION = [
    ("order_confirmed", "Pedido confirmado (cliente)"),
    ("production_started", "Mueble en fabricación (cliente)"),
    ("production_done", "Mueble listo (cliente)"),
    ("admin_new_order", "Nuevo pedido (aviso interno)"),
    ("custom", "Mensaje personalizado / prueba"),
]

PLACEHOLDER_RE = re.compile(r"\{([a-zA-Z0-9_]+)\}")


class InfinitiNotificationTemplate(models.Model):
    _name = "infiniti.notification.template"
    _description = "Plantilla de notificación WhatsApp"
    _order = "sequence, id"

    sequence = fields.Integer("Secuencia", default=10)
    code = fields.Selection(
        EVENT_SELECTION,
        string="Evento",
        required=True,
        index=True,
    )
    name = fields.Char("Nombre", required=True)
    body = fields.Text(
        "Mensaje",
        required=True,
        help=(
            "Cuerpo del mensaje de WhatsApp. Admite marcado *negritas* y _cursivas_, "
            "y los marcadores {customer_name}, {order_name}, {product_name}, "
            "{order_total}, {phone}, {company_name}."
        ),
    )
    active = fields.Boolean("Activo", default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "Ya existe una plantilla para este evento.",
    )

    def render(self, values):
        self.ensure_one()

        def replace(match):
            value = values.get(match.group(1))
            return "" if value is None else str(value)

        return PLACEHOLDER_RE.sub(replace, self.body or "")
