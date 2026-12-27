import re

from odoo import api, fields, models
from odoo.exceptions import ValidationError

CODE_RE = re.compile(r"^[a-z0-9][a-z0-9_]*$")


class InfinitiDrawerType(models.Model):
    _name = "infiniti.drawer.type"
    _description = "Tipo de cajón para costeo y fabricación"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer("Orden", default=10)
    active = fields.Boolean("Activo", default=True)
    slide_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Correderas", ondelete="set null"
    )
    slide_qty = fields.Float("Cantidad de correderas", default=1.0)
    handle_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Tirador / apertura", ondelete="set null"
    )
    handle_qty = fields.Float("Cantidad de tiradores", default=1.0)
    box_material_id = fields.Many2one(
        "infiniti.material", string="Material de caja", ondelete="set null"
    )
    box_thickness_mm = fields.Float("Espesor de caja (mm)", default=12.0)
    box_height_mm = fields.Float("Alto de caja (mm)", default=120.0)
    assembly_duration_minutes = fields.Float("Minutos de armado por cajón", default=8.0)
    max_width_cm = fields.Float("Ancho máximo recomendado (cm)", default=100.0)
    max_load_kg = fields.Float("Carga máxima (kg)", default=25.0)

    _code_uniq = models.Constraint(
        "unique(code)", "El código del tipo de cajón debe ser único."
    )

    @api.constrains(
        "code",
        "slide_qty",
        "handle_qty",
        "box_thickness_mm",
        "box_height_mm",
        "assembly_duration_minutes",
        "max_width_cm",
        "max_load_kg",
    )
    def _check_values(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código del tipo de cajón solo admite minúsculas, números y guion bajo."
                )
            for label, value in (
                ("cantidad de correderas", record.slide_qty),
                ("cantidad de tiradores", record.handle_qty),
                ("espesor de caja", record.box_thickness_mm),
                ("alto de caja", record.box_height_mm),
                ("minutos de armado", record.assembly_duration_minutes),
                ("ancho máximo", record.max_width_cm),
                ("carga máxima", record.max_load_kg),
            ):
                if value < 0:
                    raise ValidationError("El campo %s no puede ser negativo." % label)


class InfinitiDoorHardwareRule(models.Model):
    _name = "infiniti.door.hardware.rule"
    _description = "Regla de herrajes y mecanismos de puertas"
    _order = "style, min_height_mm, sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer("Orden", default=10)
    active = fields.Boolean("Activo", default=True)
    style = fields.Selection(
        [
            ("hinged", "Batiente"),
            ("sliding", "Corrediza"),
            ("lift_up", "Abatible / elevación"),
            ("none", "Sin puertas"),
        ],
        string="Estilo",
        required=True,
        default="hinged",
    )
    min_height_mm = fields.Float("Alto mínimo de hoja (mm)", default=0.0)
    max_height_mm = fields.Float("Alto máximo de hoja (mm)", default=100000.0)
    min_width_mm = fields.Float("Ancho mínimo de hoja (mm)", default=0.0)
    max_width_mm = fields.Float("Ancho máximo de hoja (mm)", default=100000.0)
    hinge_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Bisagras", ondelete="set null"
    )
    hinge_qty = fields.Float("Bisagras por hoja", default=0.0)
    handle_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Tirador", ondelete="set null"
    )
    handle_qty = fields.Float("Tiradores por hoja", default=0.0)
    rail_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Riel / kit corredera", ondelete="set null"
    )
    rail_qty = fields.Float("Rieles por hoja", default=0.0)
    roller_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Rodillos", ondelete="set null"
    )
    roller_qty = fields.Float("Rodillos por hoja", default=0.0)
    lift_hardware_id = fields.Many2one(
        "infiniti.hardware", string="Mecanismo elevación", ondelete="set null"
    )
    lift_qty = fields.Float("Mecanismos por hoja", default=0.0)
    assembly_duration_minutes = fields.Float("Minutos de montaje por hoja", default=0.0)

    _code_uniq = models.Constraint(
        "unique(code)", "El código de la regla de puerta debe ser único."
    )

    @api.constrains(
        "code",
        "min_height_mm",
        "max_height_mm",
        "min_width_mm",
        "max_width_mm",
        "hinge_qty",
        "handle_qty",
        "rail_qty",
        "roller_qty",
        "lift_qty",
        "assembly_duration_minutes",
    )
    def _check_values(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código de la regla de puerta solo admite minúsculas, números y guion bajo."
                )
            if record.min_height_mm < 0 or record.max_height_mm <= 0 or record.min_height_mm > record.max_height_mm:
                raise ValidationError("El rango de alto de la regla de puerta no es válido.")
            if record.min_width_mm < 0 or record.max_width_mm <= 0 or record.min_width_mm > record.max_width_mm:
                raise ValidationError("El rango de ancho de la regla de puerta no es válido.")
            for label, value in (
                ("bisagras", record.hinge_qty),
                ("tiradores", record.handle_qty),
                ("rieles", record.rail_qty),
                ("rodillos", record.roller_qty),
                ("mecanismos", record.lift_qty),
                ("minutos de montaje", record.assembly_duration_minutes),
            ):
                if value < 0:
                    raise ValidationError("El campo %s no puede ser negativo." % label)


class InfinitiFabricationOperation(models.Model):
    _name = "infiniti.fabrication.operation"
    _description = "Plantilla de operación interna de fabricación"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer("Orden", default=10)
    active = fields.Boolean("Activo", default=True)
    applies_to = fields.Selection(
        [
            ("per_material_type", "Por tipo de material"),
            ("per_board", "Por tablero"),
            ("per_edge_meter", "Por metro de canto"),
            ("per_panel", "Por panel"),
            ("per_drawer", "Por cajón"),
            ("per_door", "Por puerta"),
            ("per_module", "Por módulo/mueble"),
            ("per_order", "Por pedido"),
        ],
        string="Aplicación",
        required=True,
        default="per_order",
    )
    material_type = fields.Char("Código de tipo de material")
    minutes = fields.Float("Minutos por unidad", required=True, default=0.0)
    cost_per_hour = fields.Float(
        "Tarifa por hora",
        required=True,
        default=lambda self: self.env["infiniti.settings"].sudo().get_settings().labor_hourly_rate
        or 0.0,
        help="Se actualiza automáticamente al cambiar el sueldo mensual base en Ajustes del configurador.",
    )

    _code_uniq = models.Constraint(
        "unique(code)", "El código de la operación de fabricación debe ser único."
    )

    @api.constrains("code", "minutes", "cost_per_hour")
    def _check_values(self):
        for record in self:
            if not record.code or not CODE_RE.match(record.code):
                raise ValidationError(
                    "El código de la operación solo admite minúsculas, números y guion bajo."
                )
            if record.minutes < 0 or record.cost_per_hour < 0:
                raise ValidationError(
                    "Los minutos y la tarifa por hora de la operación no pueden ser negativos."
                )
