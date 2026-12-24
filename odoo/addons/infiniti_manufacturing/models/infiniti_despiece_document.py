import base64
import json
import logging

from odoo import _, api, fields, models
from odoo.exceptions import UserError

_logger = logging.getLogger(__name__)


class InfinitiDespieceDocument(models.Model):
    _name = "infiniti.despiece.document"
    _description = "Documento histórico e inmutable de despiece"
    _order = "configuration_id desc, version desc, id desc"

    name = fields.Char("Nombre", required=True)
    configuration_id = fields.Many2one(
        "infiniti.configuration",
        string="Configuración",
        ondelete="set null",
        index=True,
    )
    config_uuid = fields.Char("UUID de configuración", required=True, index=True)
    version = fields.Integer("Versión", required=True, default=1)
    variant_key = fields.Char("Clave de variante (hash)", index=True)
    product_id = fields.Many2one(
        "product.product",
        string="Variante configurada",
        ondelete="set null",
        index=True,
    )
    bom_id = fields.Many2one(
        "mrp.bom",
        string="Lista de materiales",
        ondelete="set null",
    )
    snapshot_json = fields.Text("Snapshot JSON", required=True, readonly=True)
    snapshot_hash = fields.Char("Hash SHA-256", required=True, index=True, readonly=True)
    pdf_document = fields.Binary("PDF histórico", attachment=True, readonly=True)
    reference_image = fields.Binary("Imagen de referencia", attachment=True, readonly=True)
    reference_image_mime = fields.Char("MIME de imagen", readonly=True)
    reference_image_source = fields.Selection(
        [
            ("scene", "Escena 3D"),
            ("fallback", "Referencia 2D"),
            ("placeholder", "Respaldo Odoo"),
        ],
        string="Origen de la imagen",
        readonly=True,
        default="placeholder",
    )
    reference_image_hash = fields.Char("Hash de la imagen", readonly=True)
    reference_image_filename = fields.Char("Nombre de archivo", readonly=True)
    company_id = fields.Many2one(
        "res.company",
        string="Empresa",
        required=True,
        default=lambda self: self.env.company,
        index=True,
    )

    _configuration_version_uniq = models.Constraint(
        "unique(config_uuid, version)",
        "Ya existe una versión de despiece para esa configuración.",
    )

    @api.model_create_multi
    def create(self, vals_list):
        documents = super().create(vals_list)
        documents._ensure_pdf()
        return documents

    def write(self, vals):
        if self.env.context.get("infiniti_allow_pdf_write") and set(vals) == {"pdf_document"}:
            for record in self:
                if record.pdf_document:
                    raise UserError(
                        _("El PDF histórico del despiece ya fue generado y no puede modificarse.")
                    )
            return super().write(vals)
        raise UserError(
            _("El documento histórico de despiece es inmutable y no puede modificarse.")
        )

    def unlink(self):
        if self.env.context.get("infiniti_allow_despiece_unlink"):
            return super().unlink()
        raise UserError(_("El documento histórico de despiece no puede eliminarse."))

    def _ensure_pdf(self):
        for record in self:
            if record.pdf_document:
                continue
            try:
                pdf_bytes, _report_type = (
                    self.env["ir.actions.report"]
                    .sudo()
                    ._render_qweb_pdf(
                        "infiniti_manufacturing.action_report_despiece_document",
                        record.ids,
                    )
                )
            except Exception as error:  # pragma: no cover - depende de wkhtmltopdf
                _logger.exception("No se pudo generar el PDF del despiece %s", record.id)
                raise UserError(
                    _("No se pudo generar el PDF histórico del despiece: %s", error)
                ) from error
            record.with_context(infiniti_allow_pdf_write=True).write(
                {"pdf_document": base64.b64encode(pdf_bytes)}
            )
        return True

    def report_data(self):
        self.ensure_one()
        try:
            snapshot = json.loads(self.snapshot_json or "{}")
        except ValueError:
            snapshot = {}
        cut_plan = snapshot.get("cutPlan") or {}
        materials_by_code = {
            material.get("code"): material for material in snapshot.get("materials") or []
        }
        reference_image_data_url = ""
        if self.reference_image:
            raw = self.reference_image
            encoded = raw.decode("ascii") if isinstance(raw, bytes) else raw
            mime = self.reference_image_mime or "image/png"
            reference_image_data_url = "data:%s;base64,%s" % (mime, encoded)
        return {
            "document": self,
            "snapshot": snapshot,
            "dimensions": snapshot.get("dimensions") or {},
            "interior": snapshot.get("interior") or {},
            "materials": snapshot.get("materials") or [],
            "materials_by_code": materials_by_code,
            "components": snapshot.get("components") or [],
            "pieces": snapshot.get("pieces") or [],
            "sheets": cut_plan.get("sheets") or [],
            "totals": snapshot.get("totals") or {},
            "costs": snapshot.get("costs") or {},
            "created_date": self.create_date,
            "reference_image_data_url": reference_image_data_url,
            "reference_image_source": self.reference_image_source,
        }

    def action_download_pdf(self):
        self.ensure_one()
        return self.env.ref(
            "infiniti_manufacturing.action_report_despiece_document"
        ).report_action(self)


class IrAttachment(models.Model):
    _inherit = "ir.attachment"

    infiniti_despiece_locked = fields.Boolean(
        "Adjunto histórico bloqueado",
        default=False,
        copy=False,
        help="Si está activo, el contenido del adjunto histórico del despiece no puede modificarse ni eliminarse.",
    )

    _INFINITI_LOCKED_FIELDS = {
        "datas",
        "raw",
        "db_datas",
        "store_fname",
        "checksum",
        "name",
        "res_model",
        "res_id",
        "res_field",
        "mimetype",
        "description",
        "type",
        "public",
        "infiniti_despiece_locked",
    }

    def write(self, vals):
        if not self.env.context.get("infiniti_allow_locked_attachment") and any(
            record.infiniti_despiece_locked for record in self
        ) and any(field in vals for field in self._INFINITI_LOCKED_FIELDS):
            raise UserError(_("El adjunto histórico del despiece es inmutable."))
        return super().write(vals)

    def unlink(self):
        if not self.env.context.get("infiniti_allow_locked_attachment") and any(
            record.infiniti_despiece_locked for record in self
        ):
            raise UserError(_("El adjunto histórico del despiece no puede eliminarse."))
        return super().unlink()
