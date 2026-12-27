import logging

from odoo import api, fields, models
from odoo.exceptions import ValidationError

_logger = logging.getLogger(__name__)


class InfinitiPrintTemplate(models.Model):
    _name = "infiniti.print.template"
    _description = "Plantilla de impresión del configurador"
    _order = "sequence, id"

    name = fields.Char("Nombre", required=True)
    code = fields.Selection(
        [
            ("despiece_document", "Despiece de fabricación"),
        ],
        string="Documento",
        required=True,
        default="despiece_document",
        index=True,
    )
    sequence = fields.Integer("Orden", default=10)
    active = fields.Boolean("Activo", default=True)
    company_id = fields.Many2one(
        "res.company",
        string="Empresa",
        required=True,
        default=lambda self: self.env.company,
        index=True,
    )
    layout_id = fields.Many2one(
        "report.layout",
        string="Document Layout de Odoo",
        required=True,
        ondelete="restrict",
        default=lambda self: self.env.ref("web.report_layout_bold", raise_if_not_found=False),
        help="Layout de documento propuesto por Odoo (Light, Striped, Boxed, Bold, Bubble, Wave, Folder).",
    )
    layout_key = fields.Char(
        "Clave técnica del layout",
        related="layout_id.view_id.key",
        readonly=True,
    )
    show_reference_image = fields.Boolean(
        "Mostrar imagen de referencia",
        default=True,
    )
    show_costs = fields.Boolean(
        "Mostrar desglose interno de costos",
        default=True,
        help="Solo visible para el fabricante; nunca se expone al cliente.",
    )
    notes = fields.Text("Notas")
    preview = fields.Html(
        "Vista previa",
        compute="_compute_preview",
        sanitize=False,
        readonly=True,
    )

    _code_company_uniq = models.Constraint(
        "unique(code, company_id)",
        "Ya existe una plantilla de impresión para ese documento y empresa.",
    )

    @api.constrains("layout_id")
    def _check_layout(self):
        for record in self:
            if record.layout_id and not record.layout_id.view_id:
                raise ValidationError(
                    "El Document Layout seleccionado no tiene una vista QWeb asociada."
                )

    @api.depends(
        "code",
        "layout_id",
        "layout_id.view_id.key",
        "show_costs",
        "show_reference_image",
        "company_id",
        "active",
    )
    def _compute_preview(self):
        for record in self:
            record.preview = record._render_preview() or False

    def _render_preview(self):
        self.ensure_one()
        if not self.code:
            return ""
        if "infiniti.despiece.document" not in self.env:
            return (
                "<div class='p-4 text-muted'>La vista previa estará disponible "
                "cuando el módulo de fabricación esté instalado.</div>"
            )
        Document = self.env["infiniti.despiece.document"].sudo()
        document = Document.search(
            [("company_id", "=", self.company_id.id)], order="id desc", limit=1
        )
        if not document:
            document = Document.search([], order="id desc", limit=1)
        if not document:
            return (
                "<div class='p-4 text-muted'>Aún no hay documentos de despiece generados. "
                "La vista previa mostrará el último despiece disponible.</div>"
            )
        report = self.env.ref(
            "infiniti_manufacturing.action_report_despiece_document",
            raise_if_not_found=False,
        )
        if not report:
            return ""
        layout_key = (
            self.layout_id.view_id.key
            if self.layout_id and self.layout_id.view_id
            else "web.external_layout_bold"
        )
        try:
            html, _report_type = (
                report.sudo()
                .with_context(
                    infiniti_preview_layout_key=layout_key,
                    infiniti_preview_show_costs=bool(self.show_costs),
                    infiniti_preview_show_reference_image=bool(self.show_reference_image),
                )
                ._render_qweb_html(report.report_name, document.ids)
            )
            return html.decode("utf-8", "replace") if isinstance(html, bytes) else str(html)
        except Exception:
            _logger.exception("No se pudo renderizar la vista previa de la plantilla de impresión")
            return (
                "<div class='p-4 text-danger'>No se pudo generar la vista previa. "
                "Revise el log de Odoo.</div>"
            )
