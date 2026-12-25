{
  "name": "Infiniti Furniti Configurator",
  "version": "1.10.0",
  "author": "Infiniti Furniti",
  "summary": "Catálogo centralizado y carrito para el configurador paramétrico",
  "category": "Website/eCommerce",
  "depends": ["base", "sale", "website_sale"],
  "data": [
    "security/ir.model.access.csv",
    "views/views.xml",
    "views/website_templates.xml"
  ],
  "post_init_hook": "post_init_hook",
  "installable": True,
  "application": False,
  "license": "LGPL-3"
}
