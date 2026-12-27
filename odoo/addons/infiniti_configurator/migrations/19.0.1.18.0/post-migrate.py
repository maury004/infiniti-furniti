from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import (
    DRAWER_TYPE_SEED,
    DOOR_RULE_SEED,
    FABRICATION_OPERATION_SEED,
    ensure_pricing_seed,
)


def _fix_names(model, rows):
    for row in rows:
        record = (
            model.sudo()
            .with_context(active_test=False)
            .search([("code", "=", row["code"])], limit=1)
        )
        if record and "?" in (record.name or ""):
            record.write({"name": row["name"]})


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_pricing_seed(env)
    Settings = env["infiniti.settings"].sudo()
    Settings.search([("material_cost_mode", "=", "sheet_usage")]).write(
        {"material_cost_mode": "used_area"}
    )
    _fix_names(env["infiniti.drawer.type"], DRAWER_TYPE_SEED)
    _fix_names(env["infiniti.door.hardware.rule"], DOOR_RULE_SEED)
    _fix_names(env["infiniti.fabrication.operation"], FABRICATION_OPERATION_SEED)
