from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import ARCHETYPE_SEED


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    for seed in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", seed["code"])], limit=1)
        if not record:
            continue
        # Corrige únicamente valores semilla que quedaron con un default puerta
        # incoherente con el modelo (p. ej. Velador 2 cajones + nicho sin puertas).
        if (
            seed["code"] == "nightstand_2"
            and record.default_door_mode == "vertical"
            and seed.get("default_door_mode") == "none"
        ):
            record.write({"default_door_mode": "none"})
