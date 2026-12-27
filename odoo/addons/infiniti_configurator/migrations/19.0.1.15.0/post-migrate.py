from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.furniture_type_seed import (
    _steps_for_type,
    ensure_furniture_types,
)
from odoo.addons.infiniti_configurator.hooks import ensure_archetypes, ensure_hardware
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_hardware(env)
    ensure_furniture_types(env)

    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    for type_record in Type.search([]):
        if type_record.code in ("under_stairs_cabinet", "bench"):
            continue
        seed_steps = {
            step["code"]: step
            for step in _steps_for_type(type_record.code, type_record.blueprint)
        }
        for step_record in type_record.step_ids:
            seed_step = seed_steps.get(step_record.code)
            if not seed_step:
                continue
            desired_keys = {field["key"] for field in seed_step.get("fields", [])}
            for field_record in step_record.field_ids:
                if field_record.field_key not in desired_keys:
                    field_record.unlink()
            step_record.write(
                {
                    "sequence": seed_step.get("sequence", step_record.sequence),
                    "title": seed_step.get("title") or step_record.title,
                    "hint": seed_step.get("hint") or step_record.hint or False,
                    "optional": bool(seed_step.get("optional", False)),
                    "presentation": seed_step.get("presentation") or "fields",
                    "note": seed_step.get("note") or False,
                }
            )
    ensure_furniture_types(env)
    ensure_archetypes(env)

    if "infiniti.manufacturing.service" in env:
        env["infiniti.manufacturing.service"].sudo().ensure_hardware_products(
            env["infiniti.hardware"].sudo().with_context(active_test=False).search([])
        )
    ensure_website_content(env)
