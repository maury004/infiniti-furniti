from odoo import fields, models


class SaleOrder(models.Model):
    _inherit = "sale.order"

    infiniti_configuration_ids = fields.One2many(
        "infiniti.configuration",
        "sale_order_id",
        string="Configuraciones del configurador",
    )

    def _action_confirm(self):
        result = super()._action_confirm()
        for order in self:
            configurations = order.infiniti_configuration_ids.filtered(
                lambda config: config.state != "cancel"
            )
            if configurations:
                configurations.sudo().write({"state": "ordered"})
        return result

    def _action_cancel(self):
        result = super()._action_cancel()
        for order in self:
            configurations = order.infiniti_configuration_ids
            if configurations:
                configurations.sudo().write({"state": "cancel"})
        return result
