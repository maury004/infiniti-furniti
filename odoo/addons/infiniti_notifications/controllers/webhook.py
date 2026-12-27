import hmac
import json
import logging
import os
import urllib.request

from odoo import http
from odoo.http import Response, request

_logger = logging.getLogger(__name__)


class InfinitiEvolutionWebhook(http.Controller):
    def _json(self, data, status=200):
        return Response(
            json.dumps(data),
            status=status,
            content_type="application/json",
        )

    @http.route(
        "/evolution/webhook/<string:token>",
        type="http",
        auth="public",
        methods=["POST"],
        csrf=False,
    )
    def evolution_webhook(self, token, **kwargs):
        env = request.env
        params = env["ir.config_parameter"].sudo()
        expected = (
            os.environ.get("EVOLUTION_WEBHOOK_TOKEN")
            or params.get_param("infiniti_notifications.webhook_token")
            or ""
        ).strip()
        if not expected or not hmac.compare_digest(str(token), expected):
            return self._json({"error": "Token inválido"}, 403)

        raw = request.httprequest.get_data(as_text=True)
        try:
            payload = json.loads(raw or "{}")
        except ValueError:
            return self._json({"error": "JSON inválido"}, 400)
        if not isinstance(payload, dict):
            return self._json({"error": "Payload inválido"}, 400)

        try:
            env["infiniti.notification"].sudo()._handle_evolution_webhook(payload)
        except Exception:
            _logger.exception("Error procesando webhook de Evolution API")

        try:
            settings = env["infiniti.settings"].sudo().get_settings()
            forward_url = (
                settings.evolution_forward_webhook_url
                or os.environ.get("EVOLUTION_FORWARD_WEBHOOK_URL")
                or ""
            ).strip()
            if forward_url:
                forward_request = urllib.request.Request(
                    forward_url,
                    data=raw.encode("utf-8"),
                    headers={
                        "Content-Type": request.httprequest.content_type or "application/json",
                    },
                    method="POST",
                )
                try:
                    with urllib.request.urlopen(forward_request, timeout=5) as response:
                        response.read()
                except Exception:
                    _logger.warning("No se pudo reenviar webhook a %s", forward_url)
        except Exception:
            _logger.exception("Error reenviando webhook de Evolution API")

        return self._json({"ok": True})
