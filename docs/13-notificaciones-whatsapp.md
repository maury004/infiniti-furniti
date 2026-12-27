# 13 — Notificaciones WhatsApp con Evolution API

> **Estado vigente — 2026-12-27:** addon `infiniti_notifications` v1.1.1 (`19.0.1.1.1`). Integración con Evolution API v2.3.7 en el VPS (`https://evapi.adtr3s.tech`, instancia `Infiniti`, estado `open`).

## 1. Objetivo

Enviar notificaciones automáticas por WhatsApp desde Odoo para acompañar el ciclo del pedido:

| Evento | Destinatario | Cuándo se encola |
| --- | --- | --- |
| `order_confirmed` | Cliente | Al confirmar un pedido de venta (`sale.order._action_confirm`) |
| `admin_new_order` | Administrador | Al confirmar un pedido, si hay WhatsApp de avisos internos |
| `production_started` | Cliente | Al crear una orden de fabricación vinculada a una configuración del configurador |
| `production_done` | Cliente | Al finalizar la orden de fabricación (`button_mark_done` con estado `done`) |
| `custom` | Prueba / manual | Desde el asistente **Enviar notificación de prueba** o desde código |

Los avisos no bloquean el flujo de negocio: los eventos crean registros en cola (`infiniti.notification`) dentro de la transacción y un cron cada minuto los envía a Evolution API con reintentos (hasta 3 intentos). Si la configuración o el teléfono fallan, el error queda en el historial sin interrumpir la venta ni la fabricación.

## 2. Validación de Evolution API en el VPS

Comprobaciones realizadas contra el servidor de producción (`187.77.199.121`):

- Contenedores activos: `evolution-api-oeo1-api-1` (`evoapicloud/evolution-api:latest`), `evolution-api-oeo1-postgres-1` y `evolution-api-oeo1-redis-1`.
- URL pública: `https://evapi.adtr3s.tech` (Traefik + Let's Encrypt). `GET /` devuelve `200`:
  - versión `2.3.7`, `clientName: evolution_hostinger`, `whatsappWebVersion: 2.3000.1060895399`.
- Instancia: `Infiniti`, integración `WHATSAPP-BAILEYS`, número `593963777289`, perfil `Infiniti Innovations`.
- `GET /instance/connectionState/Infiniti` → `{"instance":{"instanceName":"Infiniti","state":"open"}}`.
- `GET /instance/fetchInstances` → estado `open`, `disconnectionAt: null`; historial almacenado: 151 mensajes, 650 contactos, 4 chats.
- Webhook existente: `https://n8ni.adtr3s.tech/webhook/b82454bf-6620-4839-90a5-e724049dd831` habilitado para `MESSAGES_UPSERT` (no se modificó).
- Pruebas de envío realizadas el 2026-12-27 con `POST /message/sendText/Infiniti` al número del propietario (`593963777289`):
  1. **Prueba de conexión:** HTTP `201`, id `3EB095704DB4C00C448FD2`, estado inicial `PENDING`.
  2. **Ejemplo de pedido en fabricación:** HTTP `201`, id `3EB0168C14D790C694D18F`, estado inicial `PENDING`.

Los dos mensajes quedaron registrados en la tabla `"Message"` de PostgreSQL de Evolution API. El estado `PENDING` es la respuesta inmediata de aceptación de Evolution/Baileys; la entrega final al dispositivo depende de WhatsApp y de la configuración de acuses de Evolution.

> **Seguridad:** la `AUTHENTICATION_API_KEY` de Evolution API solo se pasa al contenedor de Odoo mediante la variable de entorno `EVOLUTION_API_KEY` en `/opt/infiniti-furniti/.env` (modo `600`). No está en el repositorio ni se imprime en logs.

## 3. Addon `infiniti_notifications`

### 3.1 Estructura

```text
odoo/addons/infiniti_notifications/
├── __manifest__.py                 v1.0.0, depende de infiniti_manufacturing + sale_management + mrp
├── __init__.py
├── hooks.py                        semilla idempotente de plantillas (post_init_hook)
├── data/ir_cron_data.xml           cron cada minuto → model._cron_process_queue()
├── models/
│   ├── infiniti_notification.py            modelos + cliente Evolution API + cola
│   ├── infiniti_notification_template.py   plantillas editables
│   ├── infiniti_notification_test_wizard.py asistente de prueba
│   ├── infiniti_settings.py                campos nuevos en infiniti.settings
│   ├── sale_order_extension.py             hook pedido confirmado
│   └── mrp_production_extension.py         hooks fabricación iniciada / terminada
├── security/ir.model.access.csv    acceso solo base.group_system
└── views/views.xml                 ajustes, plantillas, historial, asistente y menús
```

### 3.2 Modelos

- **`infiniti.notification.template`**: una plantilla por evento (`code` único, `name`, `body`, `active`, `sequence`). Semilla inicial con 5 plantillas:
  - `order_confirmed`, `production_started`, `production_done`, `admin_new_order`, `custom`.
  - Marcadores: `{customer_name}`, `{order_name}`, `{product_name}`, `{order_total}`, `{phone}`, `{company_name}`, `{production_name}`.
  - Admite el marcado de WhatsApp (`*negritas*`, `_cursivas_`).
- **`infiniti.notification`**: historial y cola. Campos relevantes: `event`, `recipient_type` (`customer`/`admin`/`test`), `partner_id`, `phone`, `template_id`, `body`, `state` (`queued`/`sending`/`sent`/`error`/`skipped`), `attempts`, `last_error`, `response_message_id`, `response_status`, `sent_at`, `sale_order_id`, `configuration_id`, `production_id`, `company_id`.
- **`infiniti.notification.test.wizard`**: asistente para enviar un mensaje de prueba eligiendo teléfono, plantilla opcional y cuerpo editable.

### 3.3 Configuración

En **Configurador → Ajustes → Notificaciones WhatsApp (Evolution API)** (solo administradores):

- `notifications_enabled`: activa o desactiva los avisos automáticos (por defecto activo).
- `evolution_api_url`: por defecto `https://evapi.adtr3s.tech` (si está vacío se usa `EVOLUTION_API_URL`).
- `evolution_instance`: por defecto `Infiniti` (si está vacío se usa `EVOLUTION_INSTANCE`).
- `evolution_api_key`: opcional; si está vacío se usa `EVOLUTION_API_KEY` del entorno de Odoo.
- `notification_country_code`: prefijo de país para normalizar números locales (por defecto `593`; `0991234567` → `593991234567`).
- `admin_notification_phone`: WhatsApp para avisos internos de nuevos pedidos (si está vacío no se envían avisos internos).
- Botón **Enviar notificación de prueba**: abre el asistente y envía de inmediato (no espera al cron).

Variables de entorno soportadas por el contenedor `odoo` (ver `.env.example`):

```env
EVOLUTION_API_URL=https://evapi.adtr3s.tech
EVOLUTION_API_KEY=...
EVOLUTION_INSTANCE=Infiniti
EVOLUTION_NOTIFICATIONS_ENABLED=1
```

`EVOLUTION_NOTIFICATIONS_ENABLED=0` funciona como interruptor de emergencia para desactivar todos los envíos sin editar la base de datos.

### 3.4 Menú de Odoo

- **Configurador → Notificaciones → Historial:** lista filtrable por estado, destinatario y evento; muestra teléfono, pedido, orden de fabricación, intentos, fecha de envío y error. En la ficha hay botón **Enviar ahora** para reintentar manualmente.
- **Configurador → Notificaciones → Plantillas:** edición de los mensajes por evento (solo `base.group_system`).
- **Configurador → Ajustes:** campos de Evolution API y botón de prueba.

### 3.5 Cliente Evolution API

El envío usa la librería estándar de Python (`urllib.request`), sin dependencias externas:

```text
POST {url}/message/sendText/{instance}
Headers: apikey: <API_KEY>, Content-Type: application/json
Body: {"number": "<telefono_normalizado>", "text": "<mensaje>", "linkPreview": false}
                 HTTP 201 / 200 → parsea key.id y status para el historial
```

- Timeout de 15 segundos; errores HTTP o de red se guardan truncados en `last_error`.
- El cron `_cron_process_queue` toma registros `queued`/`error` con `attempts < 3` en orden de creación y los envía. Los errores no se propagan a las transacciones de venta/fabricación.

## 4. Flujo de pruebas

1. En Odoo: **Configurador → Ajustes**, configurar o verificar los datos de Evolution API y el WhatsApp de avisos internos.
2. Pulsar **Enviar notificación de prueba**, ingresar un número (p. ej. `0991234567`) y revisar la ficha de `infiniti.notification`: debe quedar `Enviada` con `response_message_id` e `response_status`, y el mensaje aparece en el WhatsApp de destino.
3. Confirmar un pedido de venta con cliente que tenga teléfono: el cron crea y envía `order_confirmed` (y `admin_new_order` si hay teléfono interno configurado).
4. Crear/cerrar una orden de fabricación de un mueble configurado: se encolan `production_started` y `production_done`.
5. En **Configurador → Notificaciones → Historial** revisar estados, errores y reintentar con **Enviar ahora**.

## 5. Verificación local y de producción

- Instalación local con `docker compose run --rm --no-deps odoo -d odoo -i infiniti_notifications --stop-after-init` → `19.0.1.1.0`, vistas cargadas, cron activo y 5 plantillas sembradas.
- Pruebas con `unittest.mock` en `odoo shell` (sin envíos reales): `send_custom`, asistente de prueba, normalización de teléfono, encolado y cron; pedido `S00035` de prueba confirmado en local → eventos `order_confirmed` y `admin_new_order` encolados y procesados como `sent` (rollback al terminar, sin dejar datos de prueba).
- En producción, tras desplegar: historial y plantillas visibles en **Configurador → Notificaciones**, cron activo y un envío de prueba real al WhatsApp del propietario desde Odoo con estado `sent` y `response_message_id`.
- El despliegue (`scripts/deploy-vps.sh`) detecta si `infiniti_notifications` está instalado; si no, ejecuta `-i infiniti_notifications -u infiniti_configurator,infiniti_manufacturing`; en actualizaciones posteriores usa `-u` para los tres addons.

## 6. Solución de problemas

- **Estado `Error` con “Evolution API no configurada”:** revisar `EVOLUTION_API_KEY` en `/opt/infiniti-furniti/.env` (y recrear el contenedor `odoo` con `docker compose up -d odoo`) o cargar la API key en **Configurador → Ajustes**.
- **Estado `Omitida`:** el cliente no tiene teléfono/WhatsApp válido o el número no cumple el formato E.164; revisar el número y el prefijo de país.
- **Evolution devuelve `401 Unauthorized`:** la API key ya no coincide con `AUTHENTICATION_API_KEY` del contenedor `evolution-api-oeo1-api-1`.
- **Instancia desconectada:** validar `GET https://evapi.adtr3s.tech/instance/connectionState/Infiniti`; si `state != open`, reconectar escaneando el QR en el manager (`https://evapi.adtr3s.tech/manager`) o revisar el contenedor.
- **Reintentos agotados:** abrir el registro en el historial y pulsar **Enviar ahora** después de corregir la causa (o editar el teléfono si aplica).

## 7. Resumen diario, ubicación del cliente y agenda de entregas (v1.1.0)

### 7.1 Plantillas nuevas

Además de las plantillas existentes se siembran tres nuevas (editables en **Configurador → Notificaciones → Plantillas**, ahora con campo **Canal**: WhatsApp o Correo):

| Código | Canal | Uso |
| --- | --- | --- |
| `delivery_location_request` | WhatsApp | Pide al cliente responder con su ubicación o dirección para coordinar la entrega |
| `daily_orders_summary_whatsapp` | WhatsApp | Resumen diario de pedidos, producción y entregas |
| `daily_orders_summary_email` | Correo | Resumen diario con asunto y cuerpo para correo |

Marcadores adicionales del resumen: `{summary_date}`, `{orders_count}`, `{orders_total}`, `{orders_list}`, `{production_pending}`, `{deliveries_scheduled}`, `{deliveries_pending_location}`. Las plantillas de correo tienen campo `subject` (asunto) y el cuerpo se envía como HTML con saltos de línea.

- **Ajustes → Resumen diario de pedidos:** `daily_summary_enabled`, `daily_summary_whatsapp_to` (vacío = WhatsApp de avisos internos), `daily_summary_email_to` (vacío = correo de empresa / administrador) y botón **Enviar resumen diario ahora**.
- Cron diario **Infiniti: resumen diario de pedidos** (`model._cron_send_daily_summary()`); además crea registros en **Historial** con `channel = whatsapp/email` y su estado.
- **Correo:** requiere servidor SMTP activo en Odoo (**Ajustes → Técnico → Correo saliente**) y un destinatario válido. Si falta SMTP o destinatario, el registro queda con estado `error`/`skipped` y el motivo en `last_error` (no bloquea el envío por WhatsApp).

### 7.2 Solicitud de ubicación y respuesta del cliente

1. En un pedido confirmado (**Ventas → Pedidos**), el bloque **Entrega y ubicación** muestra el estado de entrega y el botón **Solicitar ubicación por WhatsApp**.
2. El botón envía la plantilla `delivery_location_request` (registrada en **Configurador → Notificaciones → Historial**) y marca `infiniti_delivery_location_requested_at`.
3. El cliente responde por WhatsApp:
   - **Ubicación de WhatsApp:** Evolution API envía el evento `MESSAGES_UPSERT` al webhook público de Odoo `POST https://taller.adtr3s.tech/evolution/webhook/<token>`; Odoo extrae `degreesLatitude`, `degreesLongitude`, nombre/dirección, los guarda en el pedido (`infiniti_delivery_location_lat/lng/address/source/received_at`), cambia el estado a **Ubicación recibida** y publica una nota en el chatter con el enlace de Google Maps.
   - **Texto con dirección:** si el pedido tiene una solicitud de ubicación pendiente, el texto recibido se guarda como dirección/referencia (`whatsapp_text`); también acepta el nombre del pedido (`S000123`) en el mensaje para desambiguar.
4. El webhook valida un token secreto generado por Odoo (`infiniti_notifications.webhook_token`, configurable por `EVOLUTION_WEBHOOK_TOKEN`) y **reenvía el payload original a `evolution_forward_webhook_url`** (configurado a la URL existente de n8n) para conservar la automatización previa.
5. En Ajustes, **Configurar webhook en Evolution API** registra la URL pública `https://taller.adtr3s.tech/evolution/webhook/<token>` con evento `MESSAGES_UPSERT` en la instancia `Infiniti`.

### 7.3 Agenda de entregas

- Campos nuevos en `sale.order`: `infiniti_delivery_status` (`not_requested` / `pending_location` / `location_received` / `scheduled`), `infiniti_delivery_scheduled_date`, `infiniti_delivery_scheduled_notes`.
- Menú **Configurador → Entregas**: vista de lista con estado, dirección, fecha de solicitud/recepción y fecha agendada; **vista de calendario** por `infiniti_delivery_scheduled_date` y filtros por estado. La fecha agendada convierte el estado en **Entrega agendada** y aparece en el resumen diario.
- La URL de Google Maps se muestra en el formulario del pedido (`infiniti_delivery_map_url`) cuando hay coordenadas.

### 7.4 Verificación

- Local: 8 plantillas sembradas (5 previas + 3 nuevas), vistas y vista calendario cargadas sin errores, solicitud de ubicación `sent`, webhook de ubicación y texto actualizando lat/lng/dirección/estado, agenda `scheduled` con URL de mapa y resumen diario generando log WhatsApp `sent` y log correo controlado (sin SMTP local: `error` explicando falta de servidor).
- Producción: migración `19.0.1.1.0`, webhook configurado en Evolution API y verificado, resumen diario de prueba enviado por WhatsApp al número interno, y prueba de procesamiento de webhook (ubicación + agenda) con rollback de datos de prueba.
### 7.5 Corrección LID de WhatsApp (v1.1.1)

WhatsApp puede enviar mensajes con `remoteJid` en formato LID (`<id>@lid`) y el número real en `key.remoteJidAlt` (`5939...@s.whatsapp.net`). El procesador del webhook ahora prioriza `remoteJidAlt`/`participantAlt` y solo cae a `remoteJid` si no es LID; `participant`/`sender` se usan como respaldo. Si la ubicación llega de un número sin pedido confirmado asociado, se registra en **Configurador → Notificaciones → Historial** con evento **Ubicación recibida sin pedido asociado** (`delivery_location_unmatched`, estado `skipped`) con teléfono, coordenadas y enlace de mapa, sin sobreescribir pedidos de otros clientes.