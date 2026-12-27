import os
import secrets

DEFAULT_TEMPLATES = [
    {
        "code": "order_confirmed",
        "name": "Pedido confirmado (cliente)",
        "sequence": 10,
        "channel": "whatsapp",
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
        "channel": "whatsapp",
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
        "channel": "whatsapp",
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
        "channel": "whatsapp",
        "body": (
            "🔔 *Nuevo pedido recibido*\n\n"
            "Pedido *{order_name}* de {customer_name} por *{order_total}*.\n"
            "Teléfono: {phone}\n\n"
            "_{company_name} · Aviso interno_"
        ),
    },
    {
        "code": "delivery_location_request",
        "name": "Solicitud de ubicación de entrega (cliente)",
        "sequence": 45,
        "channel": "whatsapp",
        "body": (
            "📍 *Confirma la ubicación de entrega*\n\n"
            "Hola, {customer_name} 👋\n\n"
            "Para coordinar la entrega de tu pedido *{order_name}* ({product_name}), "
            "responde a este mensaje compartiendo tu *ubicación* de WhatsApp o "
            "escribiendo tu dirección completa.\n\n"
            "_{company_name} · Muebles a medida_"
        ),
    },
    {
        "code": "daily_orders_summary_whatsapp",
        "name": "Resumen diario de pedidos (WhatsApp)",
        "sequence": 50,
        "channel": "whatsapp",
        "body": (
            "📊 *Resumen diario de pedidos — {summary_date}*\n\n"
            "🏬 {company_name}\n\n"
            "📦 *Pedidos del día:* {orders_count} · Total: {orders_total}\n"
            "{orders_list}\n\n"
            "🏭 *En producción:*\n"
            "{production_pending}\n\n"
            "🚚 *Entregas agendadas:*\n"
            "{deliveries_scheduled}\n\n"
            "📍 *Pendientes de ubicación:*\n"
            "{deliveries_pending_location}\n\n"
            "_Generado automáticamente por el configurador_"
        ),
    },
    {
        "code": "daily_orders_summary_email",
        "name": "Resumen diario de pedidos (correo)",
        "sequence": 60,
        "channel": "email",
        "subject": "Resumen diario de pedidos — {summary_date} — {company_name}",
        "body": (
            "Resumen diario de pedidos — {summary_date}\n\n"
            "Empresa: {company_name}\n\n"
            "Pedidos del día: {orders_count}\n"
            "Total: {orders_total}\n"
            "{orders_list}\n\n"
            "En producción:\n"
            "{production_pending}\n\n"
            "Entregas agendadas:\n"
            "{deliveries_scheduled}\n\n"
            "Pendientes de ubicación:\n"
            "{deliveries_pending_location}\n\n"
            "Generado automáticamente por el configurador."
        ),
    },
    {
        "code": "custom",
        "name": "Mensaje personalizado / prueba",
        "sequence": 70,
        "channel": "whatsapp",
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


def ensure_webhook_token(env):
    params = env["ir.config_parameter"].sudo()
    token = (os.environ.get("EVOLUTION_WEBHOOK_TOKEN") or "").strip()
    if not token:
        token = (params.get_param("infiniti_notifications.webhook_token") or "").strip()
    if not token:
        token = secrets.token_urlsafe(24)
    params.set_param("infiniti_notifications.webhook_token", token)
    return token


def post_init_hook(env):
    ensure_notification_templates(env)
    ensure_webhook_token(env)
