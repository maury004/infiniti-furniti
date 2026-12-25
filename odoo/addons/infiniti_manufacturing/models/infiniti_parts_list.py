import json
from collections import defaultdict

from odoo import api, fields, models
from odoo.exceptions import UserError


def _edge_summary(piece):
    edges = piece.get("edgeBanding") or {}
    labels = []
    if edges.get("top"):
        labels.append("sup")
    if edges.get("bottom"):
        labels.append("inf")
    if edges.get("left"):
        labels.append("izq")
    if edges.get("right"):
        labels.append("der")
    return ", ".join(labels) if labels else "-"


class InfinitiPartsListLine(models.TransientModel):
    _name = "infiniti.parts.list.line"
    _description = "Línea consolidada del listado total de piezas"
    _order = "sequence, id"

    wizard_id = fields.Many2one(
        "infiniti.parts.list.wizard", string="Asistente", required=True, ondelete="cascade"
    )
    sequence = fields.Integer(default=10)
    label = fields.Char("Pieza", required=True)
    material_code = fields.Char("Código de material")
    material_label = fields.Char("Material")
    thickness_mm = fields.Float("Espesor (mm)", digits=(12, 2))
    width_mm = fields.Float("Ancho (mm)", digits=(12, 2))
    height_mm = fields.Float("Alto (mm)", digits=(12, 2))
    grain = fields.Selection(
        [("horizontal", "Horizontal"), ("vertical", "Vertical"), ("none", "Sin veta")],
        string="Veta",
        default="none",
    )
    edge_banding = fields.Char("Canto")
    edge_band_code = fields.Char("Tipo de canto")
    quantity = fields.Integer("Cantidad total", required=True, default=1)
    source_orders = fields.Char("Muebles / órdenes")


class InfinitiPartsListWizard(models.TransientModel):
    _name = "infiniti.parts.list.wizard"
    _description = "Listado total de piezas a fabricar"

    production_ids = fields.Many2many(
        "mrp.production",
        "infiniti_parts_list_production_rel",
        "wizard_id",
        "production_id",
        string="Muebles / órdenes a fabricar",
        domain="[('infiniti_despiece_document_id', '!=', False)]",
        help="Selecciona las órdenes de fabricación (muebles configurados) que quieres consolidar.",
    )
    line_ids = fields.One2many(
        "infiniti.parts.list.line", "wizard_id", string="Listado total de piezas", readonly=True
    )
    total_orders = fields.Integer("Muebles / órdenes seleccionados", readonly=True)
    total_pieces = fields.Integer("Total de piezas", readonly=True)
    generated = fields.Boolean("Listado generado", default=False, readonly=True)

    @api.model
    def action_open_from_productions(self, production_ids):
        wizard = self.create({"production_ids": [(6, 0, list(production_ids or []))]})
        return {
            "type": "ir.actions.act_window",
            "name": "Listado total de piezas",
            "res_model": self._name,
            "res_id": wizard.id,
            "view_mode": "form",
            "target": "new",
        }

    def action_generate(self):
        self.ensure_one()
        if not self.production_ids:
            raise UserError("Selecciona al menos un mueble u orden de fabricación.")
        aggregated = {}
        missing = []
        for production in self.production_ids:
            document = production.infiniti_despiece_document_id or (
                production.infiniti_configuration_id.despiece_document_id
            )
            if not document or not document.snapshot_json:
                missing.append(production.display_name)
                continue
            try:
                snapshot = json.loads(document.snapshot_json)
            except ValueError:
                missing.append(production.display_name)
                continue
            materials = {
                material.get("code"): material.get("label") or material.get("code")
                for material in snapshot.get("materials") or []
            }
            for piece in snapshot.get("pieces") or []:
                material_code = piece.get("materialCode") or piece.get("materialId") or ""
                key = (
                    piece.get("label") or "Pieza",
                    material_code,
                    round(float(piece.get("thicknessMm") or 0.0), 2),
                    round(float(piece.get("widthMm") or 0.0), 2),
                    round(float(piece.get("heightMm") or 0.0), 2),
                    piece.get("grain") or "none",
                    _edge_summary(piece),
                    piece.get("edgeBandId") or "",
                )
                row = aggregated.get(key)
                if not row:
                    row = {
                        "sequence": 0,
                        "label": key[0],
                        "material_code": material_code,
                        "material_label": materials.get(material_code) or material_code,
                        "thickness_mm": key[2],
                        "width_mm": key[3],
                        "height_mm": key[4],
                        "grain": key[5],
                        "edge_banding": key[6],
                        "edge_band_code": key[7] or "-",
                        "quantity": 0,
                        "orders": set(),
                    }
                    aggregated[key] = row
                row["quantity"] += 1
                row["orders"].add(production.display_name)
        if missing and not aggregated:
            raise UserError(
                "Las órdenes seleccionadas no tienen despiece histórico disponible: %s"
                % ", ".join(missing)
            )
        if not aggregated:
            raise UserError("No se encontraron piezas en las órdenes seleccionadas.")
        self.line_ids.unlink()
        line_vals = []
        ordered = sorted(
            aggregated.values(),
            key=lambda row: (
                row["material_label"],
                row["label"],
                row["thickness_mm"],
                row["height_mm"],
                row["width_mm"],
                row["edge_banding"],
            ),
        )
        for index, row in enumerate(ordered, start=1):
            vals = {key: value for key, value in row.items() if key != "orders"}
            vals.update(
                {
                    "sequence": index * 10,
                    "wizard_id": self.id,
                    "source_orders": ", ".join(sorted(row["orders"])),
                }
            )
            line_vals.append(vals)
        self.env["infiniti.parts.list.line"].create(line_vals)
        self.write(
            {
                "generated": True,
                "total_orders": len(self.production_ids),
                "total_pieces": sum(row["quantity"] for row in ordered),
            }
        )
        return True
