{
  "name": "Infiniti Furniti Notifications",
  "version": "1.1.0",
  "author": "Infiniti Furniti",
  "summary": "Notificaciones WhatsApp/correo, resumen diario, ubicación y agenda de entregas",
  "category": "Website/eCommerce",
  "depends": [
    "infiniti_manufacturing",
    "sale_management",
    "mrp",
  ],
  "data": [
    "security/ir.model.access.csv",
    "data/ir_cron_data.xml",
    "views/views.xml",
  ],
  "post_init_hook": "post_init_hook",
  "installable": True,
  "application": False,
  "license": "LGPL-3",
}
