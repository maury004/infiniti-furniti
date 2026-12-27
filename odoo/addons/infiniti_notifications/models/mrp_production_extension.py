import logging

from odoo import api, models

_logger = logging.getLogger(__name__)


class MrpProduction(models.Model):
    _inherit = "mrp.production"

    @api.model_create_multi
    def create(self, vals_list):
        productions = super().create(vals_list)
        Notification = self.env["infiniti.notification"].sudo()
        for production in productions:
            if not production.infiniti_configuration_id:
                continue
            try:
                Notification._queue_event(
                    "production_started",
                    partner=(
                        production.infiniti_configuration_id.sale_order_id.partner_id
                        or None
                    ),
                    production=production,
                    configuration=production.infiniti_configuration_id,
                )
            except Exception:
                _logger.exception(
                    "No se pudo encolar la notificación de fabricación para %s",
                    production.name,
                )
        return productions

    def button_mark_done(self):
        result = super().button_mark_done()
        Notification = self.env["infiniti.notification"].sudo()
        for production in self:
            if production.state != "done" or not production.infiniti_configuration_id:
                continue
            try:
                Notification._queue_event(
                    "production_done",
                    partner=(
                        production.infiniti_configuration_id.sale_order_id.partner_id
                        or None
                    ),
                    production=production,
                    configuration=production.infiniti_configuration_id,
                )
            except Exception:
                _logger.exception(
                    "No se pudo encolar la notificación de finalización para %s",
                    production.name,
                )
        return result
