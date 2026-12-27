from odoo import SUPERUSER_ID, api

from odoo.addons.infiniti_notifications.hooks import (
    ensure_notification_templates,
    ensure_webhook_token,
)


def migrate(cr, version):
    if not version:
        return
    env = api.Environment(cr, SUPERUSER_ID, {})
    ensure_notification_templates(env)
    ensure_webhook_token(env)
