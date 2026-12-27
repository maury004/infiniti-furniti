from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.furniture_type_seed import (
    FURNITURE_TYPE_SEED,
    _field_vals,
    _steps_for_type,
    ensure_furniture_types,
)
from odoo.addons.infiniti_configurator.hooks import (
    ARCHETYPE_SEED,
    HARDWARE_SEED,
    ensure_archetypes,
    ensure_hardware,
)
from odoo.addons.infiniti_configurator.website_content import ensure_website_content


def _needs_cleanup(value):
    return isinstance(value, str) and "?" in value


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_hardware(env)
    ensure_furniture_types(env)
    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    Step = env["infiniti.furniture.type.step"].sudo().with_context(active_test=False)
    Field = env["infiniti.furniture.type.field"].sudo().with_context(active_test=False)
    for seed in FURNITURE_TYPE_SEED:
        record = Type.search([("code", "=", seed["code"])], limit=1)
        if not record:
            continue
        update = {}
        for attr, key in (
            ("name", "name"),
            ("category", "category"),
            ("icon", "icon"),
            ("description", "description"),
            ("long_description", "long_description"),
        ):
            if _needs_cleanup(getattr(record, attr)):
                update[attr] = seed[key]
        if update:
            record.write(update)
        for step_seed in _steps_for_type(seed["code"], seed["blueprint"]):
            step = Step.search([("type_id", "=", record.id), ("code", "=", step_seed["code"])], limit=1)
            if not step:
                continue
            step_update = {}
            for attr, key in (("title", "title"), ("hint", "hint"), ("note", "note")):
                if _needs_cleanup(getattr(step, attr)):
                    step_update[attr] = step_seed.get(key) or False
            if step_update:
                step.write(step_update)
            for field_seed in step_seed.get("fields", []):
                field = Field.search(
                    [("step_id", "=", step.id), ("field_key", "=", field_seed["key"])], limit=1
                )
                if not field:
                    continue
                field_update = {}
                for attr, key in (("label", "label"), ("hint", "hint")):
                    if _needs_cleanup(getattr(field, attr)):
                        field_update[attr] = field_seed.get(key) or False
                field_vals = _field_vals(field_seed)
                for attr in (
                    "options_json",
                    "item_fields_json",
                    "validators_json",
                    "visible_condition_json",
                    "enabled_condition_json",
                    "required_condition_json",
                ):
                    if _needs_cleanup(getattr(field, attr)) and field_vals.get(attr):
                        field_update[attr] = field_vals[attr]
                if field_update:
                    field.write(field_update)

    Hardware = env["infiniti.hardware"].sudo().with_context(active_test=False)
    for seed in HARDWARE_SEED:
        record = Hardware.search([("code", "=", seed["code"])], limit=1)
        if not record:
            continue
        if _needs_cleanup(record.name):
            record.write({"name": seed["name"]})
            product = getattr(record, "product_id", False)
            if product:
                product.write({"name": seed["name"]})

    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    for seed in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", seed["code"])], limit=1)
        if not record:
            continue
        vals = {}
        if _needs_cleanup(record.name):
            vals["name"] = seed["name"]
        if _needs_cleanup(record.description):
            vals["description"] = seed.get("description", "")
        if vals:
            record.with_context(infiniti_skip_archetype_product_sync=True).write(vals)
            record._infiniti_sync_website_product()

    ensure_archetypes(env)
    ensure_website_content(env)
