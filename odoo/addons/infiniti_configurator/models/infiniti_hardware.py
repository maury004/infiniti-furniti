from odoo import fields, models


class InfinitiHardware(models.Model):
    _name = "infiniti.hardware"
    _description = "Herraje del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    color_hex = fields.Char("Color", required=True, default="#2B2B2B")
    category = fields.Selection(
        [
            ("slide", "Corredera / kit de cajón"),
            ("hinge", "Bisagra"),
            ("handle", "Tirador"),
            ("rod", "Barra de colgar"),
            ("rod_support", "Soporte de barra"),
            ("leg", "Pata"),
            ("grommet", "Pasacables"),
            ("hanger", "Percha / gancho"),
            ("wall_fixing", "Fijación de pared"),
            ("adjustable_foot", "Pie regulable"),
            ("lighting", "Iluminación LED"),
            ("other", "Otro"),
        ],
        string="Categoría",
        required=True,
        default="slide",
    )
    uom = fields.Selection(
        [("unit", "Unidad"), ("m", "Metro")],
        string="Unidad de medida",
        required=True,
        default="unit",
    )
    unit_price = fields.Float("Precio unitario", required=True, default=0.0)
    weight_kg = fields.Float("Peso por unidad (kg)", required=True, default=0.0)
    active = fields.Boolean(default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del herraje debe ser único.",
    )
