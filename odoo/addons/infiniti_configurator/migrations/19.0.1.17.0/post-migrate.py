from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.furniture_type_seed import ensure_furniture_types
from odoo.addons.infiniti_configurator.hooks import (
    ensure_archetypes,
    ensure_hardware,
    ensure_pricing_seed,
)
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_hardware(env)
    ensure_furniture_types(env)
    ensure_pricing_seed(env)
    ensure_archetypes(env)
    if "infiniti.manufacturing.service" in env:
        env["infiniti.manufacturing.service"].sudo().ensure_all_products()
    ensure_website_content(env)
