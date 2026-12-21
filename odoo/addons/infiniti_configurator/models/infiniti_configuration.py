from odoo import fields, models


class InfinitiConfiguration(models.Model):
    _name = "infiniti.configuration"
    _description = "Configuración de mueble"
    _order = "id desc"

    config_uuid = fields.Char("UUID de configuración", required=True, index=True)
    sale_order_id = fields.Many2one("sale.order", string="Carrito / pedido", ondelete="set null", index=True)
    sale_line_id = fields.Many2one("sale.order.line", string="Línea", ondelete="set null")
    catalog_version = fields.Char("Versión del catálogo")
    archetype = fields.Char("Arquetipo")
    display_name = fields.Char("Descripción")
    config_json = fields.Text("Configuración JSON")
    totals_json = fields.Text("Totales JSON")
    unit_price = fields.Float("Precio unitario sin impuestos")
    currency_id = fields.Many2one(
        "res.currency",
        default=lambda self: self.env.company.currency_id,
    )
    state = fields.Selection(
        [("cart", "En carrito"), ("ordered", "Pedido"), ("cancel", "Cancelado")],
        default="cart",
        required=True,
    )

    _config_uuid_uniq = models.Constraint(
        "unique(config_uuid)",
        "La configuración ya existe.",
    )


class InfinitiOffcut(models.Model):
    _name = "infiniti.offcut"
    _description = "Retazo reutilizable"
    _order = "id desc"

    material_id = fields.Many2one("infiniti.material", string="Material", required=True)
    thickness_mm = fields.Float("Espesor (mm)", required=True, default=18.0)
    width_mm = fields.Integer("Ancho (mm)", required=True)
    height_mm = fields.Integer("Alto (mm)", required=True)
    available = fields.Boolean("Disponible", default=True)
    location = fields.Char("Ubicación")
    config_uuid = fields.Char("Configuración origen")
    note = fields.Text("Notas")


class SaleOrderLine(models.Model):
    _inherit = "sale.order.line"

    infiniti_configuration_id = fields.Many2one(
        "infiniti.configuration",
        string="Configuración de mueble",
        ondelete="set null",
    )
