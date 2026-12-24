import re

from odoo import api, fields, models
from odoo.exceptions import ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")


class InfinitiMaterialType(models.Model):
    _name = "infiniti.material.type"
    _description = "Tipo de material del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    description = fields.Text("Descripción")
    active = fields.Boolean(default=True)
    material_ids = fields.One2many("infiniti.material", "material_type_id", string="Materiales")

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del tipo de material debe ser único.",
    )

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del tipo de material solo admite minúsculas, números y guion bajo."
                )

    def write(self, vals):
        old_codes = {record.id: record.code for record in self} if "code" in vals else {}
        res = super().write(vals)
        if "code" in vals:
            Material = self.env["infiniti.material"].sudo()
            for record in self:
                old_code = old_codes.get(record.id)
                if old_code and old_code != record.code:
                    materials = Material.search([("material_type_id", "=", record.id)])
                    if materials:
                        materials.write(
                            {"material_type": record.code, "material_type_id": record.id}
                        )
        return res
