from odoo import api, fields, models
from odoo.exceptions import ValidationError


class InfinitiBoardSize(models.Model):
    _name = "infiniti.board.size"
    _description = "Tamaño o lote de tablero por material"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Char("Código", required=True, index=True)
    sequence = fields.Integer(default=10)
    material_id = fields.Many2one(
        "infiniti.material",
        string="Material",
        required=True,
        ondelete="cascade",
        index=True,
    )
    width_mm = fields.Integer("Ancho (mm)", required=True, default=2400)
    height_mm = fields.Integer("Alto (mm)", required=True, default=3050)
    lot = fields.Char(
        "Lote / procedencia",
        help="Lote o almacén de procedencia del tablero; se muestra en el despiece.",
    )
    cost_per_board = fields.Float(
        "Coste por tablero",
        required=True,
        default=0.0,
        help="Coste de compra por tablero; 0 usa el precio por m² del material para elegir.",
    )
    active = fields.Boolean(default=True)

    _code_uniq = models.Constraint(
        "unique(code)",
        "El código del tamaño de tablero debe ser único.",
    )
    _width_min = models.Constraint(
        "CHECK (width_mm >= 100)",
        "El ancho del tablero debe ser al menos 100 mm.",
    )
    _height_min = models.Constraint(
        "CHECK (height_mm >= 100)",
        "El alto del tablero debe ser al menos 100 mm.",
    )
    _cost_nonneg = models.Constraint(
        "CHECK (cost_per_board >= 0)",
        "El coste por tablero no puede ser negativo.",
    )

    @api.constrains("width_mm", "height_mm", "cost_per_board")
    def _check_dimensions(self):
        for record in self:
            if record.width_mm < 100:
                raise ValidationError("El ancho del tablero debe ser al menos 100 mm.")
            if record.height_mm < 100:
                raise ValidationError("El alto del tablero debe ser al menos 100 mm.")
            if record.cost_per_board < 0:
                raise ValidationError("El coste por tablero no puede ser negativo.")
