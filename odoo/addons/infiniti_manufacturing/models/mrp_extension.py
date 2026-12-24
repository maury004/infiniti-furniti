from odoo import _, api, fields, models
from odoo.exceptions import UserError


class MrpBom(models.Model):
    _inherit = "mrp.bom"

    infiniti_snapshot_hash = fields.Char(
        "Hash del snapshot del configurador",
        index=True,
        copy=False,
        readonly=True,
    )


class MrpProduction(models.Model):
    _inherit = "mrp.production"

    infiniti_configuration_id = fields.Many2one(
        "infiniti.configuration",
        string="Configuración del configurador",
        ondelete="set null",
        index=True,
        copy=False,
        readonly=True,
    )
    infiniti_despiece_document_id = fields.Many2one(
        "infiniti.despiece.document",
        string="Documento de despiece",
        ondelete="set null",
        copy=False,
        readonly=True,
    )
    infiniti_despiece_attachment_id = fields.Many2one(
        "ir.attachment",
        string="Adjunto del despiece",
        ondelete="set null",
        copy=False,
        readonly=True,
    )
    infiniti_reference_image_attachment_id = fields.Many2one(
        "ir.attachment",
        string="Adjunto de imagen de referencia",
        ondelete="set null",
        copy=False,
        readonly=True,
    )
    infiniti_reference_image = fields.Binary(
        "Imagen de referencia",
        related="infiniti_despiece_document_id.reference_image",
        readonly=True,
    )
    infiniti_reference_image_mime = fields.Char(
        "MIME de imagen de referencia",
        related="infiniti_despiece_document_id.reference_image_mime",
        readonly=True,
    )
    infiniti_despiece_hash = fields.Char("Hash del despiece", copy=False, readonly=True)
    infiniti_despiece_version = fields.Integer("Versión del despiece", copy=False, readonly=True)
    infiniti_business_state = fields.Selection(
        [
            ("pending", "Pendiente"),
            ("planned", "Planificada"),
            ("assigned", "Asignada"),
            ("in_progress", "En proceso"),
            ("done", "Finalizada"),
            ("cancelled", "Cancelada"),
        ],
        string="Estado de negocio",
        compute="_compute_infiniti_business_state",
        store=True,
        index=True,
    )
    infiniti_progress_pct = fields.Float(
        "Avance (%)",
        compute="_compute_infiniti_progress_pct",
        store=True,
        digits=(16, 1),
    )

    @api.depends(
        "state",
        "is_planned",
        "workorder_ids.state",
        "workorder_ids.infiniti_employee_id",
        "workorder_ids.date_start",
        "workorder_ids.date_finished",
    )
    def _compute_infiniti_business_state(self):
        for production in self:
            if production.state == "cancel":
                production.infiniti_business_state = "cancelled"
                continue
            if production.state == "done":
                production.infiniti_business_state = "done"
                continue
            active_workorders = production.workorder_ids.filtered(
                lambda wo: wo.state != "cancel"
            )
            if production.state == "progress" or production.state == "to_close" or any(
                wo.state == "progress" for wo in active_workorders
            ):
                production.infiniti_business_state = "in_progress"
                continue
            if active_workorders and all(
                wo.infiniti_employee_id for wo in active_workorders
            ):
                production.infiniti_business_state = "assigned"
                continue
            planned_workorders = bool(active_workorders) and all(
                wo.date_start and wo.date_finished for wo in active_workorders
            )
            if production.is_planned or planned_workorders:
                production.infiniti_business_state = "planned"
                continue
            production.infiniti_business_state = "pending"

    @api.depends("state", "qty_produced", "product_qty", "workorder_ids.state")
    def _compute_infiniti_progress_pct(self):
        for production in self:
            if production.state == "done":
                production.infiniti_progress_pct = 100.0
                continue
            if production.state == "cancel":
                production.infiniti_progress_pct = 0.0
                continue
            active_workorders = production.workorder_ids.filtered(
                lambda wo: wo.state != "cancel"
            )
            if active_workorders:
                done = active_workorders.filtered(lambda wo: wo.state == "done")
                pct = 100.0 * len(done) / len(active_workorders)
            elif production.product_qty:
                pct = 100.0 * production.qty_produced / production.product_qty
            else:
                pct = 0.0
            production.infiniti_progress_pct = max(0.0, min(100.0, pct))

    @api.model_create_multi
    def create(self, vals_list):
        productions = super().create(vals_list)
        self.env["infiniti.manufacturing.service"].sudo().attach_despiece_to_production(
            productions
        )
        return productions

    def action_view_despiece(self):
        self.ensure_one()
        if self.infiniti_despiece_attachment_id:
            return {
                "type": "ir.actions.act_url",
                "url": "/web/content/%s?download=true" % self.infiniti_despiece_attachment_id.id,
                "target": "self",
            }
        if self.infiniti_despiece_document_id:
            return self.infiniti_despiece_document_id.action_download_pdf()
        raise UserError(_("Esta orden de fabricación no tiene un despiece histórico adjunto."))

    def action_view_infiniti_configuration(self):
        self.ensure_one()
        if not self.infiniti_configuration_id:
            raise UserError(_("Esta orden no está vinculada a una configuración del configurador."))
        return {
            "type": "ir.actions.act_window",
            "res_model": "infiniti.configuration",
            "res_id": self.infiniti_configuration_id.id,
            "view_mode": "form",
            "target": "current",
        }

    def action_view_reference_image(self):
        self.ensure_one()
        if self.infiniti_reference_image_attachment_id:
            return {
                "type": "ir.actions.act_url",
                "url": "/web/content/%s?download=true"
                % self.infiniti_reference_image_attachment_id.id,
                "target": "self",
            }
        raise UserError(_("Esta orden de fabricación no tiene imagen de referencia adjunta."))

    def button_mark_done(self):
        for production in self:
            active_workorders = production.workorder_ids.filtered(
                lambda wo: wo.state != "cancel"
            )
            if active_workorders and any(
                wo.state != "done" for wo in active_workorders
            ):
                raise UserError(
                    _(
                        "Finalice todas las órdenes de trabajo de %s antes de cerrar la fabricación.",
                        production.name or production.id,
                    )
                )
        result = super().button_mark_done()
        service = self.env["infiniti.manufacturing.service"].sudo()
        for production in self:
            if production.state == "done":
                service.create_offcuts_for_production(production)
        return result


class MrpWorkorder(models.Model):
    _inherit = "mrp.workorder"

    infiniti_employee_id = fields.Many2one(
        "hr.employee",
        string="Empleado responsable",
        ondelete="set null",
        index=True,
    )
    infiniti_assigned_at = fields.Datetime(
        "Asignada el", readonly=True, copy=False
    )
    infiniti_assigned_by_id = fields.Many2one(
        "res.users", string="Asignada por", readonly=True, copy=False
    )
    infiniti_business_state = fields.Selection(
        [
            ("pending", "Pendiente"),
            ("planned", "Planificada"),
            ("assigned", "Asignada"),
            ("in_progress", "En proceso"),
            ("done", "Finalizada"),
            ("cancelled", "Cancelada"),
        ],
        string="Estado de negocio",
        compute="_compute_infiniti_business_state",
        store=True,
        index=True,
    )
    infiniti_progress_pct = fields.Float(
        "Avance (%)",
        compute="_compute_infiniti_progress_pct",
        digits=(16, 1),
    )

    @api.depends("state", "infiniti_employee_id", "date_start", "date_finished")
    def _compute_infiniti_business_state(self):
        for workorder in self:
            if workorder.state == "cancel":
                workorder.infiniti_business_state = "cancelled"
            elif workorder.state == "done":
                workorder.infiniti_business_state = "done"
            elif workorder.state == "progress":
                workorder.infiniti_business_state = "in_progress"
            elif workorder.infiniti_employee_id:
                workorder.infiniti_business_state = "assigned"
            elif workorder.date_start and workorder.date_finished:
                workorder.infiniti_business_state = "planned"
            else:
                workorder.infiniti_business_state = "pending"

    @api.depends("state", "progress")
    def _compute_infiniti_progress_pct(self):
        for workorder in self:
            if workorder.state == "done":
                workorder.infiniti_progress_pct = 100.0
            elif workorder.state == "cancel":
                workorder.infiniti_progress_pct = 0.0
            elif workorder.state == "progress":
                workorder.infiniti_progress_pct = max(
                    1.0, min(99.0, round(workorder.progress or 0.0, 1))
                )
            else:
                workorder.infiniti_progress_pct = 0.0

    def write(self, vals):
        vals = dict(vals)
        if "infiniti_employee_id" in vals:
            if vals["infiniti_employee_id"]:
                vals["infiniti_assigned_at"] = fields.Datetime.now()
                vals["infiniti_assigned_by_id"] = self.env.user.id
            else:
                vals["infiniti_assigned_at"] = False
                vals["infiniti_assigned_by_id"] = False
        return super().write(vals)

    def _infiniti_employee_for_current_user(self):
        return (
            self.env["hr.employee"]
            .sudo()
            .search(
                [
                    ("user_id", "=", self.env.user.id),
                    ("company_id", "=", self.env.company.id),
                ],
                limit=1,
            )
        )

    def button_start(self, raise_on_invalid_state=False):
        for workorder in self:
            if not workorder.infiniti_employee_id:
                employee = workorder._infiniti_employee_for_current_user()
                if employee:
                    workorder.write({"infiniti_employee_id": employee.id})
        return super().button_start(raise_on_invalid_state=raise_on_invalid_state)
