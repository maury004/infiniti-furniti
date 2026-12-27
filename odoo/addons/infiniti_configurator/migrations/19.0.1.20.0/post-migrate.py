from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import ensure_print_templates


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_print_templates(env)
