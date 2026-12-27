import re

from odoo import fields, models

EVENT_SELECTION = [
    ("order_confirmed", "Pedido confirmado (cliente)"),
    ("production_started", "Mueble en fabricación (cliente)"),
    ("production_done", "Mueble listo (cliente)"),
    ("admin_new_order", "Nuevo pedido (aviso interno)"),
    ("delivery_location_request", "Solicitud de ubicación de entrega (cliente)"),
    ("daily_orders_summary_whatsapp", "Resumen diario de pedidos (WhatsApp)"),
    ("daily_orders_summary_email", "Resumen diario de pedidos (correo)"),
    ("delivery_location_unmatched", "Ubicación recibida sin pedido asociado"),
    ("custom", "Mensaje personalizado / prueba"),
]

TEMPLATE_CHANNEL_SELECTION = [
    ("whatsapp", "WhatsApp"),
    ("email", "Correo electrónico"),
]

PLACEHOLDER_RE = re.compile(r"\{([a-zA-Z0-9_]+)\}")


class InfinitiNotificationTemplate(models.Model):
    _name = "infiniti.notification.template"
    _description = "Plantilla de notificación"
    _order = "sequence, id"

    sequence = fields.Integer("Secuencia", default=10)
    code = fields.Selection(
        EVENT_SELECTION,
        string="Evento",
        required=True,
        index=True,
    )
    name = fields.Char("Nombre", required=True)
    channel = fields.Selection(
        TEMPLATE_CHANNEL_SELECTION,
        string="Canal",
        required=True,
        default="whatsapp",
    )
    subject = fields.Char(
        "Asunto (correo)",
        help="Asunto del correo electrónico. Admite los mismos marcadores que el cuerpo.",
    )
    body = fields.Text(
        "Mensaje",
        required=True,
        help=(
            "Cuerpo del mensaje. Para WhatsApp admite marcado *negritas* y _cursivas_. "
            "Marcadores disponibles: {customer_name}, {order_name}, {product_name}, "
            "{order_total}, {phone}, {company_name}, {production_name}, {summary_date}, "
            "{orders_count}, {orders_total}, {orders_list}, {production_pending}, "
            "{deliveries_scheduled}, {deliveries_pending_location}."
        ),
    )
    active = fields.Boolean("Activo", default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "Ya existe una plantilla para este evento.",
    )

    def render_text(self, text, values):
        def replace(match):
            value = values.get(match.group(1))
            return "" if value is None else str(value)

        return PLACEHOLDER_RE.sub(replace, text or "")

    def render(self, values):
        self.ensure_one()
        return self.render_text(self.body, values)

    def render_subject(self, values):
        self.ensure_one()
        return self.render_text(self.subject, values).strip()
