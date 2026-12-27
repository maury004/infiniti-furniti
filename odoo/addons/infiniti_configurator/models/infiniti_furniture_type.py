import json
import re

from odoo import api, fields, models
from odoo.exceptions import UserError, ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")
FIELD_KEY_RE = re.compile(r"^[a-zA-Z0-9_.\[\]]+$")
CONDITION_OPS = {"eq", "neq", "in", "gt", "gte", "lt", "lte", "truthy"}
FIELD_KINDS = {
    "number",
    "integer",
    "toggle",
    "segmented",
    "select",
    "material",
    "hardware",
    "repeatable",
}

COMMON_FIELD_KEYS = [
    "dimensions.widthCm",
    "dimensions.depthCm",
    "dimensions.heightCm",
    "dimensions.heightLeftCm",
    "dimensions.heightRightCm",
    "dimensions.runACm",
    "dimensions.runBCm",
    "dimensions.depthACm",
    "dimensions.depthBCm",
    "dimensions.workHeightCm",
    "dimensions.angleDeg",
    "params.topCompartment.enabled",
    "params.topCompartment.heightCm",
    "params.interior.shelvesCount",
    "params.interior.verticalDivisionsPerShelf",
    "params.interior.drawersCount",
    "params.interior.drawerGapMm",
    "params.interior.drawerTypeId",
    "params.interior.columnsCount",
    "params.interior.rowsCount",
    "params.interior.cubbiesCount",
    "params.interior.drawersPerColumn",
    "params.interior.openShelvesCount",
    "params.interior.nicheEnabled",
    "params.interior.nicheHeightCm",
    "params.interior.shoeLevels",
    "params.interior.shoeTilted",
    "params.interior.benchEnabled",
    "params.interior.benchHeightCm",
    "params.interior.towerEnabled",
    "params.interior.cornerModuleEnabled",
    "params.interior.cornerPostEnabled",
    "params.interior.mirrorEnabled",
    "params.interior.lightEnabled",
    "params.interior.pedestalEnabled",
    "params.interior.pedestalSide",
    "params.interior.pedestalDrawers",
    "params.interior.modestyPanelEnabled",
    "params.interior.cableGrommetEnabled",
    "params.interior.kneeSpaceWidthCm",
    "params.interior.kneeSpaceHeightCm",
    "params.interior.supportType",
    "params.interior.legHeightCm",
    "params.interior.plinthHeightCm",
    "params.interior.wallMounted",
    "params.interior.hangingRodEnabled",
    "params.interior.slideDoorsEnabled",
    "params.interior.hingedDoorsEnabled",
    "params.backPanel.enabled",
    "params.backPanel.materialId",
    "params.backPanel.thicknessMode",
    "params.backPanel.thicknessMm",
    "params.doors.mode",
    "params.doors.opening",
    "params.doors.style",
    "params.bays",
    "materials.primaryId",
    "materials.secondaryId",
    "materials.hardwareId",
    "viewport.openFactor",
    "viewport.openDoorsFactor",
]

BLUEPRINT_ALLOWED_FIELD_KEYS = {
    "sloped_cabinet": set(COMMON_FIELD_KEYS),
    "flat_bench": set(COMMON_FIELD_KEYS),
    "box_layout": set(COMMON_FIELD_KEYS),
    "modular_closet": set(COMMON_FIELD_KEYS),
    "desk": set(COMMON_FIELD_KEYS),
    "corner_cabinet": set(COMMON_FIELD_KEYS),
}


def _parse_json(value, label, default):
    if value in (None, False, ""):
        return default
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(value)
    except (TypeError, ValueError) as error:
        raise ValidationError("El campo %s debe contener JSON válido." % label) from error


def validate_condition_json(value, label="condición"):
    if value in (None, False, ""):
        return
    parsed = _parse_json(value, label, None)
    if not _is_valid_condition(parsed):
        raise ValidationError("La %s no tiene una estructura declarativa válida." % label)


def _is_valid_condition(node):
    if not isinstance(node, dict):
        return False
    if "all" in node:
        return isinstance(node["all"], list) and all(_is_valid_condition(item) for item in node["all"])
    if "any" in node:
        return isinstance(node["any"], list) and all(_is_valid_condition(item) for item in node["any"])
    if "not" in node:
        return _is_valid_condition(node["not"])
    field = node.get("field")
    op = node.get("op")
    if not isinstance(field, str) or not field.strip():
        return False
    if op not in CONDITION_OPS:
        return False
    if op == "in" and not isinstance(node.get("value"), list):
        return False
    if op == "truthy" and node.get("value") is not None:
        return False
    return True


class InfinitiFurnitureType(models.Model):
    _name = "infiniti.furniture.type"
    _description = "Tipo de mueble del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    category = fields.Selection(
        [
            ("Organización", "Organización"),
            ("Dormitorio", "Dormitorio"),
            ("Trabajo", "Trabajo"),
            ("Especiales", "Especiales"),
        ],
        string="Categoría",
        required=True,
        default="Especiales",
    )
    sequence = fields.Integer("Orden", default=10)
    icon = fields.Char("Icono", default="▦")
    description = fields.Char("Descripción corta")
    long_description = fields.Text("Descripción larga")
    active = fields.Boolean("Activo", default=True)
    customer_visible = fields.Boolean(
        "Visible para clientes",
        default=True,
        help="Si se desmarca, el tipo y todos sus arquetipos quedan ocultos en el configurador y en la tienda, sin archivarlos internamente.",
    )
    blueprint = fields.Selection(
        [
            ("sloped_cabinet", "Armario inclinado"),
            ("flat_bench", "Mueble recto / banco"),
            ("box_layout", "Caja modular (columnas/filas)"),
            ("modular_closet", "Closet modular por bahías"),
            ("desk", "Superficie de trabajo"),
            ("corner_cabinet", "Esquinero en L / diagonal"),
        ],
        string="Blueprint / solver",
        required=True,
        default="box_layout",
        help="Contrato técnico del core que resuelve geometría, BOM y validaciones de este tipo.",
    )
    capabilities_json = fields.Text(
        "Capacidades (JSON)",
        default="[]",
        help="Lista JSON de capacidades visibles del tipo.",
    )
    material_roles_json = fields.Text("Roles de material (JSON)", default="{}")
    hardware_roles_json = fields.Text("Roles de herraje (JSON)", default="{}")
    contract_version = fields.Char("Versión del contrato", default="1.0.0")
    step_ids = fields.One2many(
        "infiniti.furniture.type.step", "type_id", string="Pasos del menú"
    )

    archetype_ids = fields.One2many(
        "infiniti.archetype", "furniture_type_id", string="Arquetipos del tipo"
    )
    website_price = fields.Float(
        "Precio de referencia desde",
        compute="_compute_website_metrics",
        help="Menor precio de referencia entre los arquetipos visibles del tipo.",
    )
    has_visible_models = fields.Boolean(
        "Tiene modelos visibles",
        compute="_compute_website_metrics",
        help="Indica si el tipo tiene al menos un arquetipo activo y visible para clientes.",
    )
    website_product_id = fields.Many2one(
        "product.template",
        string="Producto de tienda web",
        readonly=True,
        copy=False,
        ondelete="set null",
        help="Producto de tienda que representa este tipo de mueble en la web.",
    )

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del tipo de mueble debe ser único.",
    )

    @api.depends(
        "archetype_ids.active",
        "archetype_ids.customer_visible",
        "archetype_ids.website_price",
    )
    def _compute_website_metrics(self):
        for record in self:
            visible = record.archetype_ids.filtered(
                lambda arch: arch.active and arch.customer_visible
            )
            prices = [arch.website_price for arch in visible if arch.website_price and arch.website_price > 0]
            record.has_visible_models = bool(visible)
            record.website_price = min(prices) if prices else 0.0

    def _infiniti_sync_website_product(self):
        try:
            from odoo.addons.infiniti_configurator.website_content import (
                sync_furniture_type_product,
            )
        except Exception:
            return
        for record in self:
            sync_furniture_type_product(self.env, record)

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        records._infiniti_sync_website_product()
        return records

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del tipo de mueble solo admite minúsculas, números y guion bajo."
                )

    @api.constrains("capabilities_json", "material_roles_json", "hardware_roles_json")
    def _check_json_payloads(self):
        for record in self:
            capabilities = _parse_json(record.capabilities_json, "capacidades", [])
            if not isinstance(capabilities, list):
                raise ValidationError("Las capacidades del tipo deben ser una lista JSON.")
            for label, value in (
                ("roles de material", record.material_roles_json),
                ("roles de herraje", record.hardware_roles_json),
            ):
                if not isinstance(_parse_json(value, label, {}), dict):
                    raise ValidationError("Los %s del tipo deben ser un objeto JSON." % label)

    def action_open_archetypes(self):
        """Abre el listado de arquetipos filtrado por este tipo."""
        self.ensure_one()
        return {
            "type": "ir.actions.act_window",
            "name": "Arquetipos · %s" % self.name,
            "res_model": "infiniti.archetype",
            "view_mode": "list,form",
            "domain": [("furniture_type_id", "=", self.id)],
            "context": {"default_furniture_type_id": self.id},
        }

    def write(self, vals):
        res = super().write(vals) if "blueprint" not in vals else None
        if "blueprint" in vals:
            for record in self:
                if record.step_ids:
                    raise ValidationError(
                        "No se puede cambiar el blueprint de un tipo con pasos configurados."
                    )
            res = super().write(vals)
        if not self.env.context.get("infiniti_skip_furniture_type_product_sync") and any(
            key in vals
            for key in (
                "name",
                "description",
                "long_description",
                "category",
                "icon",
                "sequence",
                "active",
                "customer_visible",
            )
        ):
            self._infiniti_sync_website_product()
        return res



class InfinitiFurnitureTypeStep(models.Model):
    _name = "infiniti.furniture.type.step"
    _description = "Paso del menú de un tipo de mueble"
    _order = "type_id, sequence, id"

    type_id = fields.Many2one(
        "infiniti.furniture.type", string="Tipo de mueble", required=True, ondelete="cascade", index=True
    )
    sequence = fields.Integer("Orden", default=10)
    code = fields.Char("Código del paso", required=True)
    title = fields.Char("Título", required=True)
    hint = fields.Char("Ayuda")
    fixed_mode = fields.Selection(
        [("start", "Fijo al inicio"), ("end", "Fijo al final")],
        string="Paso fijo",
        help="Los pasos fijos no se pueden eliminar ni ocultar.",
    )
    optional = fields.Boolean("Opcional", default=False)
    visible = fields.Boolean("Visible", default=True)
    visible_condition_json = fields.Text("Condición de visibilidad (JSON)")
    presentation = fields.Selection(
        [("fields", "Campos"), ("archetype", "Selector de arquetipo"), ("summary", "Resumen")],
        string="Presentación",
        required=True,
        default="fields",
    )
    note = fields.Text("Nota del paso")
    field_ids = fields.One2many(
        "infiniti.furniture.type.field", "step_id", string="Campos del paso"
    )

    _step_code_uniq = models.Constraint(
        "unique(type_id, code)",
        "El código del paso debe ser único dentro del tipo de mueble.",
    )

    @api.constrains("code")
    def _check_code(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del paso solo admite minúsculas, números y guion bajo."
                )

    @api.constrains("fixed_mode", "visible", "visible_condition_json")
    def _check_fixed_steps(self):
        for record in self:
            validate_condition_json(
                record.visible_condition_json,
                "condición de visibilidad del paso %s" % record.code,
            )
            if record.fixed_mode and not record.visible:
                raise ValidationError("Un paso fijo no puede ocultarse.")
            if record.fixed_mode and record.visible_condition_json:
                raise ValidationError("Un paso fijo no puede tener condición de visibilidad.")

    def unlink(self):
        if any(record.fixed_mode for record in self) and not self.env.context.get(
            "infiniti_allow_fixed_step_unlink"
        ):
            raise UserError("Los pasos fijos del menú no se pueden eliminar.")
        return super().unlink()


class InfinitiFurnitureTypeField(models.Model):
    _name = "infiniti.furniture.type.field"
    _description = "Campo del menú de un tipo de mueble"
    _order = "step_id, sequence, id"

    step_id = fields.Many2one(
        "infiniti.furniture.type.step", string="Paso", required=True, ondelete="cascade", index=True
    )
    sequence = fields.Integer("Orden", default=10)
    field_key = fields.Char("Clave del contrato (field_key)", required=True)
    label = fields.Char("Etiqueta", required=True)
    hint = fields.Char("Ayuda")
    kind = fields.Selection(
        [
            ("number", "Número"),
            ("integer", "Entero"),
            ("toggle", "Interruptor"),
            ("segmented", "Segmentado"),
            ("select", "Lista"),
            ("material", "Material"),
            ("hardware", "Herraje"),
            ("repeatable", "Repetible"),
        ],
        string="Tipo de campo",
        required=True,
        default="number",
    )
    unit = fields.Char("Unidad")
    required = fields.Boolean("Obligatorio", default=False)
    visible_condition_json = fields.Text("Condición de visibilidad (JSON)")
    enabled_condition_json = fields.Text("Condición de habilitación (JSON)")
    required_condition_json = fields.Text("Condición de obligatoriedad (JSON)")
    options_json = fields.Text("Opciones (JSON)")
    item_fields_json = fields.Text("Subcampos repetibles (JSON)")
    validators_json = fields.Text("Validadores y metadatos (JSON)")

    _field_key_uniq = models.Constraint(
        "unique(step_id, field_key)",
        "La clave de campo no puede repetirse dentro del mismo paso.",
    )

    @api.constrains(
        "field_key",
        "label",
        "kind",
        "visible_condition_json",
        "enabled_condition_json",
        "required_condition_json",
        "options_json",
        "item_fields_json",
        "validators_json",
    )
    def _check_field_contract(self):
        for record in self:
            if not record.field_key or not FIELD_KEY_RE.match(record.field_key):
                raise ValidationError("La clave de campo no tiene un formato válido.")
            if not record.label or not record.label.strip():
                raise ValidationError("La etiqueta del campo es obligatoria.")
            if record.kind not in FIELD_KINDS:
                raise ValidationError("El tipo de campo no está soportado.")
            blueprint = record.step_id.type_id.blueprint
            allowed = BLUEPRINT_ALLOWED_FIELD_KEYS.get(blueprint, set())
            if record.field_key not in allowed:
                raise ValidationError(
                    "La clave %s no pertenece al contrato del blueprint %s."
                    % (record.field_key, blueprint)
                )
            for label, value in (
                ("condición de visibilidad", record.visible_condition_json),
                ("condición de habilitación", record.enabled_condition_json),
                ("condición de obligatoriedad", record.required_condition_json),
            ):
                validate_condition_json(value, label)
            options = _parse_json(record.options_json, "opciones", None)
            if options is not None and not isinstance(options, (list, dict)):
                raise ValidationError("Las opciones del campo deben ser lista u objeto JSON.")
            item_fields = _parse_json(record.item_fields_json, "subcampos", None)
            if item_fields is not None and not isinstance(item_fields, list):
                raise ValidationError("Los subcampos repetibles deben ser una lista JSON.")
            validators = _parse_json(record.validators_json, "validadores", None)
            if validators is not None and not isinstance(validators, dict):
                raise ValidationError("Los validadores del campo deben ser un objeto JSON.")
