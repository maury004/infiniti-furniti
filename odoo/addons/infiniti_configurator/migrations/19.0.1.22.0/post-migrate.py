from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.brand_theme import ensure_infiniti_theme


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_infiniti_theme(env)
