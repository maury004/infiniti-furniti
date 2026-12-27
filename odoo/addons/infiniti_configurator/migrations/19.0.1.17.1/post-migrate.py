from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import ensure_pricing_seed


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_pricing_seed(env)
    Field = env["infiniti.furniture.type.field"].sudo().with_context(active_test=False)
    fields = Field.search([("field_key", "=", "params.interior.drawerTypeId")])
    if fields:
        fields.write({"label": "Tipo de cajón"})
