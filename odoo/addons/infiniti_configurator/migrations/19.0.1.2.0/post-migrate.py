from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import (
    ensure_edgebands,
    ensure_material_boards,
    ensure_material_edgebands,
    ensure_materials,
)


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_edgebands(env)
    ensure_materials(env)
    ensure_material_boards(env)
    ensure_material_edgebands(env)
