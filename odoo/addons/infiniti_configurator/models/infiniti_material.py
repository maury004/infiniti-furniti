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
    material_type_id = fields.Many2one(
        "infiniti.material.type",
        string="Tipo de material",
        ondelete="restrict",
        index=True,
        help="Tipo de material parametrizable desde Configurador → Catálogo → Tipos de material.",
    )
    color_id = fields.Many2one(
        "infiniti.material.color",
        string="Color",
        ondelete="restrict",
        index=True,
        help="Color parametrizable desde Configurador → Catálogo → Colores; sincroniza el color PBR.",
    )
    material_type = fields.Char(
        "Código de tipo (heredado)",
        required=True,
        default="melamine",
        help="Campo heredado sincronizado con Tipo de material; admite cualquier código parametrizado.",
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
    board_width_mm = fields.Integer(
        "Ancho de tablero (mm)",
        default=0,
        help="Ancho de tablero de respaldo en mm; se usa si el material no tiene tamaños de tablero. 0 usa el valor por defecto de Ajustes.",
    )
    board_height_mm = fields.Integer(
        "Alto de tablero (mm)",
        default=0,
        help="Alto de tablero de respaldo en mm; se usa si el material no tiene tamaños de tablero. 0 usa el valor por defecto de Ajustes.",
    )
    board_size_ids = fields.One2many(
        "infiniti.board.size",
        "material_id",
        string="Tamaños de tablero",
        help="Variantes de tamaño y lote disponibles para este material; el optimizador elige la de menor coste y desperdicio.",
    )
    default_edge_band_id = fields.Many2one(
        "infiniti.edgeband",
        string="Canto por defecto",
        ondelete="set null",
        help="Tipo de canto aplicado a los bordes canteados de este material; vacío usa el precio global de Ajustes.",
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
    _board_width_nonneg = models.Constraint(
        "CHECK (board_width_mm >= 0)",
        "El ancho de tablero no puede ser negativo.",
    )
    _board_height_nonneg = models.Constraint(
        "CHECK (board_height_mm >= 0)",
        "El alto de tablero no puede ser negativo.",
    )

    @api.model_create_multi
    def create(self, vals_list):
        Type = self.env["infiniti.material.type"].sudo()
        Color = self.env["infiniti.material.color"].sudo()
        prepared = []
        for raw_vals in vals_list:
            vals = dict(raw_vals)
            type_id = vals.get("material_type_id")
            if type_id:
                material_type = Type.browse(type_id)
                if material_type.exists():
                    vals["material_type"] = material_type.code
            elif vals.get("material_type"):
                material_type = Type.search([("code", "=", vals["material_type"])], limit=1)
                if material_type:
                    vals["material_type_id"] = material_type.id
            color_id = vals.get("color_id")
            if color_id:
                color = Color.browse(color_id)
                if color.exists():
                    vals["color_hex"] = color.color_hex
            elif vals.get("color_hex"):
                color = Color.search([("color_hex", "=ilike", vals["color_hex"])], limit=1)
                if color:
                    vals["color_id"] = color.id
            prepared.append(vals)
        return super().create(prepared)

    def write(self, vals):
        vals = dict(vals)
        if not self.env.context.get("infiniti_skip_taxonomy_sync"):
            if "material_type_id" in vals and "material_type" not in vals:
                type_id = vals.get("material_type_id")
                if type_id:
                    material_type = self.env["infiniti.material.type"].sudo().browse(type_id)
                    if material_type.exists():
                        vals["material_type"] = material_type.code
            elif "material_type" in vals and "material_type_id" not in vals:
                material_type = (
                    self.env["infiniti.material.type"]
                    .sudo()
                    .search([("code", "=", vals["material_type"])], limit=1)
                )
                if material_type:
                    vals["material_type_id"] = material_type.id
            if "color_id" in vals and "color_hex" not in vals:
                color_id = vals.get("color_id")
                if color_id:
                    color = self.env["infiniti.material.color"].sudo().browse(color_id)
                    if color.exists():
                        vals["color_hex"] = color.color_hex
            elif "color_hex" in vals and "color_id" not in vals:
                color = (
                    self.env["infiniti.material.color"]
                    .sudo()
                    .search([("color_hex", "=ilike", vals["color_hex"])], limit=1)
                )
                if color:
                    vals["color_id"] = color.id
                else:
                    vals["color_id"] = False
        return super().write(vals)

    @api.constrains("color_hex")
    def _check_color_hex(self):
        for record in self:
            if not record.color_hex or not COLOR_HEX_RE.match(record.color_hex):
                raise ValidationError("El color PBR debe tener el formato hexadecimal #RRGGBB.")

    @api.constrains("board_width_mm", "board_height_mm")
    def _check_board_dimensions(self):
        for record in self:
            if record.board_width_mm and record.board_width_mm < 100:
                raise ValidationError(
                    "El ancho de tablero debe ser 0 (usar el valor por defecto) o al menos 100 mm."
                )
            if record.board_height_mm and record.board_height_mm < 100:
                raise ValidationError(
                    "El alto de tablero debe ser 0 (usar el valor por defecto) o al menos 100 mm."
                )
