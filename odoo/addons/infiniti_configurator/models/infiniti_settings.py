from odoo import api, fields, models
from odoo.exceptions import ValidationError

from ..brand_theme import ensure_infiniti_theme


class InfinitiSettings(models.Model):
    _name = "infiniti.settings"
    _description = "Configuración del configurador"

    default_board_width_mm = fields.Integer("Ancho de tablero (mm)", required=True, default=2400)
    default_board_height_mm = fields.Integer("Alto de tablero (mm)", required=True, default=3050)
    kerf_mm = fields.Float("Kerf (mm)", required=True, default=4.0)
    min_remnant_width_mm = fields.Integer("Ancho mínimo de retazo (mm)", required=True, default=150)
    min_remnant_height_mm = fields.Integer("Alto mínimo de retazo (mm)", required=True, default=150)
    margin_pct = fields.Float("Margen (%)", required=True, default=30.0)
    edge_banding_price_per_m = fields.Float("Canto (precio por metro)", required=True, default=2.5)
    labor_monthly_salary = fields.Float(
        "Sueldo mensual base",
        required=True,
        default=620.0,
        help="Salario mensual de referencia para calcular la tarifa horaria de las operaciones internas (por defecto 620 USD, salario base de Ecuador).",
    )
    labor_monthly_hours = fields.Float(
        "Horas laborables al mes",
        required=True,
        default=160.0,
        help="Horas productivas mensuales usadas para derivar la tarifa horaria: sueldo mensual / horas laborables.",
    )
    labor_hourly_rate = fields.Float(
        "Tarifa horaria de mano de obra",
        compute="_compute_labor_hourly_rate",
        store=True,
        readonly=True,
        digits=(12, 4),
        help="Sueldo mensual base dividido entre las horas laborables al mes. Se propaga a las operaciones internas y centros de trabajo.",
    )
    fabrication_fee_enabled = fields.Boolean(
        "Cobrar fee fijo de fabricación",
        default=False,
        help="Desactivado por defecto. El fee fijo global se suma una sola vez por mueble antes del margen; sustituye al antiguo fee por arquetipo.",
    )
    fabrication_fee_fixed = fields.Float(
        "Fee fijo de fabricación (moneda empresa)",
        default=0.0,
        help="Importe global del fee fijo de fabricación. Solo se cobra si la casilla anterior está activa.",
    )
    material_cost_mode = fields.Selection(
        [
            ("used_area", "Metros cuadrados usados por tablero (recomendado)"),
            ("sheet_usage", "Tablero completo (legado)"),
            ("net_area", "Área neta de piezas (legado)"),
        ],
        string="Modo de costo de tableros",
        required=True,
        default="used_area",
    )
    offcut_value_pct = fields.Float(
        "Valoración de retazos (%)",
        required=True,
        default=100.0,
        help="Porcentaje del precio/m² del material que se cobra por retazos reutilizados.",
    )
    edge_band_trim_waste_pct = fields.Float(
        "Merma de canto (%)",
        required=True,
        default=5.0,
        help="Merma porcentual aplicada a los metros lineales de canto.",
    )
    rounding_rule = fields.Selection(
        [
            ("cent", "Centavos"),
            ("0.05", "Múltiplo de 0,05"),
            ("0.10", "Múltiplo de 0,10"),
            ("0.90", "Terminación ,90"),
            ("0.99", "Terminación ,99"),
        ],
        string="Regla de redondeo del precio final",
        required=True,
        default="cent",
    )
    currency_id = fields.Many2one(
        "res.currency",
        string="Moneda",
        required=True,
        default=lambda self: self.env.company.currency_id,
    )
    config_product_id = fields.Many2one(
        "product.product",
        string="Producto configurable",
        help="Producto de Odoo que se añade al carrito; sus impuestos se aplican al pedido.",
    )
    website_id = fields.Many2one(
        "website",
        string="Web del carrito",
        help="Si se deja vacío se usa la primera web publicada.",
    )

    @api.depends("labor_monthly_salary", "labor_monthly_hours")
    def _compute_labor_hourly_rate(self):
        for record in self:
            hours = record.labor_monthly_hours or 0.0
            record.labor_hourly_rate = (
                round((record.labor_monthly_salary or 0.0) / hours, 4) if hours > 0 else 0.0
            )

    @api.constrains("labor_monthly_salary", "labor_monthly_hours", "fabrication_fee_fixed")
    def _check_labor_parameters(self):
        for record in self:
            if record.labor_monthly_salary < 0:
                raise ValidationError("El sueldo mensual base no puede ser negativo.")
            if record.labor_monthly_hours <= 0:
                raise ValidationError("Las horas laborables al mes deben ser mayores que cero.")
            if record.fabrication_fee_fixed < 0:
                raise ValidationError("El fee fijo de fabricación no puede ser negativo.")

    def _sync_labor_rates(self):
        """Propaga la tarifa derivada del sueldo a operaciones internas y centros de trabajo."""
        Operation = self.env["infiniti.fabrication.operation"].sudo().with_context(active_test=False)
        Workcenter = (
            self.env["mrp.workcenter"].sudo().with_context(active_test=False)
            if "mrp.workcenter" in self.env
            else None
        )
        workcenter_codes = [
            "WC-MELAMINA",
            "WC-MDF",
            "WC-MADERA",
            "WC-METAL",
            "WC-ENSAMBLAJE",
            "WC-ACABADOS",
        ]
        for record in self:
            rate = record.labor_hourly_rate or 0.0
            operations = Operation.search([])
            if operations:
                operations.write({"cost_per_hour": rate})
            if Workcenter is None:
                continue
            workcenters = Workcenter.search([("code", "in", workcenter_codes)])
            extra_ids = set()
            for field_name in ("assembly_workcenter_id", "finishing_workcenter_id"):
                workcenter = getattr(record, field_name, False)
                if workcenter:
                    extra_ids.add(workcenter.id)
            if extra_ids:
                workcenters |= Workcenter.browse(sorted(extra_ids))
            if workcenters:
                workcenters.write({"costs_hour": rate})

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        records._sync_labor_rates()
        return records

    def write(self, vals):
        res = super().write(vals)
        if any(key in vals for key in ("labor_monthly_salary", "labor_monthly_hours")):
            self._sync_labor_rates()
        return res

    def action_apply_infiniti_theme(self):
        self.ensure_one()
        ensure_infiniti_theme(self.env)
        return {
            "type": "ir.actions.client",
            "tag": "display_notification",
            "params": {
                "title": "Tema Infiniti Furniti",
                "message": (
                    "Paleta, tipografías (Manrope/Inter), logo y estilos de marca aplicados "
                    "al Website activo."
                ),
                "type": "success",
                "sticky": False,
            },
        }

    @api.model
    def get_settings(self):
        settings = self.sudo().search([], order="id", limit=1)
        if not settings:
            settings = self.sudo().create({})
        return settings
