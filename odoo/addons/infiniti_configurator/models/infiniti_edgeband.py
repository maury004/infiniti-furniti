import re

from odoo import api, fields, models
from odoo.exceptions import ValidationError

COLOR_HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


class InfinitiEdgeBand(models.Model):
    _name = "infiniti.edgeband"
    _description = "Tipo de canto"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    color_hex = fields.Char(
        "Color",
        required=True,
        default="#F2EFE8",
        help="Color hexadecimal con formato #RRGGBB para identificar el canto en el configurador.",
    )
    thickness_mm = fields.Float("Espesor del canto (mm)", required=True, default=0.4)
    price_per_meter = fields.Float("Precio por metro", required=True, default=2.5)
    active = fields.Boolean(default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del canto debe ser único.",
    )
    _color_hex_format = models.Constraint(
        "CHECK (color_hex ~ '^#[0-9a-fA-F]{6}$')",
        "El color del canto debe tener el formato hexadecimal #RRGGBB.",
    )
    _price_per_meter_nonneg = models.Constraint(
        "CHECK (price_per_meter >= 0)",
        "El precio del canto no puede ser negativo.",
    )
    _thickness_positive = models.Constraint(
        "CHECK (thickness_mm > 0)",
        "El espesor del canto debe ser positivo.",
    )

    @api.constrains("color_hex")
    def _check_color_hex(self):
        for record in self:
            if not record.color_hex or not COLOR_HEX_RE.match(record.color_hex):
                raise ValidationError("El color del canto debe tener el formato hexadecimal #RRGGBB.")
