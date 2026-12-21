import re

from odoo import api, fields, models
from odoo.exceptions import ValidationError

COLOR_HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


class InfinitiMaterial(models.Model):
    _name = "infiniti.material"
    _description = "Material del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    material_type = fields.Selection(
        [
            ("melamine", "Melamina"),
            ("textured_melamine", "Melamina texturizada"),
            ("plywood", "Contrachapado"),
            ("mdf_lacquered", "MDF lacado"),
            ("solid_wood", "Madera maciza"),
        ],
        string="Tipo",
        required=True,
        default="melamine",
    )
    thickness_mm = fields.Float("Espesor (mm)", required=True, default=18.0)
    price_per_m2 = fields.Float("Precio por m²", required=True, default=0.0)
    density_kg_m3 = fields.Float("Densidad (kg/m³)", required=True, default=680.0)
    color_hex = fields.Char(
        "Color PBR",
        required=True,
        default="#C8A97E",
        help="Color hexadecimal con formato #RRGGBB; se usa si el material no tiene textura.",
    )
    roughness = fields.Float("Rugosidad", default=0.55)
    metalness = fields.Float("Metalizado", default=0.0)
    texture_url = fields.Char(
        "URL de textura",
        help="Imagen PBR opcional; si se informa, sustituye al color plano en el visor 3D y en el swatch.",
    )
    active = fields.Boolean(default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del material debe ser único.",
    )
    _color_hex_format = models.Constraint(
        "CHECK (color_hex ~ '^#[0-9a-fA-F]{6}$')",
        "El color PBR debe tener el formato hexadecimal #RRGGBB.",
    )

    @api.constrains("color_hex")
    def _check_color_hex(self):
        for record in self:
            if not record.color_hex or not COLOR_HEX_RE.match(record.color_hex):
                raise ValidationError("El color PBR debe tener el formato hexadecimal #RRGGBB.")
