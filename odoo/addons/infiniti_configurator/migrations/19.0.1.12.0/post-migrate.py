from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    for record in Archetype.search([]):
        vals = {}
        if not record.default_door_mode:
            vals["default_door_mode"] = "none"
        if not record.default_door_opening:
            vals["default_door_opening"] = "left"
        if vals:
            record.with_context(infiniti_skip_archetype_product_sync=True).write(vals)
    ensure_website_content(env)
