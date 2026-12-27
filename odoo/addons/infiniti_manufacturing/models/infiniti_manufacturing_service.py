import base64
import hashlib
import hmac
import json
import logging
import re
from io import BytesIO

from odoo import _, models
from odoo.exceptions import UserError
from odoo.fields import Command

_logger = logging.getLogger(__name__)

_DATA_IMAGE_RE = re.compile(r"^data:(image/(?:png|jpeg|webp));base64,(.+)$", re.S)
_IMAGE_EXTENSIONS = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}
_MAX_REFERENCE_IMAGE_BYTES = 1_000_000


class InfinitiManufacturingService(models.AbstractModel):
    _name = "infiniti.manufacturing.service"
    _description = "Servicio de fabricación bajo demanda del configurador"

    # ---------------------------------------------------------------------
    # Utilidades de catálogo e inventario
    # ---------------------------------------------------------------------

    def _uom(self, xmlid):
        uom = self.env.ref(xmlid, raise_if_not_found=False)
        if not uom:
            raise UserError(_("No se encontró la unidad de medida estándar %s.", xmlid))
        return uom.sudo()

    def _product_category(self):
        Category = self.env["product.category"].sudo()
        category = Category.search([("name", "=", "Materiales configurador")], limit=1)
        if not category:
            category = Category.create({"name": "Materiales configurador"})
        return category

    def _ensure_inventory_product(
        self,
        *,
        record,
        reference_prefix,
        uom,
        cost_field,
        default_name,
        update_cost=False,
    ):
        Product = self.env["product.product"].sudo().with_context(active_test=False)
        product = record.product_id
        if product and product.exists():
            if update_cost:
                product.write({"standard_price": float(getattr(record, cost_field) or 0.0)})
            return product
        code = "%s-%s" % (reference_prefix, (record.code or "SIN-CODIGO").upper())
        product = Product.search([("default_code", "=", code)], limit=1)
        if not product:
            product = Product.create(
                {
                    "name": record.name or default_name,
                    "default_code": code,
                    "type": "consu",
                    "is_storable": True,
                    "uom_id": uom.id,
                    "standard_price": float(getattr(record, cost_field) or 0.0),
                    "sale_ok": False,
                    "purchase_ok": True,
                    "categ_id": self._product_category().id,
                }
            )
        else:
            vals = {}
            if not product.is_storable:
                vals["is_storable"] = True
                vals["type"] = "consu"
            if product.uom_id.id != uom.id:
                vals["uom_id"] = uom.id
            if not product.active:
                vals["active"] = True
            if vals:
                product.write(vals)
        record.with_context(infiniti_skip_product_sync=True).write({"product_id": product.id})
        return product

    def ensure_material_products(self, materials):
        uom = self._uom("uom.product_uom_square_meter")
        for material in materials:
            self._ensure_inventory_product(
                record=material,
                reference_prefix="INF-MAT",
                uom=uom,
                cost_field="price_per_m2",
                default_name="Material",
            )
        return True

    def ensure_edgeband_products(self, edgebands):
        uom = self._uom("uom.product_uom_meter")
        for edgeband in edgebands:
            self._ensure_inventory_product(
                record=edgeband,
                reference_prefix="INF-EDGE",
                uom=uom,
                cost_field="price_per_meter",
                default_name="Canto",
            )
        return True

    def ensure_hardware_products(self, hardwares):
        accessory_categories = {
            "rod",
            "rod_support",
            "leg",
            "grommet",
            "hanger",
            "wall_fixing",
            "adjustable_foot",
            "lighting",
        }
        for hardware in hardwares:
            is_accessory = getattr(hardware, "category", "slide") in accessory_categories
            is_meter = getattr(hardware, "uom", "unit") == "m"
            uom = self._uom("uom.product_uom_meter" if is_meter else "uom.product_uom_unit")
            self._ensure_inventory_product(
                record=hardware,
                reference_prefix="INF-ACC" if is_accessory else "INF-HW",
                uom=uom,
                cost_field="unit_price",
                default_name="Accesorio" if is_accessory else "Herraje",
            )
        return True

    def sync_material_products(self, materials):
        for material in materials:
            if material.product_id:
                material.product_id.sudo().write(
                    {"standard_price": float(material.price_per_m2 or 0.0)}
                )
        return True

    def sync_edgeband_products(self, edgebands):
        for edgeband in edgebands:
            if edgeband.product_id:
                edgeband.product_id.sudo().write(
                    {"standard_price": float(edgeband.price_per_meter or 0.0)}
                )
        return True

    def sync_hardware_products(self, hardwares):
        for hardware in hardwares:
            if hardware.product_id:
                hardware.product_id.sudo().write(
                    {"standard_price": float(hardware.unit_price or 0.0)}
                )
        return True

    def ensure_all_products(self):
        env = self.env
        self.ensure_material_products(
            env["infiniti.material"].sudo().with_context(active_test=False).search([])
        )
        self.ensure_edgeband_products(
            env["infiniti.edgeband"].sudo().with_context(active_test=False).search([])
        )
        self.ensure_hardware_products(
            env["infiniti.hardware"].sudo().with_context(active_test=False).search([])
        )
        return True

    # ---------------------------------------------------------------------
    # Rutas, plantilla y atributo de configuración
    # ---------------------------------------------------------------------

    def ensure_routes(self):
        env = self.env
        mto = env.ref("stock.route_warehouse0_mto", raise_if_not_found=False)
        manufacture = env.ref("mrp.route_warehouse0_manufacture", raise_if_not_found=False)
        if not mto or not manufacture:
            raise UserError(_("No se encontraron las rutas estándar MTO/Manufactura de Odoo."))
        if not mto.active:
            mto.sudo().write({"active": True})
        warehouse = env["stock.warehouse"].sudo().search([], limit=1)
        if warehouse and not warehouse.manufacture_to_resupply:
            warehouse.write({"manufacture_to_resupply": True})
        return mto.sudo(), manufacture.sudo()

    def ensure_configured_template(self):
        env = self.env
        settings = env["infiniti.settings"].sudo().get_settings()
        unit_uom = self._uom("uom.product_uom_unit")
        mto_route, manufacture_route = self.ensure_routes()
        config_product = settings.config_product_id

        template = settings.manufactured_product_tmpl_id
        if not template:
            template = env["product.template"].sudo().search(
                [("name", "=", "Mueble configurado (fabricación)")],
                limit=1,
            )
        vals = {
            "name": "Mueble configurado (fabricación)",
            "type": "consu",
            "is_storable": True,
            "uom_id": unit_uom.id,
            "sale_ok": False,
            "purchase_ok": False,
            "list_price": 0.0,
            "route_ids": [Command.set([mto_route.id, manufacture_route.id])],
        }
        if config_product and config_product.taxes_id:
            vals["taxes_id"] = [Command.set(config_product.taxes_id.ids)]
        if not template:
            template = env["product.template"].sudo().create(vals)
        else:
            write_vals = {
                "type": "consu",
                "is_storable": True,
                "uom_id": unit_uom.id,
                "sale_ok": False,
                "purchase_ok": False,
                "route_ids": [Command.set([mto_route.id, manufacture_route.id])],
            }
            if config_product and config_product.taxes_id:
                write_vals["taxes_id"] = [Command.set(config_product.taxes_id.ids)]
            if not template.active:
                write_vals["active"] = True
            template.write(write_vals)

        attribute = settings.configuration_attribute_id
        if not attribute:
            attribute = env["product.attribute"].sudo().search(
                [("name", "=", "Configuración")], limit=1
            )
            if not attribute:
                attribute = env["product.attribute"].sudo().create(
                    {"name": "Configuración", "create_variant": "always"}
                )
        settings_vals = {}
        if settings.manufactured_product_tmpl_id.id != template.id:
            settings_vals["manufactured_product_tmpl_id"] = template.id
        if settings.configuration_attribute_id.id != attribute.id:
            settings_vals["configuration_attribute_id"] = attribute.id
        if settings_vals:
            settings.write(settings_vals)
        return template, attribute

    # ---------------------------------------------------------------------
    # Snapshot, variante, BOM y documento histórico
    # ---------------------------------------------------------------------

    def _parse_snapshot(self, payload):
        snapshot_data = payload.get("manufacturingSnapshot")
        if not isinstance(snapshot_data, dict):
            raise UserError(
                _("Falta el snapshot de fabricación en el payload del carrito.")
            )
        snapshot_json = snapshot_data.get("json")
        snapshot_hash = snapshot_data.get("hash")
        if (
            not isinstance(snapshot_json, str)
            or not snapshot_json.strip()
            or not isinstance(snapshot_hash, str)
            or len(snapshot_hash) != 64
        ):
            raise UserError(_("El snapshot de fabricación no tiene un formato válido."))
        computed = hashlib.sha256(snapshot_json.encode("utf-8")).hexdigest()
        if not hmac.compare_digest(computed, snapshot_hash.lower()):
            raise UserError(_("El hash del snapshot de fabricación no coincide con su contenido."))
        try:
            snapshot = json.loads(snapshot_json)
        except ValueError as error:
            raise UserError(_("El snapshot de fabricación no es un JSON válido.")) from error
        if not isinstance(snapshot, dict) or snapshot.get("schemaVersion") != "1.0.0":
            raise UserError(_("Versión del snapshot de fabricación no soportada."))
        if not isinstance(snapshot.get("components"), list) or not isinstance(
            snapshot.get("pieces"), list
        ):
            raise UserError(_("El snapshot de fabricación está incompleto."))
        return snapshot_json, snapshot_hash.lower(), snapshot

    def _placeholder_reference_image(self, snapshot):
        """Genera una imagen PNG de respaldo cuando el cliente no pudo capturar la escena 3D."""
        try:
            from PIL import Image, ImageDraw
        except Exception:  # pragma: no cover - Pillow está disponible en la imagen Odoo
            _logger.warning("Pillow no disponible: no se genera imagen de referencia de respaldo")
            return {
                "reference_image": False,
                "reference_image_mime": False,
                "reference_image_source": "placeholder",
                "reference_image_hash": False,
                "reference_image_filename": False,
            }
        width, height = 880, 660
        image = Image.new("RGB", (width, height), (242, 240, 236))
        draw = ImageDraw.Draw(image)
        dims = snapshot.get("dimensions") or {}
        width_cm = float(dims.get("widthCm") or 120)
        height_left = float(dims.get("heightLeftCm") or 180)
        height_right = float(dims.get("heightRightCm") or height_left)
        max_height = max(height_left, height_right, 1.0)
        scale = min(540.0 / max(width_cm, 1.0), 380.0 / max_height)
        x0 = (width - width_cm * scale) / 2
        x1 = x0 + width_cm * scale
        base_y = 560.0
        y_left = base_y - height_left * scale
        y_right = base_y - height_right * scale
        if snapshot.get("archetype") == "sloped_cabinet":
            draw.polygon(
                [(x0, base_y), (x1, base_y), (x1, y_right), (x0, y_left)],
                fill=(214, 176, 132),
                outline=(98, 78, 58),
            )
        else:
            draw.rectangle(
                [x0, min(y_left, y_right), x1, base_y],
                fill=(214, 176, 132),
                outline=(98, 78, 58),
            )
        interior = snapshot.get("interior") or {}
        shelves = int(interior.get("shelvesCount") or 0)
        for index in range(1, min(shelves, 8) + 1):
            y = base_y - (base_y - max(y_left, y_right)) * index / (min(shelves, 8) + 1)
            draw.line([(x0 + 8, y), (x1 - 8, y)], fill=(120, 98, 76), width=3)
        drawers = int(interior.get("drawersCount") or 0)
        for index in range(min(drawers, 8)):
            top = base_y - 28 * (index + 1)
            draw.rectangle([x0 + 12, top - 24, x1 - 12, top - 4], outline=(120, 98, 76), width=2)
        draw.text((36, 28), "Mueble configurado - referencia de fabricacion", fill=(44, 42, 39))
        draw.text((36, 52), "Sin captura 3D disponible (respaldo Odoo)", fill=(109, 104, 98))
        buffer = BytesIO()
        image.save(buffer, format="PNG")
        raw = buffer.getvalue()
        digest = hashlib.sha256(raw).hexdigest()
        return {
            "reference_image": base64.b64encode(raw),
            "reference_image_mime": "image/png",
            "reference_image_source": "placeholder",
            "reference_image_hash": digest,
            "reference_image_filename": "referencia-%s.png" % digest[:12],
        }

    def _parse_reference_image(self, payload, snapshot):
        reference = payload.get("referenceImage")
        if isinstance(reference, dict):
            data_url = reference.get("dataUrl")
            if not isinstance(data_url, str) or not data_url.strip():
                raise UserError(_("La imagen de referencia del mueble no tiene datos."))
            match = _DATA_IMAGE_RE.match(data_url.strip())
            if not match:
                raise UserError(
                    _("La imagen de referencia debe ser PNG, JPEG o WebP en data URL base64.")
                )
            mime = match.group(1).lower()
            encoded = re.sub(r"\s+", "", match.group(2))
            if len(encoded) > 1_400_000:
                raise UserError(_("La imagen de referencia supera el tamaño máximo permitido."))
            try:
                raw = base64.b64decode(encoded, validate=True)
            except Exception as error:
                raise UserError(_("La imagen de referencia no es base64 válido.")) from error
            if not raw or len(raw) > _MAX_REFERENCE_IMAGE_BYTES:
                raise UserError(_("La imagen de referencia está vacía o supera el tamaño permitido."))
            try:
                from PIL import Image

                with Image.open(BytesIO(raw)) as parsed_image:
                    parsed_image.verify()
            except Exception as error:
                raise UserError(_("El contenido de la imagen de referencia no es válido.")) from error
            source = reference.get("source")
            if source not in ("scene", "fallback"):
                source = "fallback"
            digest = hashlib.sha256(raw).hexdigest()
            extension = _IMAGE_EXTENSIONS.get(mime, "img")
            return {
                "reference_image": base64.b64encode(raw),
                "reference_image_mime": mime,
                "reference_image_source": source,
                "reference_image_hash": digest,
                "reference_image_filename": "referencia-%s.%s" % (digest[:12], extension),
            }
        return self._placeholder_reference_image(snapshot)

    def _ensure_configured_variant(self, snapshot_hash):
        env = self.env
        template, attribute = self.ensure_configured_template()
        short = snapshot_hash[:12].upper()
        value_name = "CFG-%s" % short
        Value = env["product.attribute.value"].sudo()
        value = Value.with_context(active_test=False).search(
            [("attribute_id", "=", attribute.id), ("name", "=", value_name)], limit=1
        )
        if not value:
            value = Value.create({"name": value_name, "attribute_id": attribute.id})
        elif not value.active:
            value.write({"active": True})

        line = template.attribute_line_ids.filtered(
            lambda item: item.attribute_id.id == attribute.id
        )[:1]
        if not line:
            line = env["product.template.attribute.line"].sudo().create(
                {
                    "product_tmpl_id": template.id,
                    "attribute_id": attribute.id,
                    "value_ids": [Command.set([value.id])],
                }
            )
        elif value not in line.value_ids:
            line.write({"value_ids": [Command.link(value.id)]})

        template.invalidate_recordset()
        variant = (
            env["product.product"]
            .sudo()
            .with_context(active_test=False)
            .search(
                [
                    ("product_tmpl_id", "=", template.id),
                    (
                        "product_template_attribute_value_ids.product_attribute_value_id",
                        "=",
                        value.id,
                    ),
                ],
                limit=1,
            )
        )
        if not variant:
            ptav = line.product_template_value_ids.filtered(
                lambda item: item.product_attribute_value_id.id == value.id
            )
            variant = template._get_variant_for_combination(ptav)
        if not variant:
            raise UserError(_("No se pudo crear la variante configurada del mueble."))

        variant_vals = {}
        expected_code = "INF-CFG-%s" % short
        if variant.default_code != expected_code:
            variant_vals["default_code"] = expected_code
        if not variant.active:
            variant_vals["active"] = True
        if variant_vals:
            variant.write(variant_vals)
        return variant

    def _resolve_component_product(self, component):
        env = self.env
        kind = component.get("kind")
        code = component.get("code")
        if kind not in ("material", "edgeBand", "hardware") or not code:
            raise UserError(_("Componente de fabricación inválido en el snapshot."))
        if kind == "material":
            record = (
                env["infiniti.material"]
                .sudo()
                .with_context(active_test=False)
                .search([("code", "=", code)], limit=1)
            )
            if not record:
                raise UserError(_("Material del snapshot no encontrado en Odoo: %s", code))
            if not record.product_id:
                self.ensure_material_products(record)
        elif kind == "edgeBand":
            record = (
                env["infiniti.edgeband"]
                .sudo()
                .with_context(active_test=False)
                .search([("code", "=", code)], limit=1)
            )
            if not record:
                raise UserError(_("Canto del snapshot no encontrado en Odoo: %s", code))
            if not record.product_id:
                self.ensure_edgeband_products(record)
        else:
            record = (
                env["infiniti.hardware"]
                .sudo()
                .with_context(active_test=False)
                .search([("code", "=", code)], limit=1)
            )
            if not record:
                raise UserError(_("Herraje del snapshot no encontrado en Odoo: %s", code))
            if not record.product_id:
                self.ensure_hardware_products(record)
        product = record.product_id
        if not product:
            raise UserError(_("El componente %s no tiene producto de inventario.", code))
        if not product.is_storable:
            product.write({"is_storable": True, "type": "consu"})
        return product

    def _build_bom_operations(self, snapshot):
        env = self.env
        settings = env["infiniti.settings"].sudo().get_settings()
        operations = []
        sequence = 10
        material_type_codes = snapshot.get("materialTypeIds") or []
        if not isinstance(material_type_codes, list):
            raise UserError(_("Los tipos de material del snapshot no son válidos."))
        for type_code in sorted({str(item) for item in material_type_codes if item}):
            material_type = (
                env["infiniti.material.type"]
                .sudo()
                .with_context(active_test=False)
                .search([("code", "=", type_code)], limit=1)
            )
            if not material_type:
                raise UserError(
                    _("Tipo de material del snapshot no encontrado en Odoo: %s", type_code)
                )
            if not material_type.workcenter_id:
                raise UserError(
                    _(
                        "Configure un centro de trabajo para el tipo de material '%s' antes de fabricar.",
                        material_type.name,
                    )
                )
            operation_name = (
                material_type.operation_name or "Corte y preparación"
            ).strip()
            operations.append(
                {
                    "name": "%s - %s" % (operation_name, material_type.name),
                    "workcenter_id": material_type.workcenter_id.id,
                    "sequence": sequence,
                    "time_cycle_manual": material_type.operation_duration_minutes or 30.0,
                }
            )
            sequence += 10
        if settings.assembly_workcenter_id:
            operations.append(
                {
                    "name": "Ensamblaje",
                    "workcenter_id": settings.assembly_workcenter_id.id,
                    "sequence": 900,
                    "time_cycle_manual": settings.assembly_duration_minutes or 45.0,
                }
            )
        if snapshot.get("needsFinishing") and settings.finishing_workcenter_id:
            operations.append(
                {
                    "name": "Acabados y canteado",
                    "workcenter_id": settings.finishing_workcenter_id.id,
                    "sequence": 910,
                    "time_cycle_manual": settings.finishing_duration_minutes or 30.0,
                }
            )
        return operations

    def _ensure_bom(self, variant, snapshot, snapshot_hash):
        env = self.env
        Bom = env["mrp.bom"].sudo()
        bom = Bom.search(
            [
                ("infiniti_snapshot_hash", "=", snapshot_hash),
                ("product_id", "=", variant.id),
            ],
            limit=1,
        )
        if bom:
            return bom
        lines = []
        for component in snapshot.get("components") or []:
            quantity = float(component.get("quantity") or 0.0)
            if quantity <= 0:
                continue
            product = self._resolve_component_product(component)
            lines.append(
                Command.create(
                    {
                        "product_id": product.id,
                        "product_qty": quantity,
                    }
                )
            )
        if not lines:
            raise UserError(_("El despiece no contiene componentes consumibles para la BOM."))
        bom = Bom.create(
            {
                "product_tmpl_id": variant.product_tmpl_id.id,
                "product_id": variant.id,
                "product_qty": 1.0,
                "type": "normal",
                "code": "BOM-%s" % snapshot_hash[:12].upper(),
                "infiniti_snapshot_hash": snapshot_hash,
                "bom_line_ids": lines,
            }
        )
        for operation_vals in self._build_bom_operations(snapshot):
            operation_vals["bom_id"] = bom.id
            env["mrp.routing.workcenter"].sudo().create(operation_vals)
        return bom

    def _ensure_document(
        self,
        config_rec,
        variant,
        bom,
        snapshot_json,
        snapshot_hash,
        snapshot,
        reference_image_vals=None,
    ):
        env = self.env
        if config_rec.despiece_document_id:
            return config_rec.despiece_document_id
        Document = env["infiniti.despiece.document"].sudo()
        previous = Document.search(
            [("config_uuid", "=", config_rec.config_uuid)], order="version desc", limit=1
        )
        version = previous.version + 1 if previous else 1
        display_name = (
            snapshot.get("displayName")
            or config_rec.description
            or config_rec.config_uuid
        )
        doc_vals = {
            "name": "Despiece %s v%s" % (display_name, version),
            "configuration_id": config_rec.id,
            "config_uuid": config_rec.config_uuid,
            "version": version,
            "variant_key": snapshot_hash,
            "product_id": variant.id,
            "bom_id": bom.id,
            "snapshot_json": snapshot_json,
            "snapshot_hash": snapshot_hash,
            "company_id": env.company.id,
        }
        if reference_image_vals:
            doc_vals.update(reference_image_vals)
        document = Document.create(doc_vals)
        return document

    def prepare_configuration(self, config_rec, payload):
        """Valida el snapshot, crea/reutiliza variante y BOM, y genera el documento histórico."""
        env = self.env
        if config_rec.despiece_document_id:
            if config_rec.configured_product_id:
                return config_rec.configured_product_id
        snapshot_json, snapshot_hash, snapshot = self._parse_snapshot(payload)
        reference_image_vals = self._parse_reference_image(payload, snapshot)
        variant = self._ensure_configured_variant(snapshot_hash)
        bom = self._ensure_bom(variant, snapshot, snapshot_hash)
        document = self._ensure_document(
            config_rec,
            variant,
            bom,
            snapshot_json,
            snapshot_hash,
            snapshot,
            reference_image_vals,
        )
        config_rec.write(
            {
                "description": snapshot.get("displayName") or config_rec.description,
                "manufacturing_snapshot_json": snapshot_json,
                "manufacturing_snapshot_hash": snapshot_hash,
                "configured_product_id": variant.id,
                "configured_bom_id": bom.id,
                "despiece_document_id": document.id,
            }
        )
        return variant

    # ---------------------------------------------------------------------
    # Adjunto del despiece a la orden de fabricación y retazos
    # ---------------------------------------------------------------------

    def _find_configuration_for_production(self, production):
        env = self.env
        if production.sale_line_id and production.sale_line_id.infiniti_configuration_id:
            return production.sale_line_id.infiniti_configuration_id
        if production.infiniti_configuration_id:
            return production.infiniti_configuration_id
        if production.product_id:
            config = (
                env["infiniti.configuration"]
                .sudo()
                .search(
                    [("configured_product_id", "=", production.product_id.id)],
                    order="id desc",
                    limit=1,
                )
            )
            if config:
                return config
        return env["infiniti.configuration"].sudo().browse()

    def attach_despiece_to_production(self, productions):
        env = self.env
        for production in productions:
            if production.infiniti_despiece_document_id:
                continue
            config = self._find_configuration_for_production(production)
            if not config:
                continue
            document = config.despiece_document_id
            if not document:
                continue
            document._ensure_pdf()
            if not document.pdf_document:
                continue
            attachment = (
                env["ir.attachment"]
                .sudo()
                .create(
                    {
                        "name": "Despiece - %s.pdf" % (production.name or production.id),
                        "type": "binary",
                        "datas": document.pdf_document,
                        "mimetype": "application/pdf",
                        "res_model": "mrp.production",
                        "res_id": production.id,
                        "infiniti_despiece_locked": True,
                    }
                )
            )
            reference_attachment = env["ir.attachment"].sudo().browse()
            if document.reference_image:
                extension = _IMAGE_EXTENSIONS.get(document.reference_image_mime, "png")
                reference_attachment = (
                    env["ir.attachment"]
                    .sudo()
                    .create(
                        {
                            "name": "Referencia - %s.%s"
                            % (production.name or production.id, extension),
                            "type": "binary",
                            "datas": document.reference_image,
                            "mimetype": document.reference_image_mime or "image/png",
                            "res_model": "mrp.production",
                            "res_id": production.id,
                            "infiniti_despiece_locked": True,
                        }
                    )
                )
            mo_vals = {
                "infiniti_configuration_id": config.id,
                "infiniti_despiece_document_id": document.id,
                "infiniti_despiece_attachment_id": attachment.id,
                "infiniti_despiece_hash": document.snapshot_hash,
                "infiniti_despiece_version": document.version,
            }
            if reference_attachment:
                mo_vals["infiniti_reference_image_attachment_id"] = reference_attachment.id
            production.write(mo_vals)
        return True

    def create_offcuts_for_production(self, production):
        env = self.env
        Offcut = env["infiniti.offcut"].sudo()
        if Offcut.search_count([("production_id", "=", production.id)]):
            return 0
        document = production.infiniti_despiece_document_id
        if not document:
            return 0
        try:
            snapshot = json.loads(document.snapshot_json or "{}")
        except ValueError:
            return 0
        sheets = (snapshot.get("cutPlan") or {}).get("sheets") or []
        Material = env["infiniti.material"].sudo().with_context(active_test=False)
        created = 0
        for sheet in sheets:
            material = Material.search([("code", "=", sheet.get("materialId"))], limit=1)
            if not material:
                continue
            for remnant in sheet.get("leftoverRemnants") or []:
                width = int(remnant.get("widthMm") or 0)
                height = int(remnant.get("heightMm") or 0)
                if width <= 0 or height <= 0:
                    continue
                Offcut.create(
                    {
                        "material_id": material.id,
                        "thickness_mm": float(sheet.get("thicknessMm") or material.thickness_mm or 0.0),
                        "width_mm": width,
                        "height_mm": height,
                        "available": True,
                        "location": "Producción",
                        "config_uuid": production.infiniti_configuration_id.config_uuid
                        or production.name,
                        "production_id": production.id,
                        "note": "Retazo generado al cerrar %s" % (production.name or production.id),
                    }
                )
                created += 1
        return created
