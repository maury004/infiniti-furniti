from odoo import SUPERUSER_ID, api


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    if "infiniti.manufacturing.service" in env:
        env["infiniti.manufacturing.service"].sudo().ensure_all_products()
