from odoo import api, fields, models


class InfinitiSettings(models.Model):
    _name = "infiniti.settings"
    _description = "Configuración del configurador"

    default_board_width_mm = fields.Integer("Ancho de tablero (mm)", required=True, default=2400)
    default_board_height_mm = fields.Integer("Alto de tablero (mm)", required=True, default=3050)
    kerf_mm = fields.Float("Kerf (mm)", required=True, default=4.0)
    min_remnant_width_mm = fields.Integer("Ancho mínimo de retazo (mm)", required=True, default=150)
    min_remnant_height_mm = fields.Integer("Alto mínimo de retazo (mm)", required=True, default=150)
    margin_pct = fields.Float("Margen (%)", required=True, default=30.0)
    edge_banding_price_per_m = fields.Float("Canto (precio por metro)", required=True, default=2.5)
    currency_id = fields.Many2one(
        "res.currency",
        string="Moneda",
        required=True,
        default=lambda self: self.env.company.currency_id,
    )
    config_product_id = fields.Many2one(
        "product.product",
        string="Producto configurable",
        help="Producto de Odoo que se añade al carrito; sus impuestos se aplican al pedido.",
    )
    website_id = fields.Many2one(
        "website",
        string="Web del carrito",
        help="Si se deja vacío se usa la primera web publicada.",
    )

    @api.model
    def get_settings(self):
        settings = self.sudo().search([], order="id", limit=1)
        if not settings:
            settings = self.sudo().create({})
        return settings
