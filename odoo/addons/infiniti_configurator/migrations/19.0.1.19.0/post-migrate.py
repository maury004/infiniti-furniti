from odoo import SUPERUSER_ID, api


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    settings = env["infiniti.settings"].sudo().get_settings()
    vals = {}
    if not settings.labor_monthly_salary:
        vals["labor_monthly_salary"] = 620.0
    if not settings.labor_monthly_hours:
        vals["labor_monthly_hours"] = 160.0
    if vals:
        settings.write(vals)
    settings._sync_labor_rates()
