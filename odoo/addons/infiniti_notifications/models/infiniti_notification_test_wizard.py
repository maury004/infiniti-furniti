from odoo import api, fields, models


class InfinitiNotificationTestWizard(models.TransientModel):
    _name = "infiniti.notification.test.wizard"
    _description = "Enviar notificación de prueba"

    phone = fields.Char("WhatsApp destino", required=True)
    template_id = fields.Many2one(
        "infiniti.notification.template",
        string="Plantilla (opcional)",
        domain=[("active", "=", True)],
    )
    body = fields.Text("Mensaje", required=True)

    @api.model
    def default_get(self, fields_list):
        res = super().default_get(fields_list)
        if "phone" in fields_list and not res.get("phone"):
            settings = self.env["infiniti.settings"].sudo().get_settings()
            res["phone"] = settings.admin_notification_phone or ""
        if "body" in fields_list and not res.get("body"):
            company = self.env.company.name or "Infiniti Furniti"
            res["body"] = (
                f"🧪 *Prueba de notificación — {company}*\n\n"
                "Hola, este es un mensaje de prueba del módulo de notificaciones por WhatsApp.\n\n"
                "✅ Conexión con Evolution API operativa."
            )
        return res

    @api.onchange("template_id")
    def _onchange_template_id(self):
        if self.template_id:
            self.body = self.template_id.body

    def action_send_test(self):
        self.ensure_one()
        log = self.env["infiniti.notification"].sudo().send_custom(
            self.phone,
            self.body,
            template=self.template_id or None,
        )
        return {
            "type": "ir.actions.act_window",
            "name": "Notificación de prueba",
            "res_model": "infiniti.notification",
            "res_id": log.id,
            "view_mode": "form",
            "target": "current",
        }
