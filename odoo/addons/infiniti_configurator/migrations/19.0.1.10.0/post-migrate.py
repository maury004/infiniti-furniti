from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import (
    ensure_archetype_back_panel_defaults,
    ensure_archetype_fixed_fees,
)
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_archetype_back_panel_defaults(env)
    ensure_archetype_fixed_fees(env)
    ensure_website_content(env)
