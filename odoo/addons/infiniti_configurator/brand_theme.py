"""Aplica el tema de marca Infiniti Furniti definido en DESIGN.md al Website de Odoo.

Incluye paleta de color, colores semánticos, tipografías (Manrope/Inter), logo y
reglas SCSS de soporte (botones, tarjetas, foco y fondo). Es idempotente: se
puede ejecutar en instalación, migración o desde Configurador -> Ajustes.
"""

import base64
import logging
import os
import re

from odoo import SUPERUSER_ID, api

_logger = logging.getLogger(__name__)

LOGO_PATH = os.path.join(os.path.dirname(__file__), "static", "img", "infiniti-logo.png")

USER_COLOR_PALETTE_URL = "/website/static/src/scss/options/colors/user_color_palette.scss"
USER_THEME_PALETTE_URL = "/website/static/src/scss/options/colors/user_theme_color_palette.scss"
USER_VALUES_URL = "/website/static/src/scss/options/user_values.scss"
USER_CUSTOM_RULES_URL = "/website/static/src/scss/user_custom_rules.scss"

# tokens de DESIGN.md
BRAND_COLORS = {
    "brand_primary": "#2FA7D8",
    "brand_secondary": "#35A9DC",
    "brand_slate": "#708D99",
    "blue_deep": "#126080",
    "blue_pale": "#EAF7FC",
    "slate_dark": "#304852",
    "slate_mid": "#61717A",
    "surface": "#FFFFFF",
    "canvas": "#F7F9FA",
    "border": "#DCE5E9",
    "wood_accent": "#D9B995",
    "success": "#207A57",
    "warning": "#9A6500",
    "error": "#B42332",
    "info": "#126080",
}

PALETTE_VALUES = {
    "o-color-1": BRAND_COLORS["blue_deep"],
    "o-color-2": BRAND_COLORS["brand_primary"],
    "o-color-3": BRAND_COLORS["blue_pale"],
    "o-color-4": BRAND_COLORS["surface"],
    "o-color-5": BRAND_COLORS["slate_dark"],
    "body": BRAND_COLORS["canvas"],
    "menu": "1",
    "footer": "1",
    "copyright": "2",
    # Combinaciones o_cc1..5: blanco, azul hielo, azul marca, azul profundo y azul profundo
    "o-cc1-bg": BRAND_COLORS["surface"],
    "o-cc1-text": BRAND_COLORS["slate_dark"],
    "o-cc1-headings": BRAND_COLORS["blue_deep"],
    "o-cc1-link": BRAND_COLORS["blue_deep"],
    "o-cc1-btn-primary": BRAND_COLORS["blue_deep"],
    "o-cc2-bg": BRAND_COLORS["blue_pale"],
    "o-cc2-text": BRAND_COLORS["slate_dark"],
    "o-cc2-headings": BRAND_COLORS["blue_deep"],
    "o-cc2-link": BRAND_COLORS["blue_deep"],
    "o-cc2-btn-primary": BRAND_COLORS["blue_deep"],
    "o-cc3-bg": BRAND_COLORS["brand_primary"],
    "o-cc3-text": "#082B3A",
    "o-cc3-headings": "#082B3A",
    "o-cc3-link": "#082B3A",
    "o-cc3-btn-primary": BRAND_COLORS["blue_deep"],
    "o-cc4-bg": BRAND_COLORS["blue_deep"],
    "o-cc4-text": BRAND_COLORS["surface"],
    "o-cc4-headings": BRAND_COLORS["surface"],
    "o-cc4-link": BRAND_COLORS["blue_pale"],
    "o-cc4-btn-primary": BRAND_COLORS["surface"],
    "o-cc5-bg": BRAND_COLORS["blue_deep"],
    "o-cc5-text": BRAND_COLORS["surface"],
    "o-cc5-headings": BRAND_COLORS["surface"],
    "o-cc5-link": BRAND_COLORS["blue_pale"],
    "o-cc5-btn-primary": BRAND_COLORS["surface"],
}

THEME_PALETTE_VALUES = {
    "success": BRAND_COLORS["success"],
    "warning": BRAND_COLORS["warning"],
    "danger": BRAND_COLORS["error"],
    "info": BRAND_COLORS["info"],
}

FONT_VALUES = {
    "font": "'Inter'",
    "headings-font": "'Manrope'",
    "navbar-font": "'Inter'",
    "buttons-font": "'Inter'",
}

BRAND_CUSTOM_SCSS = """
// Infiniti Furniti — tema de marca basado en DESIGN.md
:root {
    --brand-primary: #2FA7D8;
    --brand-secondary: #35A9DC;
    --brand-slate: #708D99;
    --blue-deep: #126080;
    --blue-pale: #EAF7FC;
    --slate-dark: #304852;
    --slate-mid: #61717A;
    --surface: #FFFFFF;
    --canvas: #F7F9FA;
    --border: #DCE5E9;
    --wood-accent: #D9B995;
    --success: #207A57;
    --warning: #9A6500;
    --error: #B42332;
    --info: #126080;
    --infiniti-radius-control: 10px;
    --infiniti-radius-card: 16px;
    --infiniti-container-max: 1200px;
    --infiniti-focus-ring: 0 0 0 3px #B6E7F7;
}

body {
    color: var(--slate-dark);
    background-color: var(--canvas);
    font-family: 'Inter', 'Inter Tight', Arial, sans-serif;
}

h1, h2, h3, h4, h5, h6,
.h1, .h2, .h3, .h4, .h5, .h6 {
    font-family: 'Manrope', 'Inter Tight', Arial, sans-serif;
    font-weight: 700;
    letter-spacing: -0.01em;
}

.btn,
.btn-primary,
.btn-secondary,
.btn-outline-primary,
.btn-outline-secondary,
.btn-link {
    border-radius: var(--infiniti-radius-control) !important;
    font-family: 'Inter', Arial, sans-serif;
    font-weight: 600;
}

.form-control,
.form-select,
.input-group-text {
    border-radius: var(--infiniti-radius-control);
    border-color: var(--border);
}

.form-control:focus,
.form-select:focus {
    border-color: var(--blue-primary, #2FA7D8);
    box-shadow: var(--infiniti-focus-ring);
}

.btn-primary {
    background-color: var(--blue-deep) !important;
    border-color: var(--blue-deep) !important;
    color: #FFFFFF !important;
    min-height: 44px;
    padding: 12px 20px;
}

.btn-primary:hover,
.btn-primary:focus {
    background-color: #0D4C66 !important;
    border-color: #0D4C66 !important;
}

.btn-primary:focus-visible,
.btn-secondary:focus-visible,
.btn-link:focus-visible,
.btn:focus-visible,
a:focus-visible,
button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
    outline: 3px solid #B6E7F7;
    outline-offset: 2px;
}

.btn-secondary {
    border-radius: var(--infiniti-radius-control);
    min-height: 44px;
}

// Botón primario sobre secciones azul profundo (hero/CTA): contraste AA con blanco.
.o_cc4 .btn-primary,
.o_cc5 .btn-primary {
    background-color: #FFFFFF !important;
    border-color: #FFFFFF !important;
    color: var(--blue-deep) !important;
}

.o_cc4 .btn-primary:hover,
.o_cc4 .btn-primary:focus,
.o_cc5 .btn-primary:hover,
.o_cc5 .btn-primary:focus {
    background-color: var(--blue-pale) !important;
    border-color: var(--blue-pale) !important;
    color: var(--blue-deep) !important;
}

.card,
.s_card .card,
.s_card.card {
    background-color: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--infiniti-radius-card);
    box-shadow: 0 6px 20px rgba(48, 72, 82, 0.06);
}

.s_features_icon {
    border-radius: var(--infiniti-radius-control);
}

.navbar .navbar-nav .nav-link {
    font-weight: 500;
}

footer, #footer {
    border-top: 1px solid var(--border);
}

#footer .btn-primary {
    min-height: 44px;
}
"""


def _logo_base64():
    if not os.path.exists(LOGO_PATH):
        return None
    with open(LOGO_PATH, "rb") as handle:
        return base64.b64encode(handle.read())


def _ensure_logo_and_identity(env, website):
    logo_b64 = _logo_base64()
    company = website.company_id or env.company
    if logo_b64:
        if (website.logo or b"") != logo_b64:
            website.write({"logo": logo_b64})
        if company and (company.logo or b"") != logo_b64:
            company.sudo().write({"logo": logo_b64})
    if not (website.name or "").strip() or website.name == "My Website":
        website.write({"name": "Infiniti Furniti"})
    if company and ((not (company.name or "").strip()) or company.name == "My Company"):
        company.sudo().write({"name": "Infiniti Furniti"})


def _ensure_fonts(env, website):
    Assets = env["website.assets"].with_context(website_id=website.id)
    values = dict(FONT_VALUES)
    custom_url = Assets._make_custom_asset_url(USER_VALUES_URL, "web.assets_frontend")
    current_content = Assets._get_content_from_url(custom_url) or Assets._get_content_from_url(
        USER_VALUES_URL
    )
    current_text = (current_content or b"").decode("utf-8", "ignore")
    has_manrope = bool(
        re.search(r"'google-local-fonts':\s*\([^)]*'Manrope'\s*:\s*\d+", current_text)
    )
    if not has_manrope:
        try:
            values["google-local-fonts"] = "('Manrope': '')"
            Assets.make_scss_customization(USER_VALUES_URL, values)
            return
        except Exception:
            _logger.warning(
                "No se pudo descargar Manrope para alojarla en Odoo; se usará Google Fonts remoto.",
                exc_info=True,
            )
            values.pop("google-local-fonts", None)
            values["google-fonts"] = "('Manrope',)"
    Assets.make_scss_customization(USER_VALUES_URL, values)


def ensure_infiniti_theme(env):
    """Aplica la identidad visual Infiniti Furniti al Website activo (idempotente)."""
    website = env["website"].sudo().search([], order="id", limit=1)
    if not website:
        _logger.info("Tema Infiniti: no hay website configurado todavía.")
        return False
    _ensure_logo_and_identity(env, website)
    Assets = env["website.assets"].with_context(website_id=website.id)
    Assets.make_scss_customization(USER_COLOR_PALETTE_URL, dict(PALETTE_VALUES))
    Assets.make_scss_customization(USER_THEME_PALETTE_URL, dict(THEME_PALETTE_VALUES))
    _ensure_fonts(env, website)
    Assets.save_asset(
        USER_CUSTOM_RULES_URL,
        "web.assets_frontend",
        BRAND_CUSTOM_SCSS,
        "scss",
    )
    env.registry.clear_cache("assets")
    return True


def migrate_brand_theme(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_infiniti_theme(env)
