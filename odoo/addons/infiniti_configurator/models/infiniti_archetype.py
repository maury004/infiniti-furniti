import json
import re

from odoo import api, fields, models
from odoo.exceptions import UserError, ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")


class InfinitiArchetype(models.Model):
    _name = "infiniti.archetype"
    _description = "Arquetipo de mueble del configurador"
    _order = "sequence, id"

    furniture_type_id = fields.Many2one(
        "infiniti.furniture.type",
        string="Tipo de mueble",
        required=False,
        index=True,
        ondelete="restrict",
        help="Tipo de mueble al que pertenece el arquetipo; el menú y los campos siempre se heredan del tipo.",
    )
    defaults_json = fields.Text(
        "Valores recomendados (JSON)",
        readonly=True,
        copy=False,
        help="Instantánea JSON normalizada de los valores recomendados, validada por el core.",
    )
    limits_json = fields.Text(
        "Límites (JSON)",
        readonly=True,
        copy=False,
        help="Instantánea JSON normalizada de los límites, validada por el core.",
    )
    furniture_type_step_ids = fields.One2many(
        related="furniture_type_id.step_ids",
        string="Pasos del menú del tipo",
        readonly=True,
    )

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
            ("box_layout", "Caja modular (columnas/filas)"),
            ("modular_closet", "Closet modular por bahías"),
            ("desk", "Superficie de trabajo"),
            ("corner_cabinet", "Esquinero en L / diagonal"),
        ],
        string="Geometría",
        required=True,
        default="flat_bench",
    )
    active = fields.Boolean(default=True)
    customer_visible = fields.Boolean(
        "Visible para clientes",
        default=True,
        help="Si se desmarca, el arquetipo no aparece en el configurador ni en la tienda, pero se conserva activo internamente.",
    )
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
    website_price = fields.Float(
        "Precio de referencia (según uso de tableros)",
        default=0.0,
        help="Precio de referencia del producto del arquetipo en la tienda, calculado a partir del uso de cada tablero (estructura, cubierta/frentes, puertas y respaldo), canto, herrajes, fee de fabricación y margen de la configuración recomendada; se actualiza al guardar el arquetipo desde la SPA.",
    )
    website_product_id = fields.Many2one(
        "product.template",
        string="Producto de tienda web",
        readonly=True,
        copy=False,
        ondelete="set null",
        help="Producto publicado automáticamente en Odoo para que el cliente seleccione este arquetipo y lo configure a medida.",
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
    back_panel_required = fields.Boolean(
        "Requiere respaldo",
        default=False,
        help="Si está activo, el configurador obliga a incluir un respaldo trasero y lo dibuja en el visor 3D.",
    )
    default_back_panel_material_id = fields.Many2one(
        "infiniti.material",
        string="Material de respaldo recomendado",
        ondelete="set null",
        help="Color y tipo de material recomendados para el respaldo (el cliente puede cambiarlo entre los materiales permitidos).",
    )
    default_back_panel_thickness_mode = fields.Selection(
        [("same", "Igual al espesor del resto del mueble"), ("custom", "Espesor específico")],
        string="Espesor de respaldo recomendado",
        required=True,
        default="custom",
    )
    default_back_panel_thickness_mm = fields.Float(
        "Espesor de respaldo recomendado (mm)",
        required=True,
        default=3.0,
        help="Espesor recomendado cuando el modo es específico; habitualmente 3 mm para respaldos.",
    )
    default_door_mode = fields.Selection(
        [
            ("none", "Sin puertas"),
            ("horizontal", "Puertas por división horizontal"),
            ("vertical", "Puertas por división vertical"),
        ],
        string="Puertas recomendadas",
        required=True,
        default="none",
        help="Define si el mueble lleva puertas por cada división horizontal o por cada división vertical; nunca se superponen a un cajón.",
    )
    default_door_opening = fields.Selection(
        [
            ("left", "Apertura a la izquierda"),
            ("right", "Apertura a la derecha"),
            ("up", "Apertura hacia arriba"),
            ("down", "Apertura hacia abajo"),
        ],
        string="Sentido de apertura recomendado",
        required=True,
        default="left",
        help="Sentido de apertura de las puertas en el visor 3D (bisagra izquierda/derecha o arriba/abajo).",
    )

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
    default_drawer_type_id = fields.Many2one(
        "infiniti.drawer.type",
        string="Tipo de cajón recomendado",
        ondelete="set null",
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

    @api.constrains("website_price")
    def _check_website_price(self):
        for record in self:
            if record.website_price < 0:
                raise ValidationError("El precio de referencia en tienda no puede ser negativo.")

    @api.constrains("default_back_panel_thickness_mm")
    def _check_back_panel_thickness(self):
        for record in self:
            if record.default_back_panel_thickness_mm < 0.5 or record.default_back_panel_thickness_mm > 50:
                raise ValidationError(
                    "El espesor de respaldo recomendado debe estar entre 0,5 y 50 mm."
                )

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

    @api.onchange("furniture_type_id")
    def _onchange_furniture_type(self):
        """Ajusta la geometría al blueprint del tipo elegido."""
        if self.furniture_type_id:
            blueprint = self.furniture_type_id.blueprint
            if blueprint in (
                "sloped_cabinet",
                "flat_bench",
                "box_layout",
                "modular_closet",
                "desk",
                "corner_cabinet",
            ):
                self.geometry = blueprint

    def action_open_furniture_type(self):
        """Abre el tipo de mueble para editar su menú heredado."""
        self.ensure_one()
        if not self.furniture_type_id:
            raise UserError("El arquetipo no tiene un tipo de mueble asignado.")
        return {
            "type": "ir.actions.act_window",
            "name": "Tipo de mueble",
            "res_model": "infiniti.furniture.type",
            "res_id": self.furniture_type_id.id,
            "view_mode": "form",
            "target": "current",
        }

    def _infiniti_defaults_payload(self):
        self.ensure_one()
        return {
            "widthCm": self.default_width_cm,
            "depthCm": self.default_depth_cm,
            "heightLeftCm": self.default_height_left_cm,
            "heightRightCm": self.default_height_right_cm,
            "topCompartmentEnabled": bool(self.default_top_compartment_enabled),
            "topCompartmentHeightCm": self.default_top_compartment_height_cm,
            "shelvesCount": int(self.default_shelves_count),
            "verticalDivisionsPerShelf": int(self.default_vertical_divisions_per_shelf),
            "drawersCount": int(self.default_drawers_count),
            "drawerGapMm": self.default_drawer_gap_mm,
            "backPanelThicknessMode": self.default_back_panel_thickness_mode or "custom",
            "backPanelThicknessMm": self.default_back_panel_thickness_mm or 3.0,
            "defaultDoorMode": self.default_door_mode or "none",
            "defaultDoorOpening": self.default_door_opening or "left",
        }

    def _infiniti_limits_payload(self):
        self.ensure_one()
        return {
            "minWidthCm": self.min_width_cm,
            "maxWidthCm": self.max_width_cm,
            "minDepthCm": self.min_depth_cm,
            "maxDepthCm": self.max_depth_cm,
            "minHeightCm": self.min_height_cm,
            "maxHeightCm": self.max_height_cm,
            "minTopCompartmentHeightCm": self.min_top_compartment_height_cm,
            "maxTopCompartmentHeightCm": self.max_top_compartment_height_cm,
            "minShelves": int(self.min_shelves),
            "maxShelves": int(self.max_shelves),
            "minVerticalDivisionsPerShelf": int(self.min_vertical_divisions_per_shelf),
            "maxVerticalDivisionsPerShelf": int(self.max_vertical_divisions_per_shelf),
            "minDrawers": int(self.min_drawers),
            "maxDrawers": int(self.max_drawers),
            "minDrawerGapMm": self.min_drawer_gap_mm,
            "maxDrawerGapMm": self.max_drawer_gap_mm,
        }

    def _infiniti_sync_contract_json(self):
        for record in self:
            super(InfinitiArchetype, record).write(
                {
                    "defaults_json": json.dumps(
                        record._infiniti_defaults_payload(), ensure_ascii=False, sort_keys=True
                    ),
                    "limits_json": json.dumps(
                        record._infiniti_limits_payload(), ensure_ascii=False, sort_keys=True
                    ),
                }
            )

    @api.model_create_multi
    def create(self, vals_list):
        Type = self.env["infiniti.furniture.type"].sudo().with_context(active_test=False)
        prepared = []
        for raw_vals in vals_list:
            vals = dict(raw_vals)
            if not vals.get("furniture_type_id"):
                type_code = vals.pop("furniture_type_code", None)
                if type_code:
                    furniture_type = Type.search([("code", "=", type_code)], limit=1)
                    if not furniture_type:
                        raise ValidationError(
                            "Tipo de mueble desconocido: %s" % type_code
                        )
                    vals["furniture_type_id"] = furniture_type.id
                else:
                    raise ValidationError("El arquetipo debe tener un tipo de mueble.")
            vals.pop("furniture_type_code", None)
            prepared.append(vals)
        records = super().create(prepared)
        records._infiniti_sync_contract_json()
        if not self.env.context.get("infiniti_skip_archetype_product_sync"):
            records._infiniti_sync_website_product()
        return records

    def write(self, vals):
        if "furniture_type_id" in vals and not vals.get("furniture_type_id"):
            raise ValidationError("El arquetipo debe tener un tipo de mueble.")
        res = super().write(vals)
        sync_fields = {
            "name",
            "code",
            "description",
            "icon",
            "geometry",
            "furniture_type_id",
            "active",
            "customer_visible",
            "reference_image",
            "website_price",
            "back_panel_required",
            "default_back_panel_material_id",
            "default_back_panel_thickness_mode",
            "default_back_panel_thickness_mm",
            "default_door_mode",
            "default_door_opening",
        }
        contract_fields = {
            "default_width_cm",
            "default_depth_cm",
            "default_height_left_cm",
            "default_height_right_cm",
            "default_top_compartment_enabled",
            "default_top_compartment_height_cm",
            "default_shelves_count",
            "default_vertical_divisions_per_shelf",
            "default_drawers_count",
            "default_drawer_gap_mm",
            "default_back_panel_thickness_mode",
            "default_back_panel_thickness_mm",
            "default_door_mode",
            "default_door_opening",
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
        }
        if any(key in vals for key in contract_fields):
            self._infiniti_sync_contract_json()
        if (
            not self.env.context.get("infiniti_skip_archetype_product_sync")
            and any(key in vals for key in sync_fields)
        ):
            self._infiniti_sync_website_product()
        return res

    def unlink(self):
        products = self.mapped("website_product_id").exists()
        res = super().unlink()
        if products:
            products.write({"is_published": False, "active": False})
        return res

    def _infiniti_sync_website_product(self):
        """Oculta el producto legado del arquetipo y sincroniza el producto de su tipo."""
        try:
            from odoo.addons.infiniti_configurator.website_content import (
                hide_legacy_archetype_product,
                sync_furniture_type_product,
            )
        except Exception:
            return
        for record in self:
            hide_legacy_archetype_product(self.env, record)
            if record.furniture_type_id:
                sync_furniture_type_product(self.env, record.furniture_type_id)

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del arquetipo solo admite minúsculas, números y guion bajo."
                )

    @api.constrains("furniture_type_id", "geometry")
    def _check_furniture_type(self):
        expected_geometry = {
            "sloped_cabinet": "sloped_cabinet",
            "flat_bench": "flat_bench",
            "box_layout": "box_layout",
            "modular_closet": "modular_closet",
            "desk": "desk",
            "corner_cabinet": "corner_cabinet",
        }
        for record in self:
            if not record.furniture_type_id:
                raise ValidationError("El arquetipo debe tener un tipo de mueble.")
            blueprint = record.furniture_type_id.blueprint
            if expected_geometry.get(blueprint) != record.geometry:
                raise ValidationError(
                    "La geometría del arquetipo debe corresponder al blueprint del tipo de mueble."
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
        "default_door_mode",
        "default_door_opening",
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
        "default_back_panel_material_id",
    )
    def _check_default_materials_allowed(self):
        for record in self:
            type_ids = set(record.allowed_material_type_ids.ids)
            color_ids = set(record.allowed_color_ids.ids)
            for material in (
                record.default_primary_material_id
                | record.default_secondary_material_id
                | record.default_back_panel_material_id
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
