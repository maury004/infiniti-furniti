from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.furniture_type_seed import ensure_furniture_types
from odoo.addons.infiniti_configurator.hooks import (
    ensure_hardware,
    ensure_print_templates,
    ensure_report_url,
)
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_report_url(env)
    settings = env["infiniti.settings"].sudo().get_settings()
    settings.write(
        {
            "fabrication_fee_enabled": False,
            "fabrication_fee_fixed": 0.0,
        }
    )
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    legacy = Archetype.search([("fabrication_fee_fixed", "!=", 0.0)])
    if legacy:
        legacy.with_context(infiniti_skip_archetype_product_sync=True).write(
            {"fabrication_fee_fixed": 0.0}
        )
    ensure_hardware(env)
    ensure_furniture_types(env)
    Field = env["infiniti.furniture.type.field"].sudo().with_context(active_test=False)
    light_fields = Field.search([("field_key", "=", "params.interior.lightEnabled")])
    if light_fields:
        light_fields.write({"label": "Luces LED"})
    ensure_print_templates(env)
    ensure_website_content(env)
