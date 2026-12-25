from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import ensure_archetype_vertical_divisions


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_archetype_vertical_divisions(env)
