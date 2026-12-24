import re

from odoo import api, fields, models
from odoo.exceptions import ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")
COLOR_HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


class InfinitiMaterialColor(models.Model):
    _name = "infiniti.material.color"
    _description = "Color de material del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    color_hex = fields.Char(
        "Color",
        required=True,
        default="#C8A97E",
        help="Color hexadecimal #RRGGBB que se aplica a los materiales de este color.",
    )
    active = fields.Boolean(default=True)
    material_ids = fields.One2many("infiniti.material", "color_id", string="Materiales")

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del color debe ser único.",
    )
    _color_hex_format = models.Constraint(
        "CHECK (color_hex ~ '^#[0-9a-fA-F]{6}$')",
        "El color debe tener el formato hexadecimal #RRGGBB.",
    )

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del color solo admite minúsculas, números y guion bajo."
                )

    @api.constrains("color_hex")
    def _check_color_hex(self):
        for record in self:
            if not record.color_hex or not COLOR_HEX_RE.match(record.color_hex):
                raise ValidationError("El color debe tener el formato hexadecimal #RRGGBB.")

    def write(self, vals):
        res = super().write(vals)
        if "color_hex" in vals:
            Material = self.env["infiniti.material"].sudo()
            for record in self:
                materials = Material.search([("color_id", "=", record.id)])
                if materials:
                    materials.with_context(infiniti_skip_taxonomy_sync=True).write(
                        {"color_hex": record.color_hex}
                    )
        return res
