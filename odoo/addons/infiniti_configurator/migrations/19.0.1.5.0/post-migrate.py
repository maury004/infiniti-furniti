from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_configurator.hooks import (
    assign_material_taxonomy,
    ensure_archetypes,
    ensure_board_sizes,
    ensure_edgebands,
    ensure_material_boards,
    ensure_material_colors,
    ensure_material_edgebands,
    ensure_material_types,
    ensure_materials,
)


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_edgebands(env)
    ensure_material_types(env)
    ensure_material_colors(env)
    ensure_materials(env)
    ensure_material_boards(env)
    ensure_board_sizes(env)
    ensure_material_edgebands(env)
    assign_material_taxonomy(env)
    ensure_archetypes(env)
