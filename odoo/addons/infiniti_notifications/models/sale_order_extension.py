import logging

from odoo import models

_logger = logging.getLogger(__name__)


class SaleOrder(models.Model):
    _inherit = "sale.order"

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
