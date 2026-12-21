from odoo import fields, models


class InfinitiHardware(models.Model):
    _name = "infiniti.hardware"
    _description = "Herraje del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    color_hex = fields.Char("Color", required=True, default="#2B2B2B")
    unit_price = fields.Float("Precio por kit", required=True, default=0.0)
    weight_kg = fields.Float("Peso por kit (kg)", required=True, default=0.0)
    active = fields.Boolean(default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del herraje debe ser único.",
    )
