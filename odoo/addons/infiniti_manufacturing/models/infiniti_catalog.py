from odoo import api, fields, models
from odoo.exceptions import ValidationError


class InfinitiMaterial(models.Model):
    _inherit = "infiniti.material"

    product_id = fields.Many2one(
        "product.product",
        string="Producto de inventario",
        ondelete="restrict",
        index=True,
        copy=False,
        help="Producto almacenable de Odoo vinculado a este material (m², coste y existencias).",
    )

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        if not self.env.context.get("infiniti_skip_product_sync"):
            self.env["infiniti.manufacturing.service"].sudo().ensure_material_products(records)
        return records

    def write(self, vals):
        res = super().write(vals)
        if not self.env.context.get("infiniti_skip_product_sync") and "price_per_m2" in vals:
            self.env["infiniti.manufacturing.service"].sudo().sync_material_products(self)
        return res


class InfinitiEdgeBand(models.Model):
    _inherit = "infiniti.edgeband"

    product_id = fields.Many2one(
        "product.product",
        string="Producto de inventario",
        ondelete="restrict",
        index=True,
        copy=False,
        help="Producto almacenable de Odoo vinculado a este canto (metros, coste y existencias).",
    )

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        if not self.env.context.get("infiniti_skip_product_sync"):
            self.env["infiniti.manufacturing.service"].sudo().ensure_edgeband_products(records)
        return records

    def write(self, vals):
        res = super().write(vals)
        if not self.env.context.get("infiniti_skip_product_sync") and "price_per_meter" in vals:
            self.env["infiniti.manufacturing.service"].sudo().sync_edgeband_products(self)
        return res


class InfinitiHardware(models.Model):
    _inherit = "infiniti.hardware"

    product_id = fields.Many2one(
        "product.product",
        string="Producto de inventario",
        ondelete="restrict",
        index=True,
        copy=False,
        help="Producto almacenable de Odoo vinculado a este herraje (unidades, coste y existencias).",
    )

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        if not self.env.context.get("infiniti_skip_product_sync"):
            self.env["infiniti.manufacturing.service"].sudo().ensure_hardware_products(records)
        return records

    def write(self, vals):
        res = super().write(vals)
        if not self.env.context.get("infiniti_skip_product_sync") and "unit_price" in vals:
            self.env["infiniti.manufacturing.service"].sudo().sync_hardware_products(self)
        return res


class InfinitiMaterialType(models.Model):
    _inherit = "infiniti.material.type"

    workcenter_id = fields.Many2one(
        "mrp.workcenter",
        string="Centro de trabajo",
        ondelete="set null",
        index=True,
        help="Centro de trabajo al que se dirige la operación de este tipo de material.",
    )
    operation_name = fields.Char(
        "Operación",
        help="Nombre de la operación que se genera en la orden de fabricación para este tipo de material.",
    )
    operation_duration_minutes = fields.Float(
        "Duración estimada (min)",
        default=0.0,
        help="Tiempo estimado en minutos de la operación (0 usa el valor por defecto de 30 min).",
    )

    @api.constrains("operation_duration_minutes")
    def _check_operation_duration(self):
        for record in self:
            if record.operation_duration_minutes < 0:
                raise ValidationError("La duración de la operación no puede ser negativa.")


class InfinitiSettings(models.Model):
    _inherit = "infiniti.settings"

    manufactured_product_tmpl_id = fields.Many2one(
        "product.template",
        string="Plantilla de mueble fabricado",
        ondelete="set null",
        help="Plantilla almacenable sobre la que se crean las variantes configuradas y sus BOM.",
    )
    configuration_attribute_id = fields.Many2one(
        "product.attribute",
        string="Atributo de configuración",
        ondelete="set null",
        help="Atributo técnico 'Configuración' que identifica cada variante configurada por hash.",
    )
    assembly_workcenter_id = fields.Many2one(
        "mrp.workcenter",
        string="Centro de Ensamblaje",
        ondelete="set null",
        help="Centro que recibe la operación global de Ensamblaje.",
    )
    finishing_workcenter_id = fields.Many2one(
        "mrp.workcenter",
        string="Centro de Acabados",
        ondelete="set null",
        help="Centro que recibe la operación global de Acabados/Canteado cuando el despiece lo requiere.",
    )
    assembly_duration_minutes = fields.Float(
        "Duración de Ensamblaje (min)", default=45.0, required=True
    )
    finishing_duration_minutes = fields.Float(
        "Duración de Acabados (min)", default=30.0, required=True
    )

    @api.constrains("assembly_duration_minutes", "finishing_duration_minutes")
    def _check_manufacturing_durations(self):
        for record in self:
            if record.assembly_duration_minutes <= 0 or record.finishing_duration_minutes <= 0:
                raise ValidationError("Las duraciones de Ensamblaje y Acabados deben ser positivas.")


class InfinitiConfiguration(models.Model):
    _inherit = "infiniti.configuration"
    _rec_name = "description"

    description = fields.Char(
        "Descripción de la configuración",
        help="Descripción legible de la configuración (arquetipo y dimensiones).",
    )
    manufacturing_snapshot_json = fields.Text("Snapshot de fabricación (JSON)")
    manufacturing_snapshot_hash = fields.Char(
        "Hash SHA-256 del snapshot", index=True, copy=False
    )
    configured_product_id = fields.Many2one(
        "product.product",
        string="Variante configurada",
        ondelete="set null",
        index=True,
        copy=False,
    )
    configured_bom_id = fields.Many2one(
        "mrp.bom",
        string="Lista de materiales",
        ondelete="set null",
        copy=False,
    )
    despiece_document_id = fields.Many2one(
        "infiniti.despiece.document",
        string="Documento de despiece",
        ondelete="set null",
        copy=False,
    )
    production_ids = fields.One2many(
        "mrp.production",
        "infiniti_configuration_id",
        string="Órdenes de fabricación",
    )
    reference_image_preview = fields.Binary(
        "Imagen de referencia",
        related="despiece_document_id.reference_image",
        readonly=True,
    )


class InfinitiOffcut(models.Model):
    _inherit = "infiniti.offcut"

    production_id = fields.Many2one(
        "mrp.production",
        string="Orden de fabricación origen",
        ondelete="set null",
        index=True,
        help="Orden de fabricación que generó este retazo al cerrarse.",
    )
