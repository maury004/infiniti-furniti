import re

from odoo import api, fields, models
from odoo.exceptions import UserError, ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")


class InfinitiArchetype(models.Model):
    _name = "infiniti.archetype"
    _description = "Arquetipo de mueble del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    description = fields.Text("Descripción")
    icon = fields.Char(
        "Icono",
        default="▭",
        help="Símbolo corto que se muestra en la tarjeta del arquetipo en el asistente.",
    )
    geometry = fields.Selection(
        [
            ("sloped_cabinet", "Armario inclinado"),
            ("flat_bench", "Mueble recto / banco"),
        ],
        string="Geometría",
        required=True,
        default="flat_bench",
    )
    active = fields.Boolean(default=True)
    reference_image = fields.Image(
        "Imagen de referencia",
        max_width=960,
        max_height=720,
        attachment=True,
        help="Imagen opcional del arquetipo (render o foto de referencia) que se muestra al cliente en el configurador.",
    )
    fabrication_fee_fixed = fields.Float(
        "Fee fijo de fabricación",
        default=0.0,
        help="Fee fijo en la moneda de la empresa que se suma al costo de fabricación de este arquetipo.",
    )

    default_width_cm = fields.Float("Ancho recomendado (cm)", required=True, default=120.0)
    default_depth_cm = fields.Float("Fondo recomendado (cm)", required=True, default=45.0)
    default_height_left_cm = fields.Float(
        "Alto izquierdo recomendado (cm)", required=True, default=90.0
    )
    default_height_right_cm = fields.Float(
        "Alto derecho recomendado (cm)", required=True, default=90.0
    )
    default_top_compartment_enabled = fields.Boolean(
        "Maletero activado por defecto", default=False
    )
    default_top_compartment_height_cm = fields.Float(
        "Alto de maletero recomendado (cm)", required=True, default=35.0
    )
    default_shelves_count = fields.Integer("Repisas recomendadas", required=True, default=2)
    default_vertical_divisions_per_shelf = fields.Integer(
        "Divisiones verticales por división horizontal recomendadas", required=True, default=1
    )
    default_drawers_count = fields.Integer("Cajones recomendados", required=True, default=2)
    default_drawer_gap_mm = fields.Float("Holgura de cajones recomendada (mm)", default=4.0)

    min_width_cm = fields.Float("Ancho mínimo (cm)", required=True, default=40.0)
    max_width_cm = fields.Float("Ancho máximo (cm)", required=True, default=400.0)
    min_depth_cm = fields.Float("Fondo mínimo (cm)", required=True, default=20.0)
    max_depth_cm = fields.Float("Fondo máximo (cm)", required=True, default=100.0)
    min_height_cm = fields.Float("Alto mínimo (cm)", required=True, default=30.0)
    max_height_cm = fields.Float("Alto máximo (cm)", required=True, default=300.0)
    min_top_compartment_height_cm = fields.Float(
        "Alto mínimo de maletero (cm)", required=True, default=15.0
    )
    max_top_compartment_height_cm = fields.Float(
        "Alto máximo de maletero (cm)", required=True, default=80.0
    )
    min_shelves = fields.Integer("Mínimo de repisas", required=True, default=0)
    max_shelves = fields.Integer("Máximo de repisas", required=True, default=12)
    min_vertical_divisions_per_shelf = fields.Integer(
        "Mínimo de divisiones verticales por división horizontal", required=True, default=0
    )
    max_vertical_divisions_per_shelf = fields.Integer(
        "Máximo de divisiones verticales por división horizontal", required=True, default=6
    )
    min_drawers = fields.Integer("Mínimo de cajones", required=True, default=0)
    max_drawers = fields.Integer("Máximo de cajones", required=True, default=8)
    min_drawer_gap_mm = fields.Float("Holgura mínima (mm)", required=True, default=3.0)
    max_drawer_gap_mm = fields.Float("Holgura máxima (mm)", required=True, default=20.0)

    allowed_material_type_ids = fields.Many2many(
        "infiniti.material.type",
        "infiniti_archetype_material_type_rel",
        "archetype_id",
        "material_type_id",
        string="Tipos de material permitidos",
        help="Si se deja vacío, el arquetipo permite todos los tipos de material activos.",
    )
    allowed_color_ids = fields.Many2many(
        "infiniti.material.color",
        "infiniti_archetype_color_rel",
        "archetype_id",
        "color_id",
        string="Colores permitidos",
        help="Si se deja vacío, el arquetipo permite todos los colores activos.",
    )
    default_primary_material_id = fields.Many2one(
        "infiniti.material", string="Material principal recomendado", ondelete="set null"
    )
    default_secondary_material_id = fields.Many2one(
        "infiniti.material", string="Material secundario recomendado", ondelete="set null"
    )
    default_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Herraje recomendado", ondelete="set null"
    )

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del arquetipo debe ser único.",
    )

    @api.constrains("fabrication_fee_fixed")
    def _check_fabrication_fee(self):
        for record in self:
            if record.fabrication_fee_fixed < 0:
                raise ValidationError("El fee fijo de fabricación no puede ser negativo.")

    def action_open_visual_definer(self):
        """Abre el configurador visual en el arquetipo (definidor visual del mueble)."""
        self.ensure_one()
        if not self.code:
            raise UserError(
                "Guarda primero el arquetipo con un código válido para abrirlo en el configurador visual."
            )
        return {
            "type": "ir.actions.act_url",
            "url": "/configurador/?arquetipo=%s&modo=arquetipo" % self.code,
            "target": "new",
        }

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del arquetipo solo admite minúsculas, números y guion bajo."
                )

    @api.constrains(
        "geometry",
        "default_width_cm",
        "default_depth_cm",
        "default_height_left_cm",
        "default_height_right_cm",
        "default_top_compartment_height_cm",
        "default_shelves_count",
        "default_vertical_divisions_per_shelf",
        "default_drawers_count",
        "default_drawer_gap_mm",
        "min_width_cm",
        "max_width_cm",
        "min_depth_cm",
        "max_depth_cm",
        "min_height_cm",
        "max_height_cm",
        "min_top_compartment_height_cm",
        "max_top_compartment_height_cm",
        "min_shelves",
        "max_shelves",
        "min_vertical_divisions_per_shelf",
        "max_vertical_divisions_per_shelf",
        "min_drawers",
        "max_drawers",
        "min_drawer_gap_mm",
        "max_drawer_gap_mm",
    )
    def _check_limits_and_defaults(self):
        for record in self:
            pairs = [
                ("ancho", record.min_width_cm, record.max_width_cm),
                ("fondo", record.min_depth_cm, record.max_depth_cm),
                ("alto", record.min_height_cm, record.max_height_cm),
                (
                    "alto de maletero",
                    record.min_top_compartment_height_cm,
                    record.max_top_compartment_height_cm,
                ),
                ("holgura de cajones", record.min_drawer_gap_mm, record.max_drawer_gap_mm),
            ]
            for label, minimum, maximum in pairs:
                if minimum <= 0 or maximum <= 0 or minimum > maximum:
                    raise ValidationError(
                        "Los límites de %s deben ser positivos y el mínimo no puede superar al máximo."
                        % label
                    )
            if record.min_shelves < 0 or record.max_shelves < record.min_shelves:
                raise ValidationError(
                    "Los límites de repisas deben ser no negativos y el mínimo no puede superar al máximo."
                )
            if (
                record.min_vertical_divisions_per_shelf < 0
                or record.max_vertical_divisions_per_shelf
                < record.min_vertical_divisions_per_shelf
            ):
                raise ValidationError(
                    "Los límites de divisiones verticales por división horizontal deben ser no negativos y el mínimo no puede superar al máximo."
                )
            if record.min_drawers < 0 or record.max_drawers < record.min_drawers:
                raise ValidationError(
                    "Los límites de cajones deben ser no negativos y el mínimo no puede superar al máximo."
                )
            checks = [
                ("ancho recomendado", record.default_width_cm, record.min_width_cm, record.max_width_cm),
                ("fondo recomendado", record.default_depth_cm, record.min_depth_cm, record.max_depth_cm),
                (
                    "alto izquierdo recomendado",
                    record.default_height_left_cm,
                    record.min_height_cm,
                    record.max_height_cm,
                ),
                (
                    "alto derecho recomendado",
                    record.default_height_right_cm,
                    record.min_height_cm,
                    record.max_height_cm,
                ),
                (
                    "alto de maletero recomendado",
                    record.default_top_compartment_height_cm,
                    record.min_top_compartment_height_cm,
                    record.max_top_compartment_height_cm,
                ),
                (
                    "repisas recomendadas",
                    record.default_shelves_count,
                    record.min_shelves,
                    record.max_shelves,
                ),
                (
                    "divisiones verticales por división horizontal recomendadas",
                    record.default_vertical_divisions_per_shelf,
                    record.min_vertical_divisions_per_shelf,
                    record.max_vertical_divisions_per_shelf,
                ),
                (
                    "cajones recomendados",
                    record.default_drawers_count,
                    record.min_drawers,
                    record.max_drawers,
                ),
                (
                    "holgura recomendada",
                    record.default_drawer_gap_mm,
                    record.min_drawer_gap_mm,
                    record.max_drawer_gap_mm,
                ),
            ]
            for label, value, minimum, maximum in checks:
                if value < minimum or value > maximum:
                    raise ValidationError(
                        "El %s debe estar dentro de los límites del arquetipo." % label
                    )
            if (
                record.geometry == "flat_bench"
                and abs(record.default_height_left_cm - record.default_height_right_cm) > 0.01
            ):
                raise ValidationError(
                    "Un arquetipo recto debe tener la misma altura recomendada a izquierda y derecha."
                )

    @api.constrains(
        "allowed_material_type_ids",
        "allowed_color_ids",
        "default_primary_material_id",
        "default_secondary_material_id",
    )
    def _check_default_materials_allowed(self):
        for record in self:
            type_ids = set(record.allowed_material_type_ids.ids)
            color_ids = set(record.allowed_color_ids.ids)
            for material in (
                record.default_primary_material_id | record.default_secondary_material_id
            ):
                if not material:
                    continue
                if (
                    type_ids
                    and material.material_type_id
                    and material.material_type_id.id not in type_ids
                ):
                    raise ValidationError(
                        "El material recomendado %s no pertenece a los tipos permitidos."
                        % material.display_name
                    )
                if color_ids and material.color_id and material.color_id.id not in color_ids:
                    raise ValidationError(
                        "El material recomendado %s no pertenece a los colores permitidos."
                        % material.display_name
                    )
