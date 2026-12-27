# 06 — ADR-001: Configurador independiente + BFF + Odoo

- **Estado:** aceptada e implementada; integración Docker Compose verificada contra Odoo 19 real (2026-12-21).
- **Fecha:** 2026-12-20.

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Alcance:** despliegue, contrato y seguridad entre el configurador paramétrico y el ecommerce Odoo self-hosted.

## Decisión

Construir el configurador como **aplicación web independiente** (React + Vite + TypeScript + Three.js/R3F + Zustand + Zod) con un **BFF propio** (Hono sobre Node >= 22) que valida y recalcula con `src/core/` y habla con **Odoo** mediante un addon propio (`infiniti_configurator`). Odoo sigue siendo la fuente de verdad comercial: catálogo, materiales, herrajes, precios, moneda, impuestos, producto configurable, carrito, pedidos y facturas.

Decisiones confirmadas por el negocio:

1. **Odoo self-hosted** como backend comercial; el entorno de pruebas/integración se levanta con **Docker Compose** (PostgreSQL + Odoo + BFF + Nginx/SPA).
2. **Añadir al carrito directo** desde la primera versión (no solo solicitud de cotización).
3. El configurador se publica en la ruta **`/configurador/`** del mismo origen que Odoo, para compartir la cookie de sesión y evitar CORS.
4. **Todo el catálogo se centraliza en Odoo**: materiales, precios por m², herrajes, tableros/kerf, margen, moneda, impuestos y producto configurable. El BFF solo cachea el snapshot que sirve el addon.
5. El navegador **nunca** conoce credenciales de Odoo ni fija precios: el BFF recalcula siempre.
6. Referencia de versión: **Odoo 19** (`ODOO_IMAGE=odoo:19.0`, configurable). El addon se adapta a la versión self-hosted del cliente si difiere.

## Topología

```text
Navegador
  └─ https://www.<dominio>/configurador/        SPA estática (Vite base /configurador/)
       ├─ /api/*            ──► BFF Hono (server:3000)
       │                          ├─ valida + recalcula con src/core (Zod, geometría, BOM, nesting)
       │                          └─ HTTP interno + X-Configurator-Token ──► Odoo /infiniti/api/v1/*
       ├─ /infiniti/*       403 en Nginx público (solo red interna)
       └─ /, /websocket     ──► Odoo Website / ecommerce / admin
```

- **Integración (Docker Compose):** `web` (Nginx con la SPA) → `server` (BFF) → `odoo` (19.0 + addon montado) → `db` (PostgreSQL 16).
- **Producción self-hosted:** se instala el addon en el Odoo existente y se publican SPA + BFF detrás del mismo proxy/origen. Ver [`07-despliegue-docker.md`](./07-despliegue-docker.md).

## Flujo “Añadir al carrito”

1. La SPA pide `GET /api/v1/catalog` y `GET /api/v1/theme` al BFF en paralelo. El BFF consulta `GET /infiniti/api/v1/catalog` y `GET /infiniti/api/v1/theme` en Odoo (token interno), valida con Zod y cachea brevemente (`CATALOG_CACHE_TTL_MS`); si el tema falla o es inválido, sirve `DEFAULT_THEME` de Odoo 19.
2. El usuario configura; la UI calcula en local geometría, despiece, peso y precio orientativo con `src/core/` (determinista). El precio mostrado es orientativo sin impuestos.
3. Al pulsar **Añadir al carrito**, la SPA genera/retiene una `Idempotency-Key` y hace `POST /api/v1/cart` con `{ state }` (`schemaVersion: "3.0.0"`; los estados `2.0.0` se migran automáticamente).
4. El BFF:
   - comprueba `Origin` contra `ALLOWED_ORIGINS`,
   - exige `Idempotency-Key` (8–128 caracteres),
   - valida el estado con Zod + `validateConfig` y **recalcula** con `solveGeometry` + `buildBom` (ignora cualquier importe del cliente),
   - llama a `POST http://odoo:8069/infiniti/api/v1/cart` con `X-Configurator-Token`, reenviando `Cookie`, `X-Forwarded-Host` y `X-Forwarded-Proto`.
5. El addon:
   - comprueba el token contra `ir.config_parameter` (`infiniti_configurator.api_token`),
   - es idempotente por `configUuid`: si ya existe `infiniti.configuration` con pedido y línea, devuelve esa misma línea,
   - inicializa el contexto de sesión de `website_sale` (Odoo 19) con `request.website`, `request.pricelist`, `request.fiscal_position` y `request.cart` (helpers `_get_and_cache_current_*`) y usa `request.cart or website._create_cart()`,
   - crea `infiniti.configuration` y una `sale.order.line` del producto configurable (`product_uom_qty = 1`) con `price_unit = unitPriceCents / 100`, y sincroniza `request.session["website_sale_cart_quantity"]`; Odoo aplica impuestos, pricelist/checkout, pago y factura,
   - devuelve `{ cartUrl: "/shop/cart", orderId, orderName, lineId, configurationId }`.
6. El BFF devuelve el resultado y la UI muestra **Ver carrito →** (`/shop/cart`, mismo origen).

## Contrato HTTP

### Público (BFF, mismo origen que la SPA)

| Método y ruta | Uso | Respuesta |
| --- | --- | --- |
| `GET /api/health` | Liveness | `{ ok: true }` |
| `GET /api/v1/theme` | Tema visual del Website activo de Odoo (`Cache-Control: no-store`) | `{ version, colors: { primary, secondary, light, surface, dark, bodyColor, bodyBg, menu, footer, danger, warning, success, info }, fonts: { sans, headings, monospace } }` |
| `GET /api/v1/catalog` | Snapshot validado del catálogo de Odoo | `Catalog` (`version`, `currency`, `product`, `materials[]`, `hardware[]`, `edgeBands[]`, `pricing`, `offcuts[]`) |
| `POST /api/v1/cart` | Recalcular y añadir la configuración al carrito Odoo | `{ cartUrl, orderId?, orderName?, lineId?, configurationId?, totals }` |

- Cabeceras obligatorias en `POST /api/v1/cart`: `Content-Type: application/json`, `Idempotency-Key` (8–128 caracteres; se convierte en `config_uuid`).
- Errores uniformes: `{ error: { code, message, details? } }` con códigos `VALIDATION_ERROR`, `INVALID_CONFIGURATION`, `MISSING_IDEMPOTENCY_KEY`, `ORIGIN_NOT_ALLOWED`, `ODOO_UNAVAILABLE`, `ODOO_INTEGRATION_ERROR`, `INTERNAL_ERROR`.
- Importes siempre en **centavos enteros**; el BFF redondea y suma una sola vez. Odoo recibe el precio unitario sin impuestos y calcula los impuestos.

### Tema de Odoo (`GET /api/v1/theme`)

- El addon (v1.3.0) resuelve el Website activo (`infiniti.settings.website_id` o el primero disponible) y obtiene su bundle `web.assets_frontend` compilado con `ir.qweb._get_asset_bundle(..., css=True, js=False, assets_params={website_id, unique, lang})`. De ese CSS extrae `--o-color-1..5`, `--body-color`, `--body-bg`, `--menu`, `--footer`, `--danger`, `--warning`, `--success`, `--info`, `--font-sans-serif`, `--headings-font` y `--font-monospace`, con fallback a los valores de Odoo 19.
- La `version` es `odoo-theme-<sha1 12>` sobre el JSON canónico de colores y fuentes; cualquier cambio de paleta o tipografía en el Website cambia la versión.
- El BFF (`ThemeService`) valida con `ThemeSchema` (hex `#RRGGBB` y pilas de fuentes acotadas), cachea con el mismo TTL que el catálogo y sirve `no-store`; si Odoo falla o el payload no pasa Zod, devuelve `DEFAULT_THEME` y registra el error.
- La SPA aplica los tokens derivados por `buildThemeTokens` (`src/core/theme.ts`, contraste AA garantizado) como variables CSS en `<html>` mediante `applyTheme` antes de renderizar; no necesita rebuild al cambiar el tema en Odoo.

### Interno (addon Odoo, no expuesto por Nginx)

| Método y ruta | Autenticación | Uso |
| --- | --- | --- |
| `GET /infiniti/api/v1/health` | `X-Configurator-Token` | Salud del addon |
| `GET /infiniti/api/v1/theme` | `X-Configurator-Token` | Extrae colores y fuentes del Website activo desde el bundle compilado `web.assets_frontend`; devuelve `version` (`odoo-theme-<sha1 12>`), `colors` y `fonts` |
| `GET /infiniti/api/v1/catalog` | `X-Configurator-Token` | Serializa materiales (con tablero efectivo y canto), herrajes, cantos, ajustes, retazos y producto |
| `POST /infiniti/api/v1/cart` | `X-Configurator-Token` + cookie de sesión | Crea configuración + línea de carrito idempotente |

## Modelo de datos en Odoo (addon `infiniti_configurator`)

| Modelo | Uso |
| --- | --- |
| `infiniti.material` | Código, tipo, espesor (mm), precio/m², densidad, color PBR validado (`#RRGGBB`), roughness/metalness, textura PBR opcional, `board_width_mm`/`board_height_mm` (0 = tablero por defecto, mínimo 100 mm) y `default_edge_band_id`; el catálogo expone `typeLabel`/`hasTexture`/`textureUrl`, `boardWidthMm`/`boardHeightMm` efectivos y `defaultEdgeBandId`. |
| `infiniti.edgeband` | Tipo de canto: código único, nombre, color `#RRGGBB` validado, espesor (mm), precio por metro, activo. El catálogo lo expone como `edgeBands[]` (`id`, `label`, `colorHex`, `thicknessMm`, `pricePerMeterCents`). |
| `infiniti.hardware` | Kits de herraje: precio unitario y peso por kit. |
| `infiniti.settings` | Singleton lógico: tablero por defecto `2400 × 3050 mm` (fallback de materiales con tablero 0), kerf, retazo mínimo, margen %, canto por metro global (fallback si el material no tiene canto), moneda, producto configurable y web del carrito. |
| `infiniti.configuration` | Configuración enviada: `config_uuid` único, pedido/línea, `archetype`, `catalog_version`, `config_json`, `totals_json`, `unit_price`, estado y moneda. |
| `infiniti.offcut` | Inventario de retazos reutilizables (material, espesor, medidas, disponibilidad, ubicación). |
| `sale.order.line` (extensión) | Campo `infiniti_configuration_id` para trazar la línea del carrito a su configuración. |

- `post_init_hook(env)` siembra cantos, materiales (con tablero y canto por defecto), herrajes, producto configurable (`INFINITI-CUSTOM-FURNITURE`), ajustes y token; las migraciones `19.0.1.1.0` y `19.0.1.2.0` completan bases existentes de forma idempotente. La versión `1.3.0` del addon añade `GET /infiniti/api/v1/theme` sin cambios de modelos ni migración.
- El catálogo expone `version` derivada de `write_date` de materiales, herrajes, cantos, ajustes y retazos, `currency`, `product.taxIds`, `edgeBands[]` y `pricing` en centavos (con `defaultBoardWidthMm/HeightMm` y `edgeBandingPricePerMeterCents` como fallback). El BFF recalcula el BOM con el precio del canto de cada tipo y la optimización con el tablero de cada material; el navegador nunca fija importes.

## Seguridad

- Credenciales solo en el servidor: `INFINITI_API_TOKEN` (addon) = `ODOO_ADDON_TOKEN` (BFF). El bundle del navegador solo contiene la URL pública `/api`.
- El BFF recalcula todo con `src/core/`; un estado manipulado en el cliente no altera el importe autoritativo.
- El addon no es accesible desde el exterior (`/infiniti/` → 403 en Nginx); solo lo llama el BFF por la red interna.
- Validación Zod + `validateConfig` antes de tocar Odoo; `Origin` restringido por `ALLOWED_ORIGINS`; límite de tamaño en Nginx; cookie de sesión reenviada solo al addon.
- La UI no incluye credenciales ni llama directamente a Odoo; los logs del BFF no registran PII.
- Endurecimiento recomendado en producción: TLS/HSTS, rate limit en `/api/v1/cart`, rotación del token, CSP en el proxy.

## Consecuencias y riesgos

- **A favor:** iteración independiente en 3D/UI, Odoo intacto, precio autoritativo en servidor, carrito directo desde el inicio y catálogo centralizado sin duplicar precios.
- **Coste:** dos builds (SPA + BFF) y un contrato que mantener; la sincronización del catálogo depende de Odoo.
- **Versión de Odoo:** el addon está escrito y verificado para Odoo 19 (`<list>`, `post_init_hook(env)`, `models.Constraint` con atributo `_nombre`, flag `--proxy-mode` sin valor y carrito web vía `request.cart`). Aislar diferencias en el addon si la instancia self-hosted es 16/17/18.
- **Sesión/carrito:** el flujo depende de reenviar la cookie `session_id` de Odoo al addon; SPA y Odoo deben compartir origen.
- **Moneda/impuestos:** `infiniti.settings.currency_id` toma la moneda de la empresa (`res.company.currency_id`). Una BD nueva de Odoo 19 trae USD e impuesto por defecto del 15 %; si el negocio usa EUR/IVA español hay que cambiar empresa, impuestos, `infiniti.settings.currency_id` y el impuesto del producto configurable.
- **Verificación realizada (2026-12-21):** `docker compose up -d --build` con `odoo:19.0`, `postgres:16-alpine`, BFF y Nginx; addon instalado/actualizado con `-u`, catálogo 200, `/infiniti/*` 403 desde el exterior, pedido real `S00001` creado (`278.01` subtotal + `41.70` impuestos = `319.71`), `/shop/cart` correcto e idempotencia comprobada (misma `Idempotency-Key` → mismo pedido, 1 configuración, 1 línea).
- **Verificación FIX-003 (addon v1.2.0):** migración `19.0.1.2.0` aplicada, 7 materiales y 3 cantos en catálogo; edición RPC de tablero/canto reflejada sin rebuild y valores inválidos rechazados; segunda línea real en `S00001` por `286.99` + `43.05` impuestos = `330.04` (pedido acumulado `565.00` + `84.75` = `649.75`); smoke de despiece con dos tamaños de hoja, componentes/cantos/bordes y sin errores de consola; `npm test` 41/41.
- **Referencias:** ADR-002 de fabricación en [`docs/09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md), guía operativa en [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) y evidencia de verificación en [`docs/07-despliegue-docker.md`](./07-despliegue-docker.md).
- **Verificación FIX-004 (addon v1.3.0):** `GET /api/v1/theme` por defecto `odoo-theme-1a80d3758f79` (`#714B67`/`#F0CDA8`, fuentes Inter/Inter Tight); cambiando la paleta del Website (`o-color-1=#0F6B5C`, `o-color-2=#E9A23B`) el payload pasa a `odoo-theme-b318389d5318` y `/configurador/` se actualiza al recargar sin rebuild (verde `#0F6B5C`, hover `#0D5A4D`, `--terracotta #885E23`, despiece y botones), coherente con `/shop` y `/` (`--o-color-1=#0F6B5C`); revertido vuelve a `#714B67`. Fallback `fallback-odoo-19` comprobado durante el arranque de Odoo y ante payload inválido; escritorio 1440×900 y móvil 390×844 sin errores de consola; `npm test` 53/53 (8 tests de tema + 4 de BFF).

## Variables de entorno

Servidor/BFF e integración (ver `.env.example` y [`07-despliegue-docker.md`](./07-despliegue-docker.md)):

```env
PORT=3000
ODOO_INTERNAL_URL=http://odoo:8069
ODOO_ADDON_TOKEN=<mismo valor que INFINITI_API_TOKEN>
ALLOWED_ORIGINS=https://www.<dominio>
CATALOG_CACHE_TTL_MS=5000
REQUEST_TIMEOUT_MS=8000
```

Odoo (integración):

```env
INFINITI_API_TOKEN=<token largo y aleatorio>
```

Frontend (público, build):

```env
VITE_API_BASE_URL=/api
```
