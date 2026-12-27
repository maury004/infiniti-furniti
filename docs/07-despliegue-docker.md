# 07 — Despliegue e integración con Docker


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2 / infiniti_notifications 1.1.1):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

Esta guía cubre dos escenarios:

1. **Integración local completa con Docker Compose** (PostgreSQL + Odoo 19 + BFF + Nginx/SPA) para pruebas.
2. **Producción self-hosted**: publicar el configurador junto a tu Odoo existente en el mismo origen (`https://www.<dominio>/configurador/`).

## Arquitectura de contenedores (integración)

```text
Navegador :8080
  └─ web (Nginx, Dockerfile.web)
       ├─ /configurador/      SPA estática (Vite build, base /configurador/)
       ├─ /api/*              ──► server:3000 (BFF Hono)
       ├─ /infiniti/*         403 (bloqueado desde el exterior)
       └─ /, /websocket      ──► odoo:8069
                                   ├─ website_sale (carrito, checkout, impuestos)
                                   ├─ stock + mrp + hr + sale_management (fabricación)
                                   ├─ addon infiniti_configurator (catálogo y carrito)
                                   ├─ addon infiniti_manufacturing (variantes/BOM, despiece, centros, workorders)
                                   └─ addon infiniti_notifications (WhatsApp vía Evolution API; cron y cola)
 server (Dockerfile.server) ──► http://odoo:8069/infiniti/api/v1/* con X-Configurator-Token
                                   └─ db (PostgreSQL 16)
```

- El **token del addon** (`INFINITI_API_TOKEN` = `ODOO_ADDON_TOKEN`) solo vive en el servidor.
- El **navegador** nunca llama a Odoo: la cookie `session_id` viaja al BFF en `/api/v1/cart` y este la reenvía al addon para usar el mismo carrito de la sesión web.
- El addon guarda el token en `ir.config_parameter` (`infiniti_configurator.api_token`) durante la instalación (`post_init_hook`).

## 1. Integración local con Docker Compose

Requisitos: Docker Engine/Desktop con Compose v2 y el daemon en ejecución.

```bash
cp .env.example .env
# Edita .env: POSTGRES_PASSWORD, INFINITI_API_TOKEN (>= 32 caracteres) y ALLOWED_ORIGINS
docker compose up -d --build
```

- Configurador: <http://localhost:8080/configurador/>
- Odoo Website / admin: <http://localhost:8080/> (admin por defecto del entorno de pruebas: `admin` / `admin`). El menú **Configurador** de Odoo solo es visible para administradores (`base.group_system`); los clientes de la tienda no lo ven.
- Health del BFF: <http://localhost:8080/api/health> → `{"ok":true}`
- Catálogo desde Odoo: <http://localhost:8080/api/v1/catalog>
- Tema visual desde Odoo: <http://localhost:8080/api/v1/theme>

La primera vez Odoo tarda en inicializar; el arranque ejecuta:

```bash
odoo -d odoo -i website_sale,infiniti_configurator,infiniti_manufacturing,infiniti_notifications --without-demo --proxy-mode
```

El hook de instalación siembra:

- 5 tipos de material (`infiniti.material.type`): `melamine`, `textured_melamine`, `plywood`, `mdf_lacquered`, `solid_wood`
- 7 colores de material (`infiniti.material.color`): `white` `#F2EFE8`, `oak` `#B88A5A`, `graphite` `#5B5F66`, `grey` `#C9C7C1`, `antracite` `#3A3D42`, `birch` `#D9B77C`, `solid_oak` `#9C6B3F`
- 2 arquetipos (`infiniti.archetype`): `under_stairs_cabinet` (◺ `sloped_cabinet`) y `custom_bench` (▭ `flat_bench`), con valores recomendados, límites, materiales/herraje recomendados, **fee fijo de fabricación** `fabrication_fee_fixed = 10,00` (moneda empresa) **divisiones verticales por división horizontal** recomendadas `1` (límites `0`–`6`) y **respaldo trasero** requerido con material `mel-white-18`, espesor específico `3 mm` y `website_price` (464,49 / 264,88 USD)
- 7 materiales (precio/m² · tablero · canto por defecto), enlazados a su tipo y color normalizados:
  - `mel-white-18` (28,00 · 2400×3050 mm · `pvc-white-22`), `mel-oak-18` (39,00 · 2400×3050 mm · `pvc-oak-22`), `mel-graphite-18` (34,00 · 2070×2800 mm · `abs-graphite-22`)
  - `lac-grey-19` (54,00, MDF lacado · 2070×2800 mm · `pvc-white-22`), `tex-antracite-18` (33,00, melamina texturizada · 2070×2800 mm · `abs-graphite-22`)
  - `ply-birch-18` (52,00, contrachapado · 1220×2440 mm · `pvc-oak-22`), `solid-oak-20` (96,00, madera maciza · 1220×2440 mm · `pvc-oak-22`)
- 15 variantes de tablero (`infiniti.board.size`) repartidas entre los 7 materiales, con lote/procedencia y `cost_per_board=0` (usar el precio/m² del material): `mel-white-18` tiene 2400×3050, 2070×2800 y 1220×2440; `mel-oak-18`, `mel-graphite-18`, `lac-grey-19` y `tex-antracite-18` tienen 2 variantes cada uno; `ply-birch-18` (1220×2440 y 1525×2440) y `solid-oak-20` (1220×2440 y 2070×2800) completan las 15
- 3 tipos de canto: `pvc-white-22` (PVC blanco 22 mm, 2,50/m), `pvc-oak-22` (PVC roble 22 mm, 3,20/m) y `abs-graphite-22` (ABS grafito 22 mm, 3,80/m)
- 2 herrajes: `kit-drawer-premium` (25,00, 1,2 kg), `kit-drawer-basic` (12,50, 0,9 kg)
- Producto configurable `INFINITI-CUSTOM-FURNITURE` (servicio, vendible online)
- Ajustes `infiniti.settings`: tablero por defecto 2400×3050 mm (fallback si un material no tiene variantes de tablero ni `board_width_mm`/`board_height_mm`), kerf 4 mm, retazo mínimo 150×150 mm, margen 30 %, canto global 2,5/m (fallback si el material no tiene canto), **moneda de la empresa**
- Token de API del addon
- **Fabricación (`infiniti_manufacturing`):** productos de inventario `INF-MAT-*` (m²), `INF-EDGE-*` (m) e `INF-HW-*` (ud) vinculados a los materiales/cantos/herrajes; 6 centros de trabajo (`WC-MELAMINA`, `WC-MDF`, `WC-MADERA`, `WC-METAL`, `WC-ENSAMBLAJE`, `WC-ACABADOS`) con **tarifas/hora semilla** (12, 14, 16, 18, 15 y 13 USD/h) y duraciones por tipo (30/30/40/35/45 min) + ensamblaje 45 min y acabados 30 min; mapeo inicial tipo de material → centro/operación; ruta MTO activada; plantilla **Mueble configurado (fabricación)** + atributo **Configuración**; grupos **Responsable de producción** y **Operario de taller**.
- **Sitio web (`infiniti_configurator` v1.12.0):** páginas Inicio, Fábrica, Muebles a medida, Guías, Contacto y legales; menú **Inicio · Fábrica · Muebles a medida · Tienda · Guías · Contacto · Configurar mi mueble**; 5 categorías y 8 productos de ejemplo publicados (`ORG-CAJA-PLEG-30-GRIS`, `ORG-CAJA-PLEG-30-20-BEIGE`, `ORG-CAJA-PLEG-TAPA-40`, `ORG-CESTO-PLEG-40`, `ORG-SET-3-CAJAS-30`, `ORG-CAJON-MOD-5`, `HER-CORR-TEL-45`, `INS-TAB-MEL-18`) con imagen, ficha, SEO, precio de ejemplo y 25 ud iniciales en stock; páginas, ficha de producto y pie construidos con componentes/snippets del theme Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc`, `bg-o-color-*`, `s_website_form`) y plantillas de enlaces en `views/website_templates.xml`. Además se publica un producto configurable por arquetipo activo (`INF-ARCH-<CODE>`, categoría **Muebles a medida**, p. ej. `INF-ARCH-UNDER_STAIRS_CABINET` 464,49 USD y `INF-ARCH-CUSTOM_BENCH` 264,88 USD), con ficha que muestra **Configurar este arquetipo** y oculta el carrito directo.
- **Notificaciones WhatsApp y correo (`infiniti_notifications` v1.1.1):** 8 plantillas semilla (`order_confirmed`, `production_started`, `production_done`, `admin_new_order`, `delivery_location_request`, `daily_orders_summary_whatsapp`, `daily_orders_summary_email`, `custom`), cron cada minuto para la cola `infiniti.notification`, cron diario de resumen de pedidos, menú **Configurador → Notificaciones** (Historial con canal WhatsApp/correo y Plantillas con asunto) y **Enviar notificación de prueba**, **Configurar webhook en Evolution API** y **Enviar resumen diario ahora** en **Configurador → Ajustes**. Webhook público `POST /evolution/webhook/<token>` para respuestas de ubicación del cliente con reenvío a n8n; campos y vista **Configurador → Entregas** (lista y calendario) para agendar entregas. Lee `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `EVOLUTION_NOTIFICATIONS_ENABLED`, `EVOLUTION_WEBHOOK_BASE_URL`, `EVOLUTION_FORWARD_WEBHOOK_URL` y `EVOLUTION_WEBHOOK_TOKEN` del entorno de Odoo o de Ajustes. El correo requiere SMTP configurado en Odoo. Ver [`docs/13-notificaciones-whatsapp.md`](./13-notificaciones-whatsapp.md).

> **Moneda e impuestos:** los importes de la semilla se interpretan en la moneda de la empresa (`res.company.currency_id`). Una base de datos nueva de Odoo 19 usa **USD** y el impuesto de venta por defecto (**15 %**). Para facturar en otra moneda (p. ej. EUR) o con otro tipo de IVA, cámbialo antes de vender en **Ajustes → Empresa / Contabilidad → Monedas** e **Impuestos**, y sincroniza `infiniti.settings.currency_id` y el impuesto del producto configurable en **Configurador → Ajustes**. El navegador no fija la moneda: siempre muestra la que devuelve `/api/v1/catalog` desde Odoo.

### Verificación rápida

```bash
docker compose ps
curl http://localhost:8080/api/health
curl http://localhost:8080/api/v1/catalog
docker compose logs -f odoo server web
```

Prueba de compra: abre `/configurador/`, pulsa **Añadir al carrito** y comprueba que se crea una línea en el pedido del carrito y que el enlace **Ver carrito →** lleva a `/shop/cart`. En Odoo, el menú **Configurador → Configuraciones** muestra la configuración con su `config_uuid` (igual a la `Idempotency-Key`).

### Cambiar el token después de la instalación

El token queda persistido en `ir.config_parameter`. Si cambias `INFINITI_API_TOKEN` en `.env`:

```bash
docker compose exec odoo odoo shell -d odoo --no-http <<'PY'
env["ir.config_parameter"].sudo().set_param("infiniti_configurator.api_token", "NUEVO_TOKEN")
env.cr.commit()
PY
docker compose up -d server
```

La imagen de Odoo se ha verificado contra `odoo:19.0` real. Notas de compatibilidad con Odoo 19:

- `--proxy-mode` es un flag sin valor (no `--proxy-mode=True`); `--without-demo` tampoco admite `=all`.
- El manifiesto del addon usa booleanos Python (`True`/`False`) e incluye `author`.
- `_sql_constraints` ya no se soporta: las restricciones se declaran con atributos `models.Constraint(...)` cuyo nombre empieza por `_` (`_code_uniq`, `_config_uuid_uniq`).

### Actualizar los addons tras un cambio de código

```bash
docker compose stop odoo
docker compose run --rm --no-deps odoo -d odoo -u infiniti_configurator,infiniti_manufacturing,infiniti_notifications --stop-after-init
docker compose up -d odoo
docker compose up -d --build server web
```

- En una base existente que aún no tenga `infiniti_manufacturing`, instálalo con `-i infiniti_manufacturing` (y `-u infiniti_configurator` si cambió el controlador de carrito); después reinicia Odoo.
- Si la base aún no tiene `infiniti_notifications`, instálalo con `docker compose run --rm --no-deps odoo -d odoo -i infiniti_notifications -u infiniti_configurator,infiniti_manufacturing --stop-after-init` (el script de despliegue del VPS lo detecta y hace la instalación automáticamente). El `post_init_hook` siembra las 5 plantillas sin pisar ediciones existentes.
- El `post_init_hook` de `infiniti_manufacturing` crea de forma idempotente los productos de inventario, centros de trabajo, mapeo inicial de tipos de material, rutas y plantilla de fabricación sin pisar ediciones existentes.
- `docker compose up -d --build server web` es necesario para que el BFF envíe `manufacturingSnapshot` en `POST /api/v1/cart`.

El `-i` de `docker-compose.yml` solo actúa al crear la base de datos; con la base ya creada hay que ejecutar `-u` para aplicar cambios del addon. Las migraciones versionadas (p. ej. `migrations/19.0.1.1.0/post-migrate.py` para los materiales nuevos, `migrations/19.0.1.2.0/post-migrate.py` para cantos y tamaños de tablero de la semilla, `migrations/19.0.1.4.0/post-migrate.py` para las variantes `infiniti.board.size`, `migrations/19.0.1.5.0/post-migrate.py` para tipos, colores y arquetipos, `migrations/19.0.1.7.0/post-migrate.py` para fee fijo y contenido web, `migrations/19.0.1.8.0/post-migrate.py` para divisiones verticales por división horizontal y `migrations/19.0.1.9.0/post-migrate.py` para regenerar el contenido web con los componentes del theme `migrations/19.0.1.10.0/post-migrate.py` para respaldo de arquetipos y productos de tienda `migrations/19.0.1.11.0/post-migrate.py` para puertas y actualización de precios de referencia y `migrations/19.0.1.12.0/post-migrate.py` para sentido de apertura de puertas) se ejecutan automáticamente al subir la versión del manifiesto y no pisan ediciones existentes; en `infiniti_manufacturing`, `migrations/19.0.1.1.0/post-migrate.py` completa las tarifas/hora de centros semilla. En bases existentes, el cambio de `infiniti.material.material_type` de `Selection` a `Char` (código heredado sincronizado con `material_type_id`) se aplica con el `-u` del addon.

Cada material define en Odoo su tipo (`material_type_id` y código heredado `material_type`), color (`color_id` y `color_hex` PBR validado como `#RRGGBB`), rugosidad/metalizado, `texture_url` opcional, sus tamaños/lotes de tablero (`boardSizes[]`) con respaldo en `board_width_mm`/`board_height_mm` y canto por defecto (`default_edge_band_id`). El catálogo expone `typeLabel`, `colorId`/`colorLabel`, `hasTexture`, `boardSizes[]`, `boardWidthMm`/`boardHeightMm` efectivos y `defaultEdgeBandId`, además de `materialTypes[]`, `colors[]` y `archetypes[]`; cambiar estos valores en Odoo se refleja en el configurador al recargar (o al expirar la caché de 5 s del BFF), sin recompilar la SPA.

### Notificaciones WhatsApp en Odoo (Evolution API)

- **Configuración:** en `.env` del VPS/local se definen `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE` y `EVOLUTION_NOTIFICATIONS_ENABLED` (también se pueden cargar URL/instancia/API key en **Configurador → Ajustes → Notificaciones WhatsApp**; la API key del entorno es la recomendada en producción).
- **Flujo:** al confirmar un pedido se encolan `order_confirmed` (cliente) y `admin_new_order` (si hay `admin_notification_phone`); al crear la orden de fabricación vinculada a una configuración se encola `production_started`; al finalizarla (`button_mark_done`) se encola `production_done`. El cron **Infiniti: procesar notificaciones WhatsApp** corre cada minuto y envía los pendientes/reintentos (máximo 3 intentos) contra `POST /message/sendText/{instance}` de Evolution API.
- **Administración:** **Configurador → Notificaciones → Historial** (estado, teléfono, pedido/MO, error, botón **Enviar ahora**) y **Plantillas** (cuerpo editable con marcadores `{customer_name}`, `{order_name}`, `{product_name}`, `{order_total}`, `{phone}`, `{company_name}`, `{production_name}`). Botón **Enviar notificación de prueba** en Ajustes.
- **Seguridad:** modelos y menús solo para `base.group_system`; la API key no se expone al catálogo público ni a la SPA.
- **Guía completa y validación del VPS:** [`docs/13-notificaciones-whatsapp.md`](./13-notificaciones-whatsapp.md).

### Fabricación bajo demanda en Odoo (FIX-008 a FIX-016)

Guía paso a paso con 9 capturas reales: [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) (capturas regenerables con `npm run docs:screenshots:fabricacion`).

- **Productos de inventario:** `Configurador → Catálogo → Materiales/Cantos/Herrajes` muestran la columna **Producto de inventario**; los productos `INF-MAT-*` (m²), `INF-EDGE-*` (m) e `INF-HW-*` (ud) son almacenables y su `standard_price` se sincroniza al cambiar el precio del catálogo.
- **Centros y mapeo:** `Manufacturing → Configuration → Work Centers` contiene los 6 centros semilla; en `Configurador → Catálogo → Tipos de material` el bloque **Fabricación** define centro, operación y duración; `Configurador → Ajustes → Fabricación` configura la plantilla de mueble configurado, el atributo de configuración y los centros/duraciones de Ensamblaje y Acabados.
- **Flujo:** añadir al carrito → confirmar pedido → MO automática por ruta MTO + Fabricar → despiece PDF adjunto (documento inmutable con hash) → planificar → asignar empleado → iniciar/finalizar operaciones → **Producir** (consume BOM, ingresa terminado y crea retazos) → entrega del pedido.
- **Seguridad:** catálogo y ajustes siguen solo para `base.group_system`; los grupos **Responsable de producción** y **Operario de taller** dan acceso a la operación de fabricación, workorders, despieces históricos y empleados sin exponer el configurador comercial. Se asume una empresa/almacén por base.

### Arquetipos, tipos de material y colores en Odoo (solo administradores)

Guía paso a paso con capturas reales del menú **Configurador**: [`docs/guias/guia-administracion-catalogo-odoo.md`](./guias/guia-administracion-catalogo-odoo.md) (capturas regenerables con `npm run docs:screenshots:odoo`).

El módulo **Configurador** es interno y exclusivo de administradores (`base.group_system`): sus 10 accesos de modelo (materiales, tipos, colores, arquetipos, tamaños de tablero, cantos, herrajes, ajustes, configuraciones y retazos) y todos sus menús están restringidos a ese grupo. No existen accesos `*_sales`; un usuario interno no administrador no ve el menú **Configurador** en `/web/webclient/load_menus` ni puede leer esos modelos.

- **Configurador → Arquetipos** (`infiniti.archetype`): alta/edición de arquetipos con nombre, código único (`^[a-z0-9][a-z0-9_]*$`), icono, geometría (`sloped_cabinet` o `flat_bench`), activo, descripción, valores recomendados (ancho, fondo, alturas, maletero, repisas, cajones, holgura), límites mínimos/máximos, tipos de material y colores permitidos (M2M; vacío = todos) y material principal/secundario y herraje recomendados. Odoo rechaza límites no positivos o con mínimo > máximo, recomendados fuera de rango, arquetipos rectos con alturas recomendadas distintas y materiales recomendados de tipo/color no permitido.
- **Configurador → Catálogo → Tipos de material** (`infiniti.material.type`): nombre, código único, orden, descripción y activo. Renombrar el código sincroniza `material_type` en sus materiales.
- **Configurador → Catálogo → Colores de material** (`infiniti.material.color`): nombre, código único, orden, color `#RRGGBB` validado y activo. Cambiar el hexadecimal propaga el color PBR (`color_hex`) a todos sus materiales.
- **Efecto en el configurador:** las tarjetas de arquetipo, sus límites, recomendados y restricciones de materiales se leen de `/api/v1/catalog`; los tipos y colores se usan para etiquetas, filtrado y validación. Un arquetipo activo nuevo aparece en el asistente cuando el BFF refresca el catálogo (TTL `CATALOG_CACHE_TTL_MS`, 5 s por defecto); uno inactivo o eliminado deja de listarse y los estados persistidos/importados se normalizan al arquetipo activo. Si un catálogo antiguo no trae arquetipos/tipos/colores, el core aplica los fallbacks integrados.

### Tamaños de tablero y tipos de canto en Odoo

- **Configurador → Catálogo → Tamaños de tablero** (`infiniti.board.size`): alta/edición de variantes por material con nombre, código único, material, ancho y alto (mm, mínimo 100), lote/procedencia, coste por tablero (0 = usar el precio/m² del material; nunca negativo), orden y activo. También se editan en la pestaña **Tamaños de tablero** del formulario del material.
- **Configurador → Materiales**: `board_width_mm` y `board_height_mm` quedan como tablero de respaldo (mm; `0` usa el tablero por defecto de Ajustes; si se informa, mínimo 100 mm) y se asigna `default_edge_band_id`. El formulario agrupa estos campos en **Tablero y canto**.
- **Configurador → Cantos**: alta/edición de tipos de canto con código único, color `#RRGGBB`, espesor (mm) y precio por metro; el color inválido o un precio/espesor negativo se rechazan.
- **Efecto en el configurador**: el optimizador recibe todas las variantes del material (con coste por tablero explícito o derivado de `price/m² × área`), evalúa cada variante como tablero fijo y un modo dinámico que combina la variante más económica que quepa en cada pieza, y elige por menor coste de tableros nuevos, menor desperdicio, menos tableros, menos hojas y menos retazos devueltos. Sobre cada modo evalúa 112 estrategias deterministas (ordenaciones, heurísticas de colocación y reglas de corte) y aplica una búsqueda local determinista respetando kerf, veta y retazos. El BOM cobra los cantos de cada pieza al precio del metro de su tipo (con el canto del material como asignación por defecto y el precio global de Ajustes como último fallback). El visor 2D resume aprovechamiento/desperdicio, muestra en cada hoja dimensiones + variante/lote elegido y lista componentes, medidas, cantidad, material, veta, canto y bordes canteados; el paso de materiales lista los tamaños disponibles de cada material.

### Tema del Website de Odoo

**Tema de marca Infiniti Furniti (v1.22.0):** el addon aplica automáticamente el tema basado en `DESIGN.md` mediante `brand_theme.py` (`ensure_infiniti_theme`, migración `19.0.1.22.0` y botón **Aplicar tema Infiniti Furniti** en **Configurador → Ajustes**):
- Paleta: `o-color-1` `#126080` (botones/enlaces accesibles), `o-color-2` `#2FA7D8` (acento), `o-color-3` `#EAF7FC` (secciones suaves), `o-color-4` `#FFFFFF`, `o-color-5` `#304852`; `body` `#F7F9FA`; semánticos éxito `#207A57`, aviso `#9A6500`, error `#B42332`, info `#126080`.
- Combinaciones `o_cc1..5` con blanco, azul hielo y azul profundo; hero/CTA en `#126080` con botón blanco.
- Tipografías **Manrope** (títulos) e **Inter** (cuerpo/interfaz); Manrope se descarga y aloja en Odoo (`google-local-fonts`).
- Logo `docs/logo/logo.png` cargado en `website.logo` y `res.company.logo`; nombre de empresa/web actualizado a **Infiniti Furniti** si conservaba el valor por defecto.
- SCSS de marca en `user_custom_rules.scss`: tokens CSS, botones `#126080` con texto blanco, foco `#B6E7F7`, tarjetas con radio 16 px y borde `#DCE5E9`, fondo `#F7F9FA`.
- El configurador SPA hereda colores y fuentes mediante `GET /api/v1/theme` (corregido el parser de `--headings-font` para aceptar comillas simples de Odoo y exponer Manrope).

El configurador adopta automáticamente la paleta y tipografía del **Website activo** de Odoo (addon `infiniti_configurator` v1.12.0):

- **Cambiar el tema en Odoo:** edita los colores/fuentes del Website en Odoo (personalización del tema del sitio) o cambia la paleta activa; Odoo recompila `web.assets_frontend`. El addon lee las variables `--o-color-1..5`, `--body-color`, `--body-bg`, `--menu`, `--footer`, `--danger`, `--warning`, `--success`, `--info`, fuentes y `--headings-font` de ese bundle y expone `GET /infiniti/api/v1/theme` con `version: "odoo-theme-<sha1 12>"`.
- **Recargar sin rebuild:** el BFF sirve `GET /api/v1/theme` (caché de `CATALOG_CACHE_TTL_MS`, 5 s por defecto) y la SPA aplica las variables CSS al cargar. No hace falta reconstruir ni redesplegar `web`/`server`; basta recargar `/configurador/` cuando expire la caché del BFF.
- **Fallback seguro:** si Odoo no responde o devuelve un tema inválido, el BFF responde `DEFAULT_THEME` (Odoo 19 por defecto: `#714B67`, `#F0CDA8`, fondos `#F6F5F4`/`#FFFFFF`, `Inter`/`Inter Tight`) y el configurador sigue operativo. La UI deriva con `buildThemeTokens` todos los tokens con contraste WCAG AA.
- **Nota de desarrollo:** si modificas la personalización SCSS de Odoo desde una shell externa (fuera del proceso servidor de Odoo), reinicia el contenedor `odoo` para que se invalide su caché de assets en memoria; hecho desde el editor/administración de Odoo el cambio se aplica en el propio proceso.

## 2. Producción self-hosted (Odoo existente)

El configurador es una app independiente; en producción puedes mantener tu instancia Odoo y publicar la SPA + BFF en el mismo dominio para compartir cookies (`session_id`) y evitar CORS.

### 2.1. Instalar el addon en tu Odoo

1. Copia `odoo/addons/infiniti_configurator` a una carpeta incluida en `addons_path` de tu Odoo (o móntala como volumen).
2. Define `INFINITI_API_TOKEN` en el entorno de Odoo **antes** de instalar el módulo (el hook lo lee de `os.environ`; si no existe, usa `dev-token`, que no debe usarse en producción).
3. Instala el módulo: Ajustes → Aplicaciones → actualizar lista → **Infiniti Configurator**, o `odoo -d <db> -i infiniti_configurator --stop-after-init`.
4. Revisa en **Configurador → Ajustes** la moneda, el producto configurable, la web del carrito y los precios/márgenes.

> **Versión de Odoo:** el addon está escrito y verificado para Odoo 19 (`<list>` en vistas, `post_init_hook(env)`, `models.Constraint`, carrito web vía `request.cart` / `request.website._create_cart()`). Si tu instancia es 16/17/18, revisa vistas (`<tree>`), constraints, firma de `post_init_hook` y la API del carrito antes de instalar. La imagen Docker de integración se fija con `ODOO_IMAGE` (por defecto `odoo:19.0`).

### 2.2. Publicar BFF + SPA en el mismo origen que Odoo

Opción A — construir las imágenes propias y reutilizar `docker/nginx.conf` como proxy delante de tu Odoo:

```bash
cp .env.example .env
# En .env:
#   HTTP_PORT=8080 (o el que uses delante de TLS)
#   INFINITI_API_TOKEN=<mismo token que en Odoo>
#   ALLOWED_ORIGINS=https://www.<dominio>
docker compose up -d --build server web
```

Ajusta en el servicio `server` la variable `ODOO_INTERNAL_URL` para apuntar a tu Odoo real (por ejemplo `http://odoo:8069` si comparte red Docker, o `http://host.docker.internal:8069`). El servicio `web` de `docker-compose.yml` usa `docker/nginx.conf`, que asume los hosts `odoo` y `server`; si tu Odoo no se llama `odoo` en la red, cambia el `proxy_pass` o añade un alias de red.

Opción B — integrar `docker/nginx.conf` en tu proxy Nginx/Traefik existente:

- `/configurador/` → estáticos de `dist/web` con fallback a `index.html`
- `/api/` → BFF (`server:3000`)
- `/infiniti/` → **403** (el addon solo debe ser accesible desde el BFF por la red interna)
- `/websocket` y `/` → Odoo

TLS, HSTS y rate limiting deben configurarse en el proxy de borde. `docker/nginx.conf` conserva la cabecera entrante `X-Forwarded-Proto` cuando hay un proxy TLS delante (Caddy, Nginx o Cloudflare), para que Odoo genere URLs `https://` correctas con `--proxy-mode`.

### 2.2.1. VPS con TLS y Caddy (Hostinger u otro proveedor)

1. Instala Docker y Caddy en Ubuntu 22.04/24.04:
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker "$USER" && newgrp docker
   sudo apt update && sudo apt install -y git caddy
   ```
2. Clona el repositorio y crea `.env` con secretos propios. En producción publica el proxy del compose solo en loopback para que el único acceso público sea Caddy:
   ```bash
   git clone https://github.com/maury004/infiniti-furniti.git
   cd infiniti-furniti
   cat > .env <<EOF
   HTTP_PORT=127.0.0.1:8080
   ODOO_IMAGE=odoo:19.0
   ODOO_DB=odoo
   POSTGRES_DB=odoo
   POSTGRES_USER=odoo
   POSTGRES_PASSWORD=$(openssl rand -hex 24)
   INFINITI_API_TOKEN=$(openssl rand -hex 32)
   ALLOWED_ORIGINS=https://tudominio.com
   EOF
   chmod 600 .env
   ```
3. Levanta el stack: `docker compose up -d --build`. La primera vez instala `website_sale,infiniti_configurator,infiniti_manufacturing` y tarda unos minutos.
4. Configura DNS (`A` de `@` y `www` al IP del VPS), abre puertos `22/80/443` en el firewall y publica Caddy con TLS automático:
   ```caddyfile
   www.tudominio.com {
       redir https://tudominio.com{uri} permanent
   }
   tudominio.com {
       encode zstd gzip
       reverse_proxy 127.0.0.1:8080
   }
   ```
   `sudo systemctl enable --now caddy && sudo systemctl reload caddy`.
5. Verifica `curl https://tudominio.com/api/health`, abre `https://tudominio.com/configurador/` y cambia de inmediato la contraseña inicial de Odoo (`admin`/`admin` en el entorno de integración).
6. Para actualizar: `git pull`, `docker compose stop odoo`, `docker compose run --rm --no-deps odoo -d odoo -u infiniti_configurator,infiniti_manufacturing --stop-after-init`, `docker compose up -d --build server web odoo`.

Backups recomendados: `pg_dump` de PostgreSQL y copia del volumen `odoo-data` (`/var/lib/odoo`), además de instantáneas del VPS.

### 2.2.2. Despliegue automatizado con GitHub Actions y aprobación manual

El repositorio incluye `.github/workflows/ci.yml` (PR), `.github/workflows/deploy.yml` (push a `main`/manual) y `scripts/deploy-vps.sh`. El job `deploy` usa el entorno `production` con revisor obligatorio y rama permitida `main`, por lo que todo despliegue queda pendiente hasta **Review deployments → Approve**. Tras la aprobación se conecta por SSH con una clave de despliegue restringida por forced command al script del VPS, despliega el SHA exacto aprobado, actualiza addons Odoo solo si cambiaron y valida health checks. Guía completa, secretos y rotación: [`12-github-actions-despliegue.md`](./12-github-actions-despliegue.md).

### 2.3. Variables de entorno

| Variable | Servicio | Descripción |
| --- | --- | --- |
| `HTTP_PORT` | `web` | Puerto público del proxy en integración (por defecto `8080`). |
| `ODOO_IMAGE` | `odoo` | Imagen de Odoo (por defecto `odoo:19.0`). |
| `ODOO_DB` | `odoo` | Nombre de la base de datos (por defecto `odoo`). |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `db`, `odoo` | Credenciales de PostgreSQL del entorno de integración. |
| `INFINITI_API_TOKEN` | `odoo`, `server` | Token compartido del addon y del BFF. Largo y aleatorio en producción. |
| `ODOO_INTERNAL_URL` | `server` | URL interna de Odoo (por defecto `http://localhost:8069` en local; `http://odoo:8069` en Compose). |
| `ODOO_ADDON_TOKEN` | `server` | Token que envía el BFF al addon (`X-Configurator-Token`). |
| `ALLOWED_ORIGINS` | `server` | Orígenes del navegador permitidos en `POST /api/v1/cart`, separados por comas (esquema + host + puerto). |
| `CATALOG_CACHE_TTL_MS` | `server` | Caché del catálogo y del tema en el BFF (por defecto `5000`). |
| `REQUEST_TIMEOUT_MS` | `server` | Timeout de llamadas del BFF a Odoo (por defecto `8000`). |
| `VITE_API_BASE_URL` | build web | Base de la API en el navegador (por defecto `/api`). |

### 2.4. Flujo de compra en producción

1. El navegador carga `/configurador/` y pide `GET /api/v1/catalog` y `GET /api/v1/theme` en paralelo.
2. El BFF consulta el addon (`GET /infiniti/api/v1/catalog` y `GET /infiniti/api/v1/theme`) con el token y cachea ambos con el TTL configurado; aplica fallback `DEFAULT_THEME` si el tema falla.
3. Al pulsar **Añadir al carrito**, el navegador envía `POST /api/v1/cart` con el estado JSON (`schemaVersion: "3.0.0"`; los estados `2.0.0` se migran automáticamente) y `Idempotency-Key`.
4. El BFF revalida la configuración, recalcula geometría, BOM, peso y precio con `src/core`, y llama al addon reenviando cookie y cabeceras de host/proto.
5. El addon prepara el contexto de sesión de `website_sale` (`request.website`, `request.pricelist`, `request.fiscal_position` con `_get_and_cache_current_*` y `request.cart or website._create_cart()`), crea `infiniti.configuration` (idempotente por `config_uuid`) y la línea de pedido con el precio autoritativo; sincroniza `website_sale_cart_quantity` en la sesión para que `/shop/cart` muestre la cantidad. Odoo aplica impuestos, pago y factura.
6. El BFF devuelve `cartUrl` (`/shop/cart`) y la UI muestra el enlace **Ver carrito →**.

### 2.5. Checklist de producción

- [ ] `INFINITI_API_TOKEN` largo, aleatorio, fuera del repositorio y rotado si se filtra.
- [ ] `/infiniti/` bloqueado en el proxy público (solo accesible desde el BFF).
- [ ] `ALLOWED_ORIGINS` con el dominio real (`https://www.<dominio>`), TLS activo.
- [ ] `ODOO_INTERNAL_URL` apunta a Odoo por red privada (no expuesto directamente si no hace falta).
- [ ] Copias de seguridad de PostgreSQL y filestore de Odoo (`/var/lib/odoo`).
- [ ] Revisar `infiniti.settings` (moneda, producto, web del carrito, precios) y los arquetipos/tipos/colores del catálogo tras instalar; el menú **Configurador** solo debe ser accesible a administradores (`base.group_system`).
- [ ] Revisar el fee fijo por arquetipo (`fabrication_fee_fixed`) y las tarifas/hora de centros en **Fabricación → Configuración → Centros de trabajo**; el configurador lee `?arquetipo=<code>` y enlaza a Inicio/Muebles a medida/Tienda.
- [ ] Revisar páginas, productos, precios, stock y textos legales de ejemplo en Odoo Website/eCommerce antes de publicar en producción (ver `docs/11-contenido-sitio-web-odoo.md`); las fichas de producto enlazan a `/configurador/` y a cada configurador por arquetipo.
- [ ] Configurar `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE` y `EVOLUTION_NOTIFICATIONS_ENABLED` en `/opt/infiniti-furniti/.env`; probar **Enviar notificación de prueba** y revisar **Configurador → Notificaciones → Historial** (ver `docs/13-notificaciones-whatsapp.md`).
- [ ] Revisar el tema de marca en `https://taller.adtr3s.tech/` y completar los datos de empresa en `docs/14-datos-configuracion-empresa-infiniti.md` (razón social, RUC/RIF, dirección, impuestos, SMTP, correo del resumen diario, políticas legales, usuarios).
- [ ] Añadir rate limiting al proxy para `/api/v1/cart`.

## 3. Estado de verificación en este entorno

Integración ejecutada y verificada el 2026-12-21 con `docker compose up -d --build` (imágenes `odoo:19.0`, `postgres:16-alpine`, BFF y Nginx construidos):

- Contenedores activos: `db` (healthy), `odoo`, `server`, `web` (`0.0.0.0:8080->80`). El addon `infiniti_configurator` quedó instalado en Odoo 19 y se actualizó con `-u` tras los ajustes de compatibilidad.
- Endpoints comprobados en `http://localhost:8080`:
  - `GET /configurador/` → 200 (SPA con escena 3D, 2 tableros en despiece y precio `278,01 US$`).
  - `GET /api/health` → `{"ok":true}`; `GET /api/v1/catalog` → 200 con catálogo procedente de Odoo (moneda USD, producto `[INFINITI-CUSTOM-FURNITURE] Mueble a medida (Configurador)`, `taxIds:[1]`).
  - `GET /web/login` → 200 (login `admin`/`admin` correcto); `GET /shop/cart` → 200.
  - `GET /infiniti/api/v1/health` desde el exterior → **403** (bloqueado por Nginx).
- Flujo real **Añadir al carrito**: la UI mostró “Añadido al carrito · Pedido S00001 · Ver carrito →”. En PostgreSQL: `sale_order` `id=1`, `name=S00001`, `state=draft`; `amount_untaxed=278.01`, `amount_tax=41.70`, `amount_total=319.71`; `sale_order_line` `id=1` con `infiniti_configuration_id=1`, `price_unit=278.01`, `price_tax=41.70`, `price_total=319.71`; `infiniti_configuration` `id=1` estado `cart`.
- `/shop/cart` muestra “Mueble a medida (Configurador) $ 278.01 · Taxes $ 41.70 · Total $ 319.71”. Sin errores de consola en el navegador.
- Idempotencia real: un segundo `POST /api/v1/cart` con la misma `Idempotency-Key` devuelve el mismo pedido `S00001`; la base sigue con 1 pedido, 1 línea y 1 configuración.
- La base nueva trae moneda USD e impuesto del 15 %; ver la nota de moneda/impuestos en la sección 1.

### Verificación FIX-006 y FIX-007 (addon v1.5.0, 2026-12-24)

- Addon actualizado con `-u infiniti_configurator` a `1.5.0` (módulo en Odoo: `19.0.1.5.0`; migración `19.0.1.5.0` aplicada; reinicio de `odoo` tras el ajuste de `api.py` que sustituye `_description_selection` por `_DEFAULT_MATERIAL_TYPE_LABELS` + nombres de `infiniti.material.type`). Semillas verificadas: 7 materiales, 5 tipos de material, 7 colores y 2 arquetipos; los 7 materiales enlazados a su tipo y color normalizados (`mel-white-18`: Melamina/Blanco, `mel-oak-18`: Melamina/Roble natural, `mel-graphite-18`: Melamina/Grafito, `lac-grey-19`: MDF lacado/Gris perla, `tex-antracite-18`: Melamina texturizada/Antracita, `ply-birch-18`: Contrachapado/Abedul, `solid-oak-20`: Madera maciza/Roble macizo).
- Seguridad admin-only verificada con el script temporal de comprobación (**23/23 OK**, no versionado): 10 accesos de modelo (`infiniti.material`, `material.type`, `material.color`, `archetype`, `board.size`, `edgeband`, `hardware`, `settings`, `configuration`, `offcut`) con `group_id = base.group_system` y CRUD completo, 0 accesos residuales `*_sales`; menús **Configurador**, **Arquetipos**, **Tipos de material** y **Colores de material** con `groups="base.group_system"`; menú **Configurador** visible para administrador en `/web/webclient/load_menus` y ausente para un usuario interno de prueba; ese usuario interno recibe error de acceso al leer material, tipo, color y arquetipo. Vistas lista/formulario de los 3 modelos nuevos presentes en Odoo.
- RPC contra Odoo real: rechazo de límites incoherentes en arquetipo (ancho mínimo 500 > máximo 100), recomendado fuera de rango (ancho 999), material recomendado de color no permitido; alta temporal de color `#112233` + tipo + material personalizado sincroniza `material_type`, `material_type_id`, `color_hex` y `color_id`; cambiar el color a `#445566` propaga `color_hex` al material; renombrar el código del tipo actualiza `material_type` del material. Alta de arquetipo temporal `flat_bench` → visible en `/api/v1/catalog` con `defaults.widthCm = 100` y `limits.maxWidthCm = 150`; borrado → ausente tras expirar el TTL del BFF. Registros temporales eliminados al terminar.
- Catálogo real verificado: `odoo-20261224204210425648` (USD), 7 materiales, 5 tipos, 7 colores, 2 arquetipos con iconos `◺`/`▭` (códigos Unicode `25fa`/`25ad`), 15 variantes de tablero y cantos; `/api/v1/catalog` y `/api/v1/theme` (tema `odoo-theme-1a80d3758f79`) correctos tras reconstruir `server` y `web` (`docker compose up -d --build server web`).
- **Wizard FIX-007:** `npm run typecheck`, `npm test` (90/90 en 7 archivos: 76 core + 14 BFF), `npm run build`, `npm run server:build` y `docker compose up -d --build server web` en verde. `npm run docs:screenshots` completo sin errores de consola con el asistente mejorado (estado por paso, límites dinámicos, filtrado de materiales, **Cargar valores recomendados**, resumen con materiales y **Ir al paso**): 18 PNG en `docs/guias/img/` (17 actualizados), carrito real verificado en `/shop/cart` con el pedido `S00007`, y revisión visual de `01-arquetipo.png`, `05-materiales.png` y `06-resumen.png`.
- **Fabricación FIX-008 a FIX-016 (2026-12-24):** addon `infiniti_manufacturing` v1.0.0 instalado (`19.0.1.0.0`), módulos estándar `sale_management`, `stock`, `mrp`, `hr`, `sale_stock` y `sale_mrp` instalados en `odoo:19.0`. Semilla verificada: 6 centros de trabajo, 7 productos `INF-MAT-*` (m²), 3 `INF-EDGE-*` (m), 2 `INF-HW-*` (ud), mapeo de los 5 tipos de material, plantilla **Mueble configurado (fabricación)**, atributo **Configuración** y rutas MTO/Manufactura activas. Flujo E2E real (`npm run docs:screenshots:fabricacion`): pedidos `S00008`…`S00017`; `S00008` → `WH/MO/00001` y `S00017` → `WH/MO/00008` finalizada al 100 %, 3 operaciones por MO (Melamina/Ensamblaje/Acabados), empleado asignado, consumos de BOM (m²/m/ud), movimiento de terminado a stock, 5–6 retazos enlazados y adjunto PDF inmutable verificado (hash SHA-256, `UserError` al intentar modificar/eliminar documento o adjunto). Grupos: operario denegado en `infiniti.material`/`configuration`/`settings`/`material.type`; lectura permitida de workorders, empleados y documentos históricos. `npm run typecheck`, `npm test` (97/97), `npm run build`, `npm run server:build` y capturas en `docs/guias/img/fabricacion/` (9 PNG, 0 errores de consola).
- **FIX-017 — Imagen de referencia del mueble (2026-12-24):** captura desde la UI real del configurador (`source=scene`, `image/jpeg`, hash `291b2c67…`) adjunta al documento histórico (`infiniti.despiece.document.reference_image*`), embebida en el PDF (3 objetos de imagen verificados) y adjuntada a la MO (`Referencia - WH/MO/00008.jpg`, `ir.attachment` bloqueado, botón **Referencia** y vista previa). Respaldo Odoo verificado con un carrito directo sin imagen (`S00018`, `source=placeholder`, PNG); fallback 2D del cliente documentado. Capturas `05-configuracion-fabricacion.png`, `06-orden-fabricacion.png` y `08-despiece-historico.png` regeneradas con la imagen visible.
- **FIX-018 — Imagen de referencia en arquetipos (2026-12-24):** `infiniti.archetype.reference_image` (Image 960×720) y `referenceImageDataUrl` en `/api/v1/catalog`. Verificación Playwright/Odoo real: alta por formulario visual del arquetipo temporal `demo_imagen` (“Mueble recibidor demo”) con imagen PNG, guardado correcto, catálogo con data URL, tarjeta del cliente con imagen cargada (`naturalWidth > 0`) y eliminación del temporal; 0 errores de consola.
- **FIX-019 — Despiece exclusivo del fabricante (2026-12-24):** `Inspector` del cliente sin `CutPlan2D`, sin piezas/superficie y sin tabla de componentes; `ConfiguratorWorkspace` ya no calcula `optimizeFurnitureCuts` en cliente. El BFF/Odoo conservan BOM, corte, snapshot y despiece histórico/PDF para el fabricante. `npm run docs:screenshots` regenerado sin errores con 16 capturas (eliminadas `09-despiece`, `10-componentes`, `10b`, `16-banco-despiece`) y comprobación explícita de que el inspector no contiene `Despiece y cortes`/`Componentes y cantos`/`cutplan`. `npm test` 97/97 tras añadir prueba de `referenceImageDataUrl` en catálogo.
- **FIX-020/FIX-023/FIX-024/FIX-025 — Costos, divisiones, respaldo, cajones en columnas, puertas y precio de referencia (2026-12-24/25):** `infiniti_configurator` v1.12.0 e `infiniti_manufacturing` v1.2.0 (migraciones `19.0.1.7.0`, `19.0.1.8.0`, `19.0.1.9.0`, `19.0.1.10.0` y `19.0.1.11.0`). Configurador real: A **464,49 USD** por defecto, C **264,88 USD** con `?arquetipo=custom_bench`, B **667,13 USD** en `06-resumen.png`, D **331,36** y E **181,64 USD**; con `verticalDivisionsPerShelf=1` los cajones se dividen en 2 columnas (A/B: 4 frentes y 4 kits; C/D: 2 frentes y 2 kits) y las puertas se colocan por división horizontal/vertical sin superponer cajones (A con puertas horizontales **527,02 USD**, verticales **543,79 USD**). El precio de referencia se recalcula desde el BOM según el uso de cada tablero y se guarda en `website_price`/producto (verificado con `demo_refprice`: 177,22 USD). E2E `npm run docs:screenshots:fabricacion`: pedido `S00032` → configuración `33` → `WH/MO/00013` finalizada al 100 %, 3 operaciones, 14 piezas (4 frentes de cajón en 2 columnas, 3 divisiones verticales y `Respaldo` de 3 mm), 4 kits, 5 retazos, imagen `source=scene` (`2b9bc075…`, adjunto `999`), `totals_json`/`snapshot_json` con fee `3375 ¢`, costo total `35730 ¢`, margen `10719 ¢` y total `46449 ¢`; PDF histórico de 73,2 KB. Instructivo regenerado con `S00031` (configuración `32`, **667,13 USD**) y 16 capturas (incluidas `04b-puertas.png` y `05c-respaldo.png`). **Listado total de piezas** en fabricación (`infiniti.parts.list.wizard`): 2 órdenes (`WH/MO/00012` y `WH/MO/00013`) consolidan 23 piezas en 15 líneas. `npm test` **117/117**. Capturas regeneradas: 16 instructivo, 8 administración, 9 fabricación y 7 web.
- **FIX-022/FIX-023/FIX-024 — Guardado visual, divisiones verticales, respaldo y arquetipos como productos (2026-12-24):** `infiniti_configurator` v1.12.0 (migraciones `19.0.1.8.0`, `19.0.1.9.0` y `19.0.1.10.0`); formulario de arquetipo con **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** (guarda y abre `/configurador/?arquetipo=<code>&modo=arquetipo`), campos `default/min/max_vertical_divisions_per_shelf` (1/0/6) y etiquetas «por división horizontal», catálogo con `defaults.verticalDivisionsPerShelf` y límites. Verificación Playwright/Odoo real: alta del arquetipo temporal `demo_visual_editor2`, apertura en modo arquetipo (insignia **Modo arquetipo**, **Guardar arquetipo** y sin **Añadir al carrito**), cambio a 3 repisas / 2 divisiones y guardado con éxito; Odoo persiste recomendados y `reference_image` JPEG (26 840 bytes) y el catálogo expone `referenceImageDataUrl`; el endpoint devuelve 403 a no administradores y 400 a configuración/código inválidos; registro temporal eliminado. Geometría: la configuración por defecto genera 3 divisiones (niveles 1–3) que llegan a la cara inferior de la cubierta, 4 frentes de cajón en 2 columnas, respaldo de 3 mm y 14 piezas, con **464,49 USD**; el ejemplo B con maletero genera 5 divisiones, 4 frentes, respaldo y **667,13 USD**; sin repisas ni cajones se genera 1 división (nivel 1); pedido `S00032`/configuración `33`/`WH/MO/00013` guarda las piezas `División vertical nivel 1..3 - 1`, 4 frentes de cajón y `Respaldo` (3 mm `mel-white-18`) en snapshot/PDF y componentes actualizados. Puertas: modo `doors.mode` (`none`/`horizontal`/`vertical`) con `default_door_mode` en arquetipo; en la SPA A con puertas horizontales **527,02 USD** y verticales **543,79 USD**, nunca sobre cajones. Precio de referencia: recalculado por BOM según uso de tableros (`referencePriceCents` → `website_price` → `product.list_price`; verificado `demo_refprice` 177,22 USD). Listado total de piezas: `infiniti_manufacturing` v1.2.0 consolida 2 órdenes (`WH/MO/00012` y `WH/MO/00013`) en 23 piezas y 15 líneas. Respaldo configurable: el formulario de arquetipo expone `back_panel_required`, material recomendado, modo de espesor y espesor (3 mm semilla), y la sección **Respaldo trasero** de la SPA permite elegir color/tipo de material y espesor (igual al mueble o personalizado, 0,5–50 mm); verificado con el arquetipo temporal `demo_bp_tmp` guardando `mel-oak-18` y 5 mm desde la SPA. Productos de arquetipo: alta/edición/baja sincroniza `INF-ARCH-<CODE>` en `/shop` (categoría **Muebles a medida**), con precio de referencia y ficha que oculta el carrito directo y muestra **Configurar este arquetipo**; el temporal se eliminó al terminar. Capturas del instructivo (16, incluidas `04b-puertas.png` y `05c-respaldo.png`), administración (8), fabricación (9) y web (7, incluida `07-producto-arquetipo.png`) regeneradas; `npm test` **117/117**.
- **FIX-021 — Sitio web Odoo y enlaces al configurador (2026-12-24):** publicadas páginas `/`, `/fabrica`, `/muebles-a-medida`, `/guias`, `/contacto`, `/contacto-gracias` y legales (`/privacidad`, `/terminos`, `/envios-devoluciones`, `/garantia`), menú con **Configurar mi mueble**, 5 categorías, 8 productos de ejemplo y un producto configurable por arquetipo activo publicados con imagen/ficha/SEO y 25 ud de stock inicial (los productos de arquetipo usan precio de referencia `website_price`). Páginas, ficha de producto y pie usan los componentes/snippets del theme Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc o_cc1..5`, `bg-o-color-*`/`text-o-color-*`, `btn-primary`, `s_website_form`) sin colores hexadecimales fijos, adaptándose a la paleta/tipografía del Website. Fichas de producto con bloque **¿Necesitas un mueble a medida?**, enlaces a `/configurador/` y a los configuradores por arquetipo (`?arquetipo=under_stairs_cabinet`, `?arquetipo=custom_bench`); tarjetas de arquetipos y botón **Guardar y abrir configurador visual** en Odoo apuntan al configurador visual; la barra superior del configurador enlaza Inicio/Muebles a medida/Tienda. Verificación: enlaces internos con 0 fallos, todas las páginas y fichas `200`, `?arquetipo=custom_bench` preselecciona Banco / mueble bajo (**264,88 USD**) y limpia la URL, 0 errores de consola; los productos de arquetipo muestran CTA **Configurar este arquetipo**, ocultan el carrito directo y enlazan a `/configurador/?arquetipo=<code>`; `npm run docs:screenshots:web` genera 7 capturas en `docs/guias/img/web/`.

- **FIX-026 — Apertura de puertas y animación (2026-12-25):** `infiniti_configurator` v1.12.0 (migración `19.0.1.12.0`). `doors.opening` permite `left`/`right`/`up`/`down` en la SPA y `default_door_opening` en el arquetipo; `FurnitureScene` gira cada puerta sobre la bisagra correspondiente con el nuevo deslizador **Abrir puertas (vista)** (`viewport.openDoorsFactor`, 0–100 %). Verificados los 4 sentidos con puertas verticales al 100 % sin errores de consola; solo animación, sin cambio de precio/despiece. Captura `04b-puertas.png` regenerada con apertura derecha al 100 %.
- **FIX-027 — Silueta humana realista apoyada en el piso (2026-12-25):** nuevo `src/scene/humanSilhouette.ts` con textura anatómica de persona adulta de pie (cabello/cabeza, cuello, torso, brazos, manos, piernas y pies) y `FurnitureScene.tsx` sustituye las primitivas flotantes por un sprite con los pies en `FLOOR_Y` y sombra de contacto. Verificado con Playwright a 175 cm y 230 cm, pies apoyados en el suelo, sin errores de consola; `npm test` 117/117 y builds en verde.

### Verificación FIX-005 (addon v1.4.0, 2026-12-24)

- Addon actualizado con `-u infiniti_configurator` a `1.4.0`: migración `19.0.1.4.0` aplicada, modelo `infiniti.board.size` creado, 15 variantes sembradas repartidas entre los 7 materiales (3 en `mel-white-18` y 2 en cada uno de los demás). `/api/v1/catalog` sirve `boardSizes[]` por material con `id`, `code`, `label`, `widthMm`, `heightMm` y `lot` (y `costPerBoardCents` solo si el coste es mayor que 0), manteniendo `boardWidthMm`/`boardHeightMm` como respaldo; el catálogo reportado fue `odoo-20261224202221436862` (USD).
- RPC contra Odoo real: `infiniti.board.size` rechaza ancho 99 (`El ancho del tablero debe ser al menos 100 mm.`), alto 50 (`El alto del tablero debe ser al menos 100 mm.`), coste `-1` (`El coste por tablero no puede ser negativo.`) y código duplicado (`El código del tamaño de tablero debe ser único.`). Alta temporal `test-lac-tmp` en `lac-grey-19` (1800×2600, lote `Prueba`, coste 12,50) → catálogo con `costPerBoardCents: 1250` y nueva versión; actualización a coste 0 y lote `Prueba 2` → desaparece `costPerBoardCents` y cambia la versión; `write` con `width_mm=10` rechazado sin modificar el registro; borrado de la variante temporal → vuelve a 2 variantes en `lac-grey-19` y 15 en total, con nueva versión del catálogo.
- `npm run typecheck`, `npm test` (63/63: 53 core + 10 BFF), `npm run build`, `npm run server:build`, `docker compose up -d --build server web` y `python -m py_compile` sobre el addon en verde.
- `npm run docs:screenshots` completo sin errores de consola contra el catálogo real: capturas 05/05b con «Tableros disponibles» por material (variantes y lotes) y 09/16 con la variante/lote elegido en cada tablero; el ejemplo `custom_bench` usa grafito `2070 × 2800` (Estándar · Habitual) y roble `2400 × 3050` (Estándar · Habitual), y el alta en carrito quedó verificada en `/shop/cart` con el pedido `S00006`. El script de capturas acepta cualquier variante de `boardSizes` del material principal.

### Verificación FIX-004 (addon v1.3.0, 2026-12-21)

- Addon actualizado con `-u infiniti_configurator` a `1.3.0`; `GET /api/v1/theme` devuelve `odoo-theme-1a80d3758f79` con los colores y fuentes por defecto de Odoo 19 (`#714B67`, `#F0CDA8`, `#F6F5F4`, `#FFFFFF`, `#212529`, `Inter`/`Inter Tight`/mono).
- Cambio temporal de la paleta del Website en Odoo (`o-color-1=#0F6B5C`, `o-color-2=#E9A23B`): `/api/v1/theme` pasa a `odoo-theme-b318389d5318`; `/configurador/` recargado **sin rebuild** aplica `--accent #0F6B5C`, `--accent-hover #0D5A4D`, `--accent-soft #E2EDEB`, `--terracotta #885E23`, `--sheet-piece #0F6B5C`, botones/step dots/despiece en verde y sprites 3D actualizados; `/shop` y `/` muestran `--o-color-1 #0F6B5C` y `--o-color-2 #E9A23B` con las mismas fuentes.
- Revertida la personalización SCSS (sin adjuntos `/_custom` ni `ir.asset` temporales), el tema vuelve a `odoo-theme-1a80d3758f79` y `#714B67` en `/configurador/`, `/shop` y `/`.
- Fallback real: durante el arranque de Odoo, `GET /api/v1/theme` respondió `fallback-odoo-19` y luego el tema nuevo; tests del BFF cubren caída, payload inválido y caché por TTL.
- Navegador: escritorio 1440×900 y móvil 390×844 con tema por defecto; hover/focus/disabled comprobados (`#5F3F57`, outline `#714B67`, disabled `#FAFAF9`/`#5D5F62`); consola sin errores (solo avisos de deprecación de Three.js). `npm run typecheck`, `npm test` 53/53, `npm run build`, `npm run server:build` y `docker compose up -d --build server web` en verde.

### Verificación FIX-003 (addon v1.2.0, 2026-12-21)

- Addon actualizado con `-u infiniti_configurator`: migración `19.0.1.2.0` aplicada (`ir_module_module.latest_version=19.0.1.2.0`), 7 materiales con tablero y canto asignados en PostgreSQL y 3 registros en `infiniti_edgeband`.
- `GET /api/v1/catalog` devuelve 7 materiales y 3 cantos (`250`, `320`, `380` c/m) con tableros efectivos 2400×3050, 2070×2800 y 1220×2440; `pricing` conserva el fallback 2400×3050 y 250 c/m.
- Por RPC contra Odoo real: `lac-grey-19` pasa temporalmente a 1800×2600 mm → el catálogo (TTL 5 s) refleja `1800`/`2600` y se revierte a `2070`/`2800`; `board_width_mm=50`, `99` y `-5` se rechazan con `El ancho de tablero debe ser 0 (usar el valor por defecto) o al menos 100 mm.`; `pvc-oak-22` a 3,55/m → catálogo `355` c/m, revertido a `3,20/m`; `color_hex=rojo` rechazado con el mensaje de formato `#RRGGBB`.
- Smoke en navegador real (`/configurador/`): el Paso 5 muestra tablero por material; con material secundario `mel-graphite-18` el despiece muestra hojas de **2070×2800** y **2400×3050 mm** con 28,4 % de aprovechamiento, la tabla **Componentes y cantos** muestra `Canto ABS grafito 22 mm` y `Canto PVC blanco 22 mm` con bordes `Sup · Inf · Izq · Der` y sin errores de consola.
- **Añadir al carrito** con esa configuración mixta: nueva línea en el pedido `S00001` con `price_unit=286.99`, `price_tax=43.05`, `price_total=330.04`; el pedido acumula `amount_untaxed=565.00`, `amount_tax=84.75`, `amount_total=649.75` (la línea anterior de `278.01` sigue en el carrito). El BFF devolvió `edgeBandingCostCents=6105`, `materialCostCents=10971`, `hardwareCostCents=5000`, `subtotalCents=22076`, `marginCents=6623` y `totalCents=28699`.
- `npm run typecheck`, `npm test` (41/41), `npm run build`, `npm run server:build`, `python -m py_compile` y validación XML de vistas en verde.

Verificación previa sin Docker (sigue vigente):

- `npm run typecheck`, `npm test` (28 tests), `npm run build` (SPA + chunk 3D diferido con `React.lazy`) y `npm run server:build` (bundle ESM autocontenido con hono/node-server/zod; `GET /api/v1/catalog` sin Odoo → 503 `ODOO_UNAVAILABLE`).
- `python -m py_compile` sobre los archivos Python del addon, XML de vistas válido y CSV de accesos correcto.
- Smoke test en navegador con mock del BFF: cotas 3D, cambio Asistente/Experto y cm/mm, despiece 2D y carrito con idempotencia.
