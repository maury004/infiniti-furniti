from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import ARCHETYPE_SEED
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    for record in Archetype.search([]):
        if not record.default_door_mode:
            record.with_context(infiniti_skip_archetype_product_sync=True).write(
                {"default_door_mode": "none"}
            )
    for row in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", row["code"])], limit=1)
        if record and record.website_price in (0.0, 397.57, 247.69):
            record.write({"website_price": row.get("website_price", 0.0)})
    ensure_website_content(env)
