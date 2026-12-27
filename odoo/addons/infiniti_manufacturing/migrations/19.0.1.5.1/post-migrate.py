from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_manufacturing.hooks import ensure_workcenter_rates


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_workcenter_rates(env)
