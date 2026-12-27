from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.furniture_type_seed import ensure_furniture_types


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_furniture_types(env)
    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    type_by_code = {record.code: record for record in Type.search([])}
    fallback = {
        "flat_bench": "bench",
        "sloped_cabinet": "under_stairs_cabinet",
        "box_layout": "organizer",
        "modular_closet": "closet",
        "desk": "desk",
        "corner_cabinet": "corner_cabinet",
    }
    for archetype in Archetype.search([]):
        vals = {}
        if not archetype.furniture_type_id:
            type_record = type_by_code.get(fallback.get(archetype.geometry, "under_stairs_cabinet"))
            if type_record:
                vals["furniture_type_id"] = type_record.id
        if vals:
            archetype.with_context(infiniti_skip_archetype_product_sync=True).write(vals)
        try:
            archetype._infiniti_sync_contract_json()
        except Exception:
            pass
