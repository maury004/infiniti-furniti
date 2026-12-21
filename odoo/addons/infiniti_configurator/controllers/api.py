import hmac
import json
import logging

from odoo import http
from odoo.http import Response, request

_logger = logging.getLogger(__name__)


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

    def _serialize_catalog(self):
        env = request.env
        settings = env["infiniti.settings"].sudo().get_settings()
        product = settings.config_product_id
        if not product:
            return None

        materials = env["infiniti.material"].sudo().search(
            [("active", "=", True)], order="sequence, id"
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

        stamps = [
            r.write_date
            for r in list(materials) + list(hardware) + list(edgebands) + [settings] + list(offcuts)
            if r.write_date
        ]
        version = "odoo-" + max(stamps).strftime("%Y%m%d%H%M%S%f") if stamps else "odoo-0"
        currency = settings.currency_id.name or env.company.currency_id.name

        type_labels = dict(
            materials._fields["material_type"]._description_selection(env)
        )
        material_rows = []
        for m in materials:
            row = {
                "id": m.code,
                "code": m.code,
                "label": m.name,
                "type": m.material_type,
                "typeLabel": type_labels.get(m.material_type, m.material_type),
                "thicknessMm": m.thickness_mm,
                "pricePerM2Cents": int(round(m.price_per_m2 * 100)),
                "densityKgM3": m.density_kg_m3,
                "colorHex": m.color_hex,
                "roughness": m.roughness,
                "metalness": m.metalness,
                "hasTexture": bool(m.texture_url),
                "boardWidthMm": m.board_width_mm or settings.default_board_width_mm,
                "boardHeightMm": m.board_height_mm or settings.default_board_height_mm,
            }
            if m.texture_url:
                row["textureUrl"] = m.texture_url
            if m.default_edge_band_id:
                row["defaultEdgeBandId"] = m.default_edge_band_id.code
            material_rows.append(row)

        hardware_rows = [
            {
                "id": h.code,
                "label": h.name,
                "colorHex": h.color_hex,
                "unitPriceCents": int(round(h.unit_price * 100)),
                "weightKg": h.weight_kg,
            }
            for h in hardware
        ]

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

        return {
            "version": version,
            "currency": currency,
            "product": {
                "id": product.id,
                "name": product.display_name,
                "taxIds": product.taxes_id.ids,
            },
            "materials": material_rows,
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

        line = env["sale.order.line"].sudo().create(
            {
                "order_id": order.id,
                "product_id": product.id,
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
