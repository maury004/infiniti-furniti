import logging

from odoo import api, fields, models
from odoo.exceptions import UserError

_logger = logging.getLogger(__name__)


class SaleOrder(models.Model):
    _inherit = "sale.order"

    infiniti_delivery_location_requested_at = fields.Datetime(
        "Ubicación solicitada el",
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_received_at = fields.Datetime(
        "Ubicación recibida el",
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_lat = fields.Float(
        "Latitud",
        digits=(10, 7),
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_lng = fields.Float(
        "Longitud",
        digits=(10, 7),
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_address = fields.Char(
        "Dirección / referencia de entrega",
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_source = fields.Selection(
        [
            ("whatsapp_location", "Ubicación de WhatsApp"),
            ("whatsapp_text", "Dirección por WhatsApp"),
        ],
        string="Origen de la ubicación",
        readonly=True,
        copy=False,
    )
    infiniti_delivery_location_message_id = fields.Char(
        "ID de mensaje de ubicación",
        readonly=True,
        copy=False,
    )
    infiniti_delivery_scheduled_date = fields.Datetime(
        "Fecha y hora de entrega",
        copy=False,
    )
    infiniti_delivery_scheduled_notes = fields.Text(
        "Notas de entrega",
        copy=False,
    )
    infiniti_delivery_status = fields.Selection(
        [
            ("not_requested", "Sin solicitar"),
            ("pending_location", "Esperando ubicación"),
            ("location_received", "Ubicación recibida"),
            ("scheduled", "Entrega agendada"),
        ],
        string="Estado de entrega",
        compute="_compute_infiniti_delivery_status",
        store=True,
        index=True,
    )
    infiniti_delivery_map_url = fields.Char(
        "Mapa de entrega",
        compute="_compute_infiniti_delivery_map_url",
    )

    @api.depends(
        "infiniti_delivery_scheduled_date",
        "infiniti_delivery_location_received_at",
        "infiniti_delivery_location_requested_at",
    )
    def _compute_infiniti_delivery_status(self):
        for order in self:
            if order.infiniti_delivery_scheduled_date:
                order.infiniti_delivery_status = "scheduled"
            elif order.infiniti_delivery_location_received_at:
                order.infiniti_delivery_status = "location_received"
            elif order.infiniti_delivery_location_requested_at:
                order.infiniti_delivery_status = "pending_location"
            else:
                order.infiniti_delivery_status = "not_requested"

    @api.depends("infiniti_delivery_location_lat", "infiniti_delivery_location_lng")
    def _compute_infiniti_delivery_map_url(self):
        for order in self:
            if order.infiniti_delivery_location_lat and order.infiniti_delivery_location_lng:
                order.infiniti_delivery_map_url = (
                    f"https://www.google.com/maps?q={order.infiniti_delivery_location_lat},{order.infiniti_delivery_location_lng}"
                )
            else:
                order.infiniti_delivery_map_url = False

    def action_request_delivery_location(self):
        self.ensure_one()
        log = self.env["infiniti.notification"].sudo().send_delivery_location_request(self)
        if not log or log.state != "sent":
            message = (
                log.last_error
                if log and log.last_error
                else "No se pudo enviar la solicitud de ubicación por WhatsApp."
            )
            raise UserError(message)
        return True

    def _action_confirm(self):
        Notification = self.env["infiniti.notification"].sudo()
        for order in self:
            try:
                Notification._queue_event(
                    "order_confirmed",
                    partner=order.partner_id,
                    sale_order=order,
                    recipient_type="customer",
                )
                Notification._queue_event(
                    "admin_new_order",
                    partner=order.partner_id,
                    sale_order=order,
                    recipient_type="admin",
                )
            except Exception:
                _logger.exception(
                    "No se pudieron encolar notificaciones de confirmación para %s",
                    order.name,
                )
        return super()._action_confirm()
