import base64
import hashlib
import hmac
import json
import logging
import math
import re
from io import BytesIO

from odoo import http
from odoo.exceptions import UserError, ValidationError
from odoo.http import Response, request

_logger = logging.getLogger(__name__)

_DEFAULT_MATERIAL_TYPE_LABELS = {
    "melamine": "Melamina",
    "textured_melamine": "Melamina texturizada",
    "plywood": "Contrachapado",
    "mdf_lacquered": "MDF lacado",
    "solid_wood": "Madera maciza",
}

_DEFAULT_THEME_COLORS = {
    "primary": "#714B67",
    "secondary": "#F0CDA8",
    "light": "#F6F5F4",
    "surface": "#FFFFFF",
    "dark": "#1B1319",
    "bodyColor": "#212529",
    "bodyBg": "#FFFFFF",
    "menu": "#FFFFFF",
    "footer": "#F6F5F4",
    "danger": "#DC3545",
    "warning": "#FFC107",
    "success": "#28A745",
    "info": "#17A2B8",
}
_DEFAULT_THEME_FONTS = {
    "sans": '"Inter", "Odoo Unicode Support Noto", sans-serif',
    "headings": '"Inter Tight", "Odoo Unicode Support Noto", sans-serif',
    "monospace": 'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
}
_NAMED_COLORS = {"white": "#FFFFFF", "black": "#000000"}
_FONT_STACK_RE = re.compile(r"^[A-Za-z0-9\s,\"_.'\-]{1,260}$")
_ARCHETYPE_IMAGE_DATA_RE = re.compile(r"^data:(image/(?:png|jpeg|webp));base64,(.+)$", re.S)
_MAX_ARCHETYPE_IMAGE_BYTES = 1_000_000


def _parse_archetype_reference_image(reference):
    if not isinstance(reference, dict):
        raise ValidationError("La referencia visual del arquetipo no tiene un formato válido.")
    data_url = reference.get("dataUrl")
    if not isinstance(data_url, str) or not data_url.strip():
        raise ValidationError("La referencia visual del arquetipo está vacía.")
    match = _ARCHETYPE_IMAGE_DATA_RE.match(data_url.strip())
    if not match:
        raise ValidationError(
            "La referencia visual del arquetipo debe ser PNG, JPEG o WebP en data URL base64."
        )
    encoded = re.sub(r"\s+", "", match.group(2))
    if len(encoded) > 1_400_000:
        raise ValidationError("La referencia visual del arquetipo supera el tamaño máximo permitido.")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except Exception as error:
        raise ValidationError("La referencia visual del arquetipo no es base64 válido.") from error
    if not raw or len(raw) > _MAX_ARCHETYPE_IMAGE_BYTES:
        raise ValidationError("La referencia visual del arquetipo está vacía o supera el tamaño permitido.")
    try:
        from PIL import Image

        with Image.open(BytesIO(raw)) as image:
            image.verify()
    except Exception as error:
        raise ValidationError("El contenido de la referencia visual del arquetipo no es válido.") from error
    return base64.b64encode(raw)


def _number_value(container, key, label, minimum=None):
    value = container.get(key) if isinstance(container, dict) else None
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValidationError("El campo %s del arquetipo no es un número válido." % label)
    numeric = float(value)
    if minimum is not None and numeric < minimum:
        raise ValidationError("El campo %s del arquetipo no puede ser menor que %s." % (label, minimum))
    return numeric


def _int_value(container, key, label, minimum=0):
    value = _number_value(container, key, label, minimum)
    rounded = int(value)
    if abs(value - rounded) > 1e-9:
        raise ValidationError("El campo %s del arquetipo debe ser un número entero." % label)
    return rounded


def _css_var(css_text, name):
    match = re.search(
        r"(?<![\w-])" + re.escape(name) + r"\s*:\s*([^;{}]+)", css_text
    )
    return match.group(1).strip() if match else None


def _css_var_all(css_text, name):
    pattern = r"(?<![\w-])" + re.escape(name) + r"\s*:\s*([^;{}]+)"
    return [m.group(1).strip() for m in re.finditer(pattern, css_text)]


def _resolve_css_value(value, css_text, depth=0):
    if not value or depth > 4:
        return value
    match = re.fullmatch(r"var\(\s*(--[\w-]+)\s*\)", value.strip())
    if not match:
        return value.strip()
    resolved = _css_var(css_text, match.group(1))
    return _resolve_css_value(resolved, css_text, depth + 1)


def _theme_color(value, fallback):
    if not value:
        return fallback
    raw = value.strip()
    lowered = raw.lower()
    if lowered in _NAMED_COLORS:
        return _NAMED_COLORS[lowered]
    if re.fullmatch(r"#[0-9a-fA-F]{3}", raw):
        return "#" + "".join(ch * 2 for ch in raw[1:]).upper()
    if re.fullmatch(r"#[0-9a-fA-F]{6}", raw):
        return raw.upper()
    return fallback


def _theme_font(value, fallback):
    candidate = (value or "").strip()
    if candidate and _FONT_STACK_RE.fullmatch(candidate):
        return candidate
    return fallback


def _json(payload, status=200):
    return Response(
        json.dumps(payload, ensure_ascii=False),
        status=status,
        mimetype="application/json",
    )


def _check_token():
    expected = (
        request.env["ir.config_parameter"].sudo().get_param("infiniti_configurator.api_token")
        or ""
    )
    provided = request.httprequest.headers.get("X-Configurator-Token", "")
    if not expected or not hmac.compare_digest(
        expected.encode("utf-8"), provided.encode("utf-8")
    ):
        return _json({"error": "No autorizado"}, 401)
    return None


def _image_data_url(raw):
    """Convierte un campo Binary/Image de Odoo en data URL para el catálogo del cliente."""
    if not raw:
        return None
    try:
        encoded = raw.encode("ascii") if isinstance(raw, str) else raw
        decoded = base64.b64decode(encoded, validate=True)
        mime = "image/png"
        try:
            from PIL import Image

            with Image.open(BytesIO(decoded)) as image:
                fmt = (image.format or "").upper()
            mime = {
                "PNG": "image/png",
                "JPEG": "image/jpeg",
                "JPG": "image/jpeg",
                "WEBP": "image/webp",
            }.get(fmt, "image/png")
        except Exception:
            pass
        return "data:%s;base64,%s" % (mime, encoded.decode("ascii"))
    except Exception:
        _logger.warning("No se pudo convertir la imagen de referencia del arquetipo")
        return None


def _load_json_text(raw, default):
    if not raw:
        return default
    try:
        return json.loads(raw)
    except (TypeError, ValueError):
        return default


def _serialize_furniture_field(field):
    row = {"key": field.field_key, "label": field.label, "kind": field.kind}
    if field.hint:
        row["hint"] = field.hint
    if field.unit:
        row["unit"] = field.unit
    if field.required:
        row["required"] = True
    for attr, target in (
        ("visible_condition_json", "visibleWhen"),
        ("enabled_condition_json", "enabledWhen"),
        ("required_condition_json", "requiredWhen"),
    ):
        raw = getattr(field, attr)
        if raw:
            parsed = _load_json_text(raw, None)
            if parsed is not None:
                row[target] = parsed
    options_data = _load_json_text(field.options_json, None)
    if isinstance(options_data, list):
        row["options"] = options_data
    elif isinstance(options_data, dict):
        if "options" in options_data:
            row["options"] = options_data.get("options")
        for key in ("optionsSource", "itemLabel", "defaultItem", "itemFields", "multiple"):
            if key in options_data:
                row[key] = options_data[key]
    if field.item_fields_json:
        parsed_items = _load_json_text(field.item_fields_json, None)
        if parsed_items is not None:
            row["itemFields"] = parsed_items
    validators = _load_json_text(field.validators_json, None)
    if isinstance(validators, dict):
        for key, value in validators.items():
            if value is not None:
                row[key] = value
    return row


def _serialize_furniture_step(step):
    row = {
        "id": step.code,
        "code": step.code,
        "title": step.title,
        "hint": step.hint or "",
        "sequence": step.sequence,
        "optional": bool(step.optional),
        "visible": bool(step.visible),
        "presentation": step.presentation or "fields",
        "fields": [_serialize_furniture_field(field) for field in step.field_ids.sorted("sequence")],
    }
    if step.fixed_mode:
        row["fixedMode"] = step.fixed_mode
    if step.note:
        row["note"] = step.note
    if step.visible_condition_json:
        condition = _load_json_text(step.visible_condition_json, None)
        if condition is not None:
            row["visibleWhen"] = condition
    return row


class InfinitiConfiguratorController(http.Controller):
    @http.route(
        "/infiniti/api/v1/health",
        type="http",
        auth="public",
        methods=["GET"],
        csrf=False,
    )
    def health(self, **kwargs):
        denied = _check_token()
        if denied:
            return denied
        return _json({"ok": True})

    @http.route(
        "/infiniti/api/v1/catalog",
        type="http",
        auth="public",
        methods=["GET"],
        csrf=False,
    )
    def catalog(self, **kwargs):
        denied = _check_token()
        if denied:
            return denied
        try:
            payload = self._serialize_catalog()
        except Exception:
            _logger.exception("No se pudo serializar el catálogo del configurador")
            return _json({"error": "No se pudo generar el catálogo"}, 500)
        if payload is None:
            return _json({"error": "Falta configurar el producto configurable en Odoo"}, 503)
        return _json(payload)

    @http.route(
        "/infiniti/api/v1/archetype",
        type="http",
        auth="public",
        methods=["POST"],
        csrf=False,
    )
    def save_archetype(self, **kwargs):
        denied = _check_token()
        if denied:
            return denied
        if not request.env.user.has_group("base.group_system"):
            return _json(
                {"error": "Solo un administrador de Odoo puede guardar arquetipos."}, 403
            )
        try:
            payload = json.loads(request.httprequest.get_data(as_text=True) or "{}")
        except ValueError:
            return _json({"error": "JSON inválido"}, 400)
        if not isinstance(payload, dict):
            return _json({"error": "Payload de arquetipo inválido"}, 400)
        code = payload.get("code")
        config = payload.get("state")
        if not isinstance(code, str) or not code.strip() or not isinstance(config, dict):
            return _json({"error": "Faltan el código o la configuración del arquetipo"}, 400)
        try:
            return self._save_archetype(
                code.strip(),
                config,
                payload.get("referenceImage"),
                payload.get("referencePriceCents"),
            )
        except (UserError, ValidationError) as error:
            request.env.cr.rollback()
            return _json({"error": str(error)}, 400)
        except Exception:
            _logger.exception("No se pudo guardar la configuración visual del arquetipo")
            request.env.cr.rollback()
            return _json({"error": "No se pudo guardar el arquetipo"}, 500)

    def _save_archetype(self, code, config, reference, reference_price_cents=None):
        env = request.env
        if config.get("archetype") not in (code, None):
            raise ValidationError("El código del arquetipo no coincide con la configuración enviada.")
        Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
        archetype = Archetype.search([("code", "=", code)], limit=1)
        if not archetype:
            raise ValidationError("Arquetipo no encontrado en Odoo: %s" % code)
        expected_type = (
            archetype.furniture_type_id.code
            if archetype.furniture_type_id
            else ("bench" if archetype.geometry == "flat_bench" else "under_stairs_cabinet")
        )
        config_type = config.get("type")
        if config_type and config_type != expected_type:
            raise ValidationError(
                "El tipo de mueble de la configuración no corresponde al arquetipo."
            )
        params = config.get("params") or {}
        if not isinstance(params, dict):
            params = {}
        dimensions = config.get("dimensions") or {}
        top_compartment = params.get("topCompartment") or config.get("topCompartment") or {}
        interior = params.get("interior") or config.get("interior") or {}
        materials = config.get("materials") or {}
        back_panel = params.get("backPanel") or config.get("backPanel") or {}
        if not all(
            isinstance(item, dict)
            for item in (dimensions, top_compartment, interior, materials, back_panel)
        ):
            raise ValidationError("La configuración del arquetipo está incompleta.")
        doors = params.get("doors") or config.get("doors") or {}
        if not isinstance(doors, dict):
            raise ValidationError("La configuración de puertas del arquetipo no es válida.")
        door_mode = doors.get("mode") or "none"
        if door_mode not in ("none", "horizontal", "vertical"):
            raise ValidationError("El modo de puertas del arquetipo no es válido.")
        door_opening = doors.get("opening") or "left"
        if door_opening not in ("left", "right", "up", "down"):
            raise ValidationError("El sentido de apertura de puertas del arquetipo no es válido.")

        Material = env["infiniti.material"].sudo().with_context(active_test=False)
        Hardware = env["infiniti.hardware"].sudo().with_context(active_test=False)

        def resolve(records, key, label, container=materials):
            code_value = container.get(key)
            if not isinstance(code_value, str) or not code_value.strip():
                raise ValidationError("Falta el %s del arquetipo." % label)
            record = records.search([("code", "=", code_value.strip())], limit=1)
            if not record:
                raise ValidationError("No se encontró el %s del arquetipo: %s" % (label, code_value))
            return record.id

        vals = {
            "default_width_cm": _number_value(dimensions, "widthCm", "ancho recomendado", 0.001),
            "default_depth_cm": _number_value(dimensions, "depthCm", "fondo recomendado", 0.001),
            "default_height_left_cm": _number_value(
                dimensions, "heightLeftCm", "alto izquierdo recomendado", 0.001
            ),
            "default_height_right_cm": _number_value(
                dimensions, "heightRightCm", "alto derecho recomendado", 0.001
            ),
            "default_top_compartment_enabled": bool(top_compartment.get("enabled")),
            "default_top_compartment_height_cm": _number_value(
                top_compartment, "heightCm", "alto de maletero recomendado", 0.001
            ),
            "default_shelves_count": _int_value(interior, "shelvesCount", "repisas recomendadas"),
            "default_vertical_divisions_per_shelf": _int_value(
                interior, "verticalDivisionsPerShelf", "divisiones verticales recomendadas"
            ),
            "default_drawers_count": _int_value(interior, "drawersCount", "cajones recomendados"),
            "default_drawer_gap_mm": _number_value(
                interior, "drawerGapMm", "holgura de cajones recomendada", 0
            ),
            "back_panel_required": bool(back_panel.get("enabled")),
            "default_back_panel_thickness_mode": (
                "same" if back_panel.get("thicknessMode") == "same" else "custom"
            ),
            "default_back_panel_thickness_mm": _number_value(
                back_panel, "thicknessMm", "espesor de respaldo recomendado", 0.5
            ),
            "default_door_mode": door_mode,
            "default_door_opening": door_opening,
            "default_primary_material_id": resolve(Material, "primaryId", "material principal"),
            "default_secondary_material_id": resolve(Material, "secondaryId", "material secundario"),
            "default_hardware_id": resolve(Hardware, "hardwareId", "herraje"),
        }
        if back_panel.get("materialId"):
            vals["default_back_panel_material_id"] = resolve(
                Material, "materialId", "material de respaldo", back_panel
            )
        if reference_price_cents is not None:
            if (
                isinstance(reference_price_cents, bool)
                or not isinstance(reference_price_cents, int)
                or reference_price_cents < 0
            ):
                raise ValidationError("El precio de referencia del arquetipo no es válido.")
            vals["website_price"] = reference_price_cents / 100.0
        reference_saved = False
        if reference is not None:
            vals["reference_image"] = _parse_archetype_reference_image(reference)
            reference_saved = True
        archetype.write(vals)
        return _json(
            {
                "ok": True,
                "code": archetype.code,
                "referenceImageSaved": reference_saved,
                "archetype": {
                    "id": archetype.id,
                    "code": archetype.code,
                    "name": archetype.name,
                },
            }
        )

    @http.route(
        "/infiniti/api/v1/theme",
        type="http",
        auth="public",
        methods=["GET"],
        csrf=False,
    )
    def theme(self, **kwargs):
        denied = _check_token()
        if denied:
            return denied
        try:
            payload = self._serialize_theme()
        except Exception:
            _logger.exception("No se pudo obtener el tema del Website de Odoo")
            return _json({"error": "No se pudo obtener el tema de Odoo"}, 500)
        return _json(payload)

    def _serialize_theme(self):
        env = request.env
        settings = env["infiniti.settings"].sudo().get_settings()
        website = settings.website_id.sudo() or env["website"].sudo().search(
            [], order="id", limit=1
        )
        if not website:
            raise ValueError("No hay ninguna web configurada en Odoo")

        bundle = env["ir.qweb"].sudo()._get_asset_bundle(
            "web.assets_frontend",
            css=True,
            js=False,
            assets_params={
                "website_id": website.id,
                "unique": "1",
                "lang": env.lang or "en_US",
            },
        )
        asset = bundle.css()
        raw = b"".join(part.raw or b"" for part in asset)
        css_text = raw.decode("utf-8", "ignore")

        defaults = _DEFAULT_THEME_COLORS
        colors = {
            "primary": _theme_color(_css_var(css_text, "--o-color-1"), defaults["primary"]),
            "secondary": _theme_color(_css_var(css_text, "--o-color-2"), defaults["secondary"]),
            "light": _theme_color(_css_var(css_text, "--o-color-3"), defaults["light"]),
            "surface": _theme_color(_css_var(css_text, "--o-color-4"), defaults["surface"]),
            "dark": _theme_color(_css_var(css_text, "--o-color-5"), defaults["dark"]),
            "bodyColor": _theme_color(_css_var(css_text, "--body-color"), defaults["bodyColor"]),
            "bodyBg": _theme_color(_css_var(css_text, "--body-bg"), defaults["bodyBg"]),
            "menu": _theme_color(_css_var(css_text, "--menu"), defaults["menu"]),
            "footer": _theme_color(_css_var(css_text, "--footer"), defaults["footer"]),
            "danger": _theme_color(_css_var(css_text, "--danger"), defaults["danger"]),
            "warning": _theme_color(_css_var(css_text, "--warning"), defaults["warning"]),
            "success": _theme_color(_css_var(css_text, "--success"), defaults["success"]),
            "info": _theme_color(_css_var(css_text, "--info"), defaults["info"]),
        }

        fonts_default = _DEFAULT_THEME_FONTS
        sans = _theme_font(
            _resolve_css_value(_css_var(css_text, "--font-sans-serif"), css_text),
            fonts_default["sans"],
        )
        headings_raw = None
        for candidate in _css_var_all(css_text, "--headings-font"):
            resolved = _resolve_css_value(candidate, css_text)
            if resolved:
                headings_raw = resolved
        if not headings_raw:
            headings_raw = _resolve_css_value(
                _css_var(css_text, "--default-headings-font"), css_text
            )
        if headings_raw and "," not in headings_raw:
            headings_raw = "%s, %s" % (headings_raw, sans)
        headings = _theme_font(headings_raw, fonts_default["headings"])
        monospace = _theme_font(
            _resolve_css_value(_css_var(css_text, "--font-monospace"), css_text),
            fonts_default["monospace"],
        )

        canonical = json.dumps(
            {"colors": colors, "fonts": {"sans": sans, "headings": headings, "monospace": monospace}},
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=True,
        )
        version = "odoo-theme-" + hashlib.sha1(canonical.encode("utf-8")).hexdigest()[:12]
        return {
            "version": version,
            "colors": colors,
            "fonts": {"sans": sans, "headings": headings, "monospace": monospace},
        }

    def _serialize_catalog(self):
        env = request.env
        settings = env["infiniti.settings"].sudo().get_settings()
        product = settings.config_product_id
        if not product:
            return None

        materials = env["infiniti.material"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        material_types = env["infiniti.material.type"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        material_colors = env["infiniti.material.color"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        archetypes = env["infiniti.archetype"].sudo().search(
            [("active", "=", True), ("customer_visible", "=", True)], order="sequence, id"
        )
        archetypes = archetypes.filtered(
            lambda item: (
                not item.furniture_type_id
                or (
                    item.furniture_type_id.active
                    and item.furniture_type_id.customer_visible
                )
            )
        )
        hardware = env["infiniti.hardware"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        offcuts = env["infiniti.offcut"].sudo().search(
            [("available", "=", True)], order="id"
        )
        edgebands = env["infiniti.edgeband"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        board_sizes = env["infiniti.board.size"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        drawer_types = env["infiniti.drawer.type"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        door_rules = env["infiniti.door.hardware.rule"].sudo().search(
            [("active", "=", True)], order="style, sequence, id"
        )
        fabrication_operations = env["infiniti.fabrication.operation"].sudo().search(
            [("active", "=", True)], order="sequence, id"
        )
        furniture_types = env["infiniti.furniture.type"].sudo().search(
            [("active", "=", True), ("customer_visible", "=", True)], order="sequence, id"
        )
        furniture_steps = env["infiniti.furniture.type.step"].sudo().search(
            [("type_id", "in", furniture_types.ids)], order="type_id, sequence, id"
        )
        furniture_fields = env["infiniti.furniture.type.field"].sudo().search(
            [("step_id", "in", furniture_steps.ids)], order="step_id, sequence, id"
        )

        stamps = [
            r.write_date
            for r in list(materials)
            + list(material_types)
            + list(material_colors)
            + list(archetypes)
            + list(hardware)
            + list(edgebands)
            + list(board_sizes)
            + list(drawer_types)
            + list(door_rules)
            + list(fabrication_operations)
            + list(furniture_types)
            + list(furniture_steps)
            + list(furniture_fields)
            + [settings]
            + list(offcuts)
            if r.write_date
        ]
        version = "odoo-" + max(stamps).strftime("%Y%m%d%H%M%S%f") if stamps else "odoo-0"
        currency = settings.currency_id.name or env.company.currency_id.name

        type_labels = dict(_DEFAULT_MATERIAL_TYPE_LABELS)
        type_labels.update({t.code: t.name for t in material_types})
        board_sizes_by_material = {}
        for board in board_sizes:
            if not board.material_id:
                continue
            size_row = {
                "id": board.code,
                "code": board.code,
                "label": board.name,
                "widthMm": board.width_mm,
                "heightMm": board.height_mm,
            }
            if board.lot:
                size_row["lot"] = board.lot
            if board.cost_per_board and board.cost_per_board > 0:
                size_row["costPerBoardCents"] = int(round(board.cost_per_board * 100))
            board_sizes_by_material.setdefault(board.material_id.id, []).append(size_row)
        material_rows = []
        for m in materials:
            material_type_code = (
                m.material_type_id.code if m.material_type_id else m.material_type
            )
            material_type_label = (
                m.material_type_id.name
                if m.material_type_id
                else type_labels.get(m.material_type, m.material_type)
            )
            color_hex = m.color_id.color_hex if m.color_id else m.color_hex
            row = {
                "id": m.code,
                "code": m.code,
                "label": m.name,
                "type": material_type_code,
                "typeLabel": material_type_label,
                "thicknessMm": m.thickness_mm,
                "pricePerM2Cents": int(round(m.price_per_m2 * 100)),
                "densityKgM3": m.density_kg_m3,
                "colorHex": color_hex,
                "roughness": m.roughness,
                "metalness": m.metalness,
                "hasTexture": bool(m.texture_url),
                "boardWidthMm": m.board_width_mm or settings.default_board_width_mm,
                "boardHeightMm": m.board_height_mm or settings.default_board_height_mm,
                "boardSizes": board_sizes_by_material.get(m.id, []),
            }
            if m.color_id:
                row["colorId"] = m.color_id.code
                row["colorLabel"] = m.color_id.name
            if m.texture_url:
                row["textureUrl"] = m.texture_url
            if m.default_edge_band_id:
                row["defaultEdgeBandId"] = m.default_edge_band_id.code
            material_rows.append(row)

        material_type_rows = []
        for t in material_types:
            type_row = {
                "id": t.code,
                "code": t.code,
                "label": t.name,
            }
            duration = getattr(t, "operation_duration_minutes", 0.0) or 30.0
            workcenter = getattr(t, "workcenter_id", False)
            hourly_rate = getattr(workcenter, "costs_hour", 0.0) if workcenter else 0.0
            type_row["operationDurationMinutes"] = duration
            type_row["costPerHourCents"] = int(round((hourly_rate or 0.0) * 100))
            material_type_rows.append(type_row)

        material_color_rows = [
            {
                "id": c.code,
                "code": c.code,
                "label": c.name,
                "colorHex": c.color_hex,
            }
            for c in material_colors
        ]

        archetype_rows = []
        for archetype in archetypes:
            row = {
                "id": archetype.code,
                "code": archetype.code,
                "label": archetype.name,
                "description": archetype.description or "",
                "icon": archetype.icon or "▭",
                "geometry": archetype.geometry,
                "typeCode": (
                    archetype.furniture_type_id.code
                    if archetype.furniture_type_id
                    else ("bench" if archetype.geometry == "flat_bench" else "under_stairs_cabinet")
                ),
                "defaults": {
                    "widthCm": archetype.default_width_cm,
                    "depthCm": archetype.default_depth_cm,
                    "heightLeftCm": archetype.default_height_left_cm,
                    "heightRightCm": archetype.default_height_right_cm,
                    "topCompartmentEnabled": bool(archetype.default_top_compartment_enabled),
                    "topCompartmentHeightCm": archetype.default_top_compartment_height_cm,
                    "shelvesCount": int(archetype.default_shelves_count),
                    "verticalDivisionsPerShelf": int(
                        archetype.default_vertical_divisions_per_shelf
                    ),
                    "drawersCount": int(archetype.default_drawers_count),
                    "drawerGapMm": archetype.default_drawer_gap_mm,
                    "backPanelThicknessMode": archetype.default_back_panel_thickness_mode
                    or "custom",
                    "backPanelThicknessMm": archetype.default_back_panel_thickness_mm or 3.0,
                    "defaultDoorMode": archetype.default_door_mode or "none",
                    "defaultDoorOpening": archetype.default_door_opening or "left",
                },
                "limits": {
                    "minWidthCm": archetype.min_width_cm,
                    "maxWidthCm": archetype.max_width_cm,
                    "minDepthCm": archetype.min_depth_cm,
                    "maxDepthCm": archetype.max_depth_cm,
                    "minHeightCm": archetype.min_height_cm,
                    "maxHeightCm": archetype.max_height_cm,
                    "minTopCompartmentHeightCm": archetype.min_top_compartment_height_cm,
                    "maxTopCompartmentHeightCm": archetype.max_top_compartment_height_cm,
                    "minShelves": int(archetype.min_shelves),
                    "maxShelves": int(archetype.max_shelves),
                    "minVerticalDivisionsPerShelf": int(
                        archetype.min_vertical_divisions_per_shelf
                    ),
                    "maxVerticalDivisionsPerShelf": int(
                        archetype.max_vertical_divisions_per_shelf
                    ),
                    "minDrawers": int(archetype.min_drawers),
                    "maxDrawers": int(archetype.max_drawers),
                    "minDrawerGapMm": archetype.min_drawer_gap_mm,
                    "maxDrawerGapMm": archetype.max_drawer_gap_mm,
                },
                "allowedMaterialTypeIds": archetype.allowed_material_type_ids.mapped("code"),
                "allowedColorIds": archetype.allowed_color_ids.mapped("code"),
                "backPanelRequired": bool(archetype.back_panel_required),
                # Fee por arquetipo desactivado (legado); el fee fijo global vive en pricing.fabricationFeeFixedCents.
                "fabricationFeeFixedCents": 0,
            }
            row["referencePriceCents"] = int(round((archetype.website_price or 0.0) * 100))
            if getattr(archetype, "default_drawer_type_id", False):
                row["defaultDrawerTypeId"] = archetype.default_drawer_type_id.code
            if archetype.default_primary_material_id:
                row["defaultPrimaryMaterialId"] = archetype.default_primary_material_id.code
            if archetype.default_secondary_material_id:
                row["defaultSecondaryMaterialId"] = archetype.default_secondary_material_id.code
            if archetype.default_back_panel_material_id:
                row["defaultBackPanelMaterialId"] = archetype.default_back_panel_material_id.code
            if archetype.default_hardware_id:
                row["defaultHardwareId"] = archetype.default_hardware_id.code
            if archetype.reference_image:
                image_data_url = _image_data_url(archetype.reference_image)
                if image_data_url:
                    row["referenceImageDataUrl"] = image_data_url
            archetype_rows.append(row)

        drawer_type_rows = [
            {
                "id": d.code,
                "code": d.code,
                "label": d.name,
                "slideQty": d.slide_qty,
                "handleQty": d.handle_qty,
                "assemblyDurationMinutes": d.assembly_duration_minutes,
                "maxWidthCm": d.max_width_cm,
                "maxLoadKg": d.max_load_kg,
                "active": bool(d.active),
                **(
                    {"slideHardwareId": d.slide_hardware_id.code}
                    if d.slide_hardware_id
                    else {}
                ),
                **(
                    {"handleHardwareId": d.handle_hardware_id.code}
                    if d.handle_hardware_id
                    else {}
                ),
                **(
                    {"boxMaterialId": d.box_material_id.code}
                    if d.box_material_id
                    else {}
                ),
                **(
                    {"boxThicknessMm": d.box_thickness_mm}
                    if d.box_material_id
                    else {}
                ),
                **(
                    {"boxHeightMm": d.box_height_mm}
                    if d.box_material_id
                    else {}
                ),
            }
            for d in drawer_types
        ]
        door_rule_rows = [
            {
                "id": r.code,
                "code": r.code,
                "label": r.name,
                "style": r.style,
                "minHeightMm": r.min_height_mm,
                "maxHeightMm": r.max_height_mm,
                "minWidthMm": r.min_width_mm,
                "maxWidthMm": r.max_width_mm,
                "hingeQty": r.hinge_qty,
                "handleQty": r.handle_qty,
                "railQty": r.rail_qty,
                "rollerQty": r.roller_qty,
                "liftQty": r.lift_qty,
                "assemblyDurationMinutes": r.assembly_duration_minutes,
                "active": bool(r.active),
                **({"hingeHardwareId": r.hinge_hardware_id.code} if r.hinge_hardware_id else {}),
                **({"handleHardwareId": r.handle_hardware_id.code} if r.handle_hardware_id else {}),
                **({"railHardwareId": r.rail_hardware_id.code} if r.rail_hardware_id else {}),
                **({"rollerHardwareId": r.roller_hardware_id.code} if r.roller_hardware_id else {}),
                **({"liftHardwareId": r.lift_hardware_id.code} if r.lift_hardware_id else {}),
            }
            for r in door_rules
        ]
        fabrication_operation_rows = [
            {
                "id": op.code,
                "code": op.code,
                "label": op.name,
                "appliesTo": op.applies_to,
                "minutes": op.minutes,
                "costPerHourCents": int(round(op.cost_per_hour * 100)),
                "active": bool(op.active),
                **({"materialType": op.material_type} if op.material_type else {}),
            }
            for op in fabrication_operations
        ]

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
        hardware_rows = []
        for h in hardware:
            category = getattr(h, "category", "slide") or "slide"
            inventory_product = getattr(h, "product_id", False)
            inventory_code = (
                inventory_product.default_code
                if inventory_product and inventory_product.default_code
                else "%s-%s" % (
                    "INF-ACC" if category in accessory_categories else "INF-HW",
                    (h.code or "SIN-CODIGO").upper(),
                )
            )
            hardware_rows.append(
                {
                    "id": h.code,
                    "label": h.name,
                    "colorHex": h.color_hex,
                    "unitPriceCents": int(round(h.unit_price * 100)),
                    "weightKg": h.weight_kg,
                    "category": category,
                    "uom": getattr(h, "uom", "unit") or "unit",
                    "inventoryProductCode": inventory_code,
                }
            )

        edgeband_rows = [
            {
                "id": band.code,
                "code": band.code,
                "label": band.name,
                "colorHex": band.color_hex,
                "thicknessMm": band.thickness_mm,
                "pricePerMeterCents": int(round(band.price_per_meter * 100)),
            }
            for band in edgebands
        ]

        furniture_type_rows = []
        for furniture_type in furniture_types:
            capabilities = _load_json_text(furniture_type.capabilities_json, [])
            if not isinstance(capabilities, list):
                capabilities = []
            furniture_type_rows.append(
                {
                    "id": furniture_type.code,
                    "code": furniture_type.code,
                    "label": furniture_type.name,
                    "name": furniture_type.name,
                    "category": furniture_type.category or "Especiales",
                    "description": furniture_type.description or "",
                    "longDescription": furniture_type.long_description or "",
                    "icon": furniture_type.icon or "▦",
                    "sequence": furniture_type.sequence,
                    "blueprint": furniture_type.blueprint,
                    "capabilities": capabilities,
                    "active": bool(furniture_type.active),
                    "contractVersion": furniture_type.contract_version or "1.0.0",
                    "steps": [
                        _serialize_furniture_step(step)
                        for step in furniture_steps
                        if step.type_id.id == furniture_type.id
                    ],
                }
            )

        offcut_rows = [
            {
                "id": "offcut-%s" % o.id,
                "materialId": o.material_id.code,
                "thicknessMm": o.thickness_mm,
                "widthMm": o.width_mm,
                "heightMm": o.height_mm,
                "isRemnant": True,
            }
            for o in offcuts
            if o.material_id
        ]

        pricing_stamp = max(
            [
                r.write_date
                for r in list(drawer_types)
                + list(door_rules)
                + list(fabrication_operations)
                + list(hardware)
                + list(materials)
                + list(material_types)
                + list(archetypes)
                + [settings]
                if r.write_date
            ]
        )
        pricing_version = (
            "pricing-" + pricing_stamp.strftime("%Y%m%d%H%M%S%f")
            if pricing_stamp
            else "pricing-0"
        )
        return {
            "version": version,
            "currency": currency,
            "product": {
                "id": product.id,
                "name": product.display_name,
                "taxIds": product.taxes_id.ids,
            },
            "materials": material_rows,
            "materialTypes": material_type_rows,
            "colors": material_color_rows,
            "archetypes": archetype_rows,
            "furnitureTypes": furniture_type_rows,
            "drawerTypes": drawer_type_rows,
            "doorHardwareRules": door_rule_rows,
            "fabricationOperations": fabrication_operation_rows,
            "hardware": hardware_rows,
            "edgeBands": edgeband_rows,
            "pricing": {
                "marginPct": settings.margin_pct,
                "edgeBandingPricePerMeterCents": int(
                    round(settings.edge_banding_price_per_m * 100)
                ),
                "defaultBoardWidthMm": settings.default_board_width_mm,
                "defaultBoardHeightMm": settings.default_board_height_mm,
                "kerfMm": settings.kerf_mm,
                "minRemnantWidthMm": settings.min_remnant_width_mm,
                "minRemnantHeightMm": settings.min_remnant_height_mm,
                "assemblyDurationMinutes": float(
                    getattr(settings, "assembly_duration_minutes", 45.0) or 45.0
                ),
                "assemblyCostPerHourCents": int(
                    round(
                        (
                            getattr(
                                getattr(settings, "assembly_workcenter_id", False),
                                "costs_hour",
                                0.0,
                            )
                            or 0.0
                        )
                        * 100
                    )
                ),
                "finishingDurationMinutes": float(
                    getattr(settings, "finishing_duration_minutes", 30.0) or 30.0
                ),
                "finishingCostPerHourCents": int(
                    round(
                        (
                            getattr(
                                getattr(settings, "finishing_workcenter_id", False),
                                "costs_hour",
                                0.0,
                            )
                            or 0.0
                        )
                        * 100
                    )
                ),
                "materialCostMode": getattr(settings, "material_cost_mode", "used_area")
                or "used_area",
                "offcutValuePct": float(getattr(settings, "offcut_value_pct", 100.0) or 100.0),
                "edgeBandTrimWastePct": float(
                    getattr(settings, "edge_band_trim_waste_pct", 5.0) or 5.0
                ),
                "roundingRule": getattr(settings, "rounding_rule", "cent") or "cent",
                "fabricationFeeEnabled": bool(
                    getattr(settings, "fabrication_fee_enabled", False)
                ),
                "fabricationFeeFixedCents": int(
                    round(
                        float(
                            getattr(settings, "fabrication_fee_fixed", 0.0)
                            if getattr(settings, "fabrication_fee_enabled", False)
                            else 0.0
                        )
                        * 100
                    )
                ),
                "laborMonthlySalaryCents": int(
                    round(float(getattr(settings, "labor_monthly_salary", 620.0) or 620.0) * 100)
                ),
                "laborMonthlyHours": float(
                    getattr(settings, "labor_monthly_hours", 160.0) or 160.0
                ),
                "laborHourlyRateCents": int(
                    round(float(getattr(settings, "labor_hourly_rate", 0.0) or 0.0) * 100)
                ),
                "pricingVersion": pricing_version,
            },
            "offcuts": offcut_rows,
        }

    @http.route(
        "/infiniti/api/v1/cart",
        type="http",
        auth="public",
        methods=["POST"],
        csrf=False,
    )
    def add_to_cart(self, **kwargs):
        denied = _check_token()
        if denied:
            return denied

        try:
            payload = json.loads(request.httprequest.get_data(as_text=True) or "{}")
        except ValueError:
            return _json({"error": "JSON inválido"}, 400)

        config_uuid = payload.get("configUuid")
        unit_price_cents = payload.get("unitPriceCents")
        display_name = payload.get("displayName") or "Mueble a medida"
        config = payload.get("config")
        if (
            not isinstance(config_uuid, str)
            or not (8 <= len(config_uuid) <= 128)
            or not isinstance(unit_price_cents, (int, float))
            or unit_price_cents < 0
            or not isinstance(config, dict)
        ):
            return _json({"error": "Payload de configuración inválido"}, 400)

        try:
            return self._add_to_cart(config_uuid, unit_price_cents, display_name, payload)
        except (UserError, ValidationError) as error:
            request.env.cr.rollback()
            return _json({"error": str(error)}, 400)
        except Exception:
            _logger.exception("No se pudo añadir la configuración al carrito")
            request.env.cr.rollback()
            return _json({"error": "No se pudo añadir al carrito"}, 500)

    def _add_to_cart(self, config_uuid, unit_price_cents, display_name, payload):
        env = request.env
        settings = env["infiniti.settings"].sudo().get_settings()
        product = settings.config_product_id
        if not product:
            return _json({"error": "Falta configurar el producto configurable en Odoo"}, 503)

        website = settings.website_id.sudo() or getattr(request, "website", None)
        if not website:
            website = env["website"].sudo().search([], order="id", limit=1)
        if not website:
            return _json({"error": "No hay ninguna web configurada en Odoo"}, 503)

        Config = env["infiniti.configuration"].sudo()
        existing = Config.search([("config_uuid", "=", config_uuid)], limit=1)
        if existing and existing.sale_line_id and existing.sale_order_id:
            return _json(
                {
                    "cartUrl": "/shop/cart",
                    "orderId": existing.sale_order_id.id,
                    "orderName": existing.sale_order_id.name,
                    "lineId": existing.sale_line_id.id,
                    "configurationId": existing.id,
                }
            )

        # Odoo 19: el carrito web se resuelve con request.cart (lazy de website_sale),
        # pero esta ruta interna no pasa por _frontend_pre_dispatch; inicializamos
        # pricelist/fiscal_position/cart con el mismo mecanismo antes de crear.
        request.website = website
        request.pricelist = getattr(request, "pricelist", None) or website._get_and_cache_current_pricelist()
        request.fiscal_position = (
            getattr(request, "fiscal_position", None)
            or website._get_and_cache_current_fiscal_position()
        )
        request.cart = getattr(request, "cart", None) or website._get_and_cache_current_cart()
        order = request.cart or website._create_cart()
        if not order:
            return _json({"error": "No se pudo obtener el carrito de la sesión"}, 503)

        config_vals = {
            "config_uuid": config_uuid,
            "catalog_version": str(payload.get("catalogVersion") or ""),
            "archetype": str((payload.get("config") or {}).get("archetype") or ""),
            "display_name": display_name,
            "config_json": json.dumps(payload.get("config"), ensure_ascii=False, sort_keys=True),
            "totals_json": json.dumps(payload.get("totals"), ensure_ascii=False, sort_keys=True),
            "unit_price": unit_price_cents / 100.0,
            "currency_id": settings.currency_id.id,
        }
        if existing:
            config_rec = existing
            config_rec.write(config_vals)
        else:
            config_rec = Config.create(config_vals)

        cart_product = product
        if "infiniti.manufacturing.service" in env:
            cart_product = (
                env["infiniti.manufacturing.service"]
                .sudo()
                .prepare_configuration(config_rec, payload)
            )

        line = env["sale.order.line"].sudo().create(
            {
                "order_id": order.id,
                "product_id": cart_product.id,
                "name": display_name,
                "product_uom_qty": 1.0,
                "infiniti_configuration_id": config_rec.id,
            }
        )
        # El precio autoritativo lo fija el BFF tras recalcular con src/core;
        # se escribe después de crear la línea para que no lo pise el pricelist.
        line.write({"price_unit": unit_price_cents / 100.0})
        # Mantener la caché de sesión de website_sale sincronizada con la nueva línea.
        request.session["website_sale_cart_quantity"] = order.cart_quantity
        config_rec.write(
            {
                "sale_order_id": order.id,
                "sale_line_id": line.id,
                "state": "cart",
            }
        )
        return _json(
            {
                "cartUrl": "/shop/cart",
                "orderId": order.id,
                "orderName": order.name,
                "lineId": line.id,
                "configurationId": config_rec.id,
            }
        )
