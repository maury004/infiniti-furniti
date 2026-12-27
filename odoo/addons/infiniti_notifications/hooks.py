DEFAULT_TEMPLATES = [
    {
        "code": "order_confirmed",
        "name": "Pedido confirmado (cliente)",
        "sequence": 10,
        "body": (
            "🧾 *Pedido confirmado — {company_name}*\n\n"
            "Hola, {customer_name} 👋\n\n"
            "Gracias por tu compra. Recibimos tu pedido *{order_name}* por *{order_total}*.\n\n"
            "Te avisaremos cuando tu mueble entre a fabricación.\n\n"
            "_{company_name} · Muebles a medida_"
        ),
    },
    {
        "code": "production_started",
        "name": "Mueble en fabricación (cliente)",
        "sequence": 20,
        "body": (
            "🪑 *Tu mueble está en fabricación*\n\n"
            "Hola, {customer_name} 👋\n\n"
            "Tu pedido *{order_name}* ({product_name}) ya entró a producción. "
            "Te avisaremos en cuanto esté listo para entrega.\n\n"
            "_{company_name} · Muebles a medida_"
        ),
    },
    {
        "code": "production_done",
        "name": "Mueble listo (cliente)",
        "sequence": 30,
        "body": (
            "✅ *Tu mueble está listo*\n\n"
            "Hola, {customer_name} 👋\n\n"
            "La fabricación de tu pedido *{order_name}* ({product_name}) terminó. "
            "Pronto nos pondremos en contacto para coordinar la entrega.\n\n"
            "_{company_name} · Muebles a medida_"
        ),
    },
    {
        "code": "admin_new_order",
        "name": "Nuevo pedido (aviso interno)",
        "sequence": 40,
        "body": (
            "🔔 *Nuevo pedido recibido*\n\n"
            "Pedido *{order_name}* de {customer_name} por *{order_total}*.\n"
            "Teléfono: {phone}\n\n"
            "_{company_name} · Aviso interno_"
        ),
    },
    {
        "code": "custom",
        "name": "Mensaje personalizado / prueba",
        "sequence": 50,
        "body": (
            "🧪 *Prueba de notificación — {company_name}*\n\n"
            "Hola, este es un mensaje de prueba del módulo de notificaciones por WhatsApp.\n\n"
            "✅ Conexión con Evolution API operativa."
        ),
    },
]


def ensure_notification_templates(env):
    Template = env["infiniti.notification.template"].sudo().with_context(active_test=False)
    for values in DEFAULT_TEMPLATES:
        existing = Template.search([("code", "=", values["code"])], limit=1)
        if existing:
            continue
        Template.create(dict(values))
    return True


def post_init_hook(env):
    ensure_notification_templates(env)
