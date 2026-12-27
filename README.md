# Infiniti Furniti — Configurador Paramétrico de Muebles y Despiece


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2 / infiniti_notifications 1.1.1):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Notificaciones WhatsApp (addon `infiniti_notifications` 1.1.0):** integración con Evolution API v2.3.7 en el VPS (`https://evapi.adtr3s.tech`, instancia `Infiniti`). Avisos automáticos por pedido confirmado (`order_confirmed`), nuevo pedido para administración (`admin_new_order`), fabricación iniciada (`production_started`) y mueble listo (`production_done`), con plantillas editables en **Configurador → Notificaciones → Plantillas**, historial/cola con reintentos cada minuto en **Historial** y botón/asistente **Enviar notificación de prueba** en **Configurador → Ajustes**. Configuración por `EVOLUTION_API_URL`, `EVOLUTION_API_KEY` y `EVOLUTION_INSTANCE`; detalle en [`docs/13-notificaciones-whatsapp.md`](./docs/13-notificaciones-whatsapp.md).
> - **Tema de marca Infiniti Furniti (`infiniti_configurator` 1.22.0):** paleta aplicada al Website de Odoo a partir de `DESIGN.md` (azul profundo `#126080`, azul marca `#2FA7D8`, azul hielo `#EAF7FC`, pizarra `#304852`, blanco `#FFFFFF`, canvas `#F7F9FA`, borde `#DCE5E9` y colores semánticos), tipografías **Manrope** para títulos e **Inter** para texto, logo `docs/logo/logo.png` en el Website y la empresa, y SCSS de marca (botones `#126080`/blancos AA, tarjetas radio 16 px, foco visible). Se aplica con la migración `19.0.1.22.0` y el botón **Aplicar tema Infiniti Furniti** en **Configurador → Ajustes**; el configurador SPA lo hereda vía `/api/v1/theme`. Plantilla de datos de empresa para completar en [`docs/14-datos-configuracion-empresa-infiniti.md`](./docs/14-datos-configuracion-empresa-infiniti.md).
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.22.0` / `1.6.2` y addon `infiniti_notifications` `1.1.1` con migraciones `19.0.1.22.0`, `19.0.1.21.0`, `19.0.1.21.1`, `19.0.1.6.2` y `19.0.1.1.0`.

Aplicación web de parametrización 3D de muebles a medida (inspirada en Plykit), con precio y peso en tiempo real, despiece optimizado por tablero (guillotina 2D + retazos, con varias variantes/lotes de tablero por material) y compra integrada con Odoo. Los arquetipos de mueble, tipos de material y colores se parametrizan desde un módulo interno de Odoo visible solo para administradores. La fabricación bajo demanda está integrada con Odoo 19 Community: productos de inventario, variantes/BOM, despiece histórico en PDF, centros y operaciones, empleados, estados, consumos, retazos y entrega.

## Stack

- **Frontend:** TypeScript, React 19, Vite, Zustand, Zod, Three.js + React Three Fiber + drei.
- **BFF:** Hono sobre Node >= 22; valida y recalcula con `src/core/` y habla con el addon de Odoo.
- **Odoo:** ecommerce y fabricación self-hosted (Community 19); centraliza catálogo, materiales, precios, moneda, impuestos, producto configurable, carrito, pedidos, pagos, facturas, stock, MRP y empleados. Addons propios `infiniti_configurator`, `infiniti_manufacturing` e `infiniti_notifications` (Odoo 19 como referencia). Las notificaciones WhatsApp se envían mediante Evolution API (instancia `Infiniti` en el VPS).
- **Despliegue:** Docker Compose para integración (PostgreSQL + Odoo + BFF + Nginx/SPA); SPA publicada en `/configurador/` en el mismo origen que Odoo.

## Documentación

- [`AGENTS.md`](./AGENTS.md) — reglas de arquitectura para agentes.
- [`docs/01-prd.md`](./docs/01-prd.md) — PRD y arquetipos.
- [`docs/02-domain-rules.md`](./docs/02-domain-rules.md) — reglas de geometría, peso, precio y despiece.
- [`docs/manual-tecnico.md`](./docs/manual-tecnico.md) — **manual técnico de la aplicación**: credenciales de acceso a Odoo (`admin`/`admin` en integración), arquitectura, modelo de datos, API, fabricación, seguridad, operación, pruebas y capturas.
- [`docs/03-architecture.md`](./docs/03-architecture.md) — arquitectura de capas, módulos, pruebas y estado.
- [`docs/04-lookdev-spec.md`](./docs/04-lookdev-spec.md) — especificación visual PBR y 3D.
- [`docs/05-acceptance-criteria.md`](./docs/05-acceptance-criteria.md) — criterios de aceptación.
- [`docs/06-decision-arquitectura-odoo.md`](./docs/06-decision-arquitectura-odoo.md) — ADR-001: app independiente + BFF + Odoo.
- [`docs/07-despliegue-docker.md`](./docs/07-despliegue-docker.md) — Docker Compose, variables, producción self-hosted y verificación.
- [`docs/08-next-steps.md`](./docs/08-next-steps.md) — backlog de fixes con códigos (`FIX-001` a `FIX-027`); FIX-001 a FIX-027 implementados y verificados.
- [`docs/09-decisiones-fabricacion-odoo.md`](./docs/09-decisiones-fabricacion-odoo.md) — decisiones D-01 a D-13 (ADR-002) aplicadas en la fabricación bajo demanda (variantes, BOM, inventario, PDF histórico, centros, empleados y estados).
- [`docs/10-estimacion-costos-fabricacion.md`](./docs/10-estimacion-costos-fabricacion.md) — flujo implementado de estimación de costos desde el arquetipo base con fee de fabricación, tarifas/hora, ejemplos y verificación (FIX-020).
- [`docs/11-contenido-sitio-web-odoo.md`](./docs/11-contenido-sitio-web-odoo.md) — contenido publicado del sitio web Odoo (fábrica de muebles, insumos y accesorios tipo Kywi/IKEA), enlaces a configuradores y capturas (FIX-021).
- [`docs/12-github-actions-despliegue.md`](./docs/12-github-actions-despliegue.md) — CI/CD con GitHub Actions, entorno `production` con aprobación manual, despliegue por SSH con clave restringida a `/opt/infiniti-furniti` y rollback controlado.
- [`docs/13-notificaciones-whatsapp.md`](./docs/13-notificaciones-whatsapp.md) — validación de Evolution API en el VPS, addon `infiniti_notifications`, plantillas, cola con reintentos, asistente de prueba y operación.
- [`docs/14-datos-configuracion-empresa-infiniti.md`](./docs/14-datos-configuracion-empresa-infiniti.md) — plantilla para llenar los datos legales, fiscales, de marca, catálogo, producción, entregas, correo y usuarios necesarios para configurar Odoo de Infiniti Furniti.
- [`docs/guias/instructivo-parametrizacion.md`](./docs/guias/instructivo-parametrizacion.md) — instructivo paso a paso con 16 capturas reales de la parametrización, carrito y móvil (sin despiece visible al cliente).
- [`docs/guias/guia-administracion-catalogo-odoo.md`](./docs/guias/guia-administracion-catalogo-odoo.md) — guía de administración del catálogo en Odoo (arquetipos, tipos de material, colores, materiales, tableros y cantos) con capturas reales del menú **Configurador**.
- [`docs/guias/guia-fabricacion-odoo.md`](./docs/guias/guia-fabricacion-odoo.md) — guía de fabricación bajo demanda (productos de inventario, centros, BOM, despiece PDF, pedido → MO, empleados, estados, consumos y entrega) con capturas reales.

## Estructura

```text
src/core/          Motor determinista TS puro: schema, theme, catalog, geometry, validation, wizard, bom, nesting, manufacturing + tests
src/scene/         Escena R3F (PBR, cotas, silueta humana realista, apertura de cajones/puertas, liberación de recursos)
src/ui/            Store Zustand (deep link ?arquetipo=), wizard/experto, imagen de arquetipo, controles de divisiones verticales, inspector sin despiece, barra de carrito y tema
src/integration/   Cliente HTTP tipado del BFF
server/            BFF Hono: /api/health, /api/v1/theme, /api/v1/catalog, /api/v1/cart + snapshot de fabricación + cliente del addon + tests
odoo/addons/infiniti_configurator/  Addon Odoo: catálogo, configuraciones, API interna con token, vistas, contenido web y seed
odoo/addons/infiniti_manufacturing/ Addon Odoo: inventario, variantes/BOM, despiece PDF, centros, workorders, empleados, estados y retazos
odoo/addons/infiniti_notifications/ Addon Odoo: notificaciones WhatsApp por Evolution API, plantillas, cola con cron e historial
scripts/           Generadores reproducibles de capturas de las guías (instructivo, catálogo y fabricación) y deploy-vps.sh
.github/workflows/ CI (PR) y Deploy production con aprobación manual del entorno production
docker/            Configuración de Nginx (SPA + /api + Odoo)
Dockerfile.web, Dockerfile.server, docker-compose.yml, .env.example
```

## Puesta en marcha (desarrollo local)

```bash
npm install
npm run test          # 155 tests (core + BFF)
npm run typecheck
npm run build         # SPA en dist/web (base /configurador/)

# En dos terminales:
npm run server:dev    # BFF en http://localhost:3000 (necesita Odoo en ODOO_INTERNAL_URL)
npm run dev           # SPA en http://localhost:5173/configurador/ con proxy /api → :3000
```

Variables del BFF: `ODOO_INTERNAL_URL` (por defecto `http://localhost:8069`), `ODOO_ADDON_TOKEN` (por defecto `dev-token`), `ALLOWED_ORIGINS`, `CATALOG_CACHE_TTL_MS`, `REQUEST_TIMEOUT_MS`. Variables de Odoo para notificaciones: `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `EVOLUTION_NOTIFICATIONS_ENABLED`. Ver `.env.example` y [`docs/13-notificaciones-whatsapp.md`](./docs/13-notificaciones-whatsapp.md).

## Puesta en marcha con Docker (integración)

```bash
cp .env.example .env   # ajusta POSTGRES_PASSWORD, INFINITI_API_TOKEN y ALLOWED_ORIGINS
docker compose up -d --build
```

- Configurador: <http://localhost:8080/configurador/>
- Odoo: <http://localhost:8080/>
- Health del BFF: <http://localhost:8080/api/health>

Para regenerar las capturas del instructivo (16 PNG reales en `docs/guias/img/`) con el stack levantado:

```bash
npm run docs:screenshots
```

Usa `playwright-core` con Microsoft Edge, Google Chrome o Chromium del sistema y crea un pedido borrador nuevo en Odoo por ejecución; ver [`docs/guias/instructivo-parametrizacion.md`](./docs/guias/instructivo-parametrizacion.md).

Para regenerar las capturas de la guía de administración del catálogo (8 PNG reales en `docs/guias/img/odoo/`, solo lectura en Odoo con usuario administrador):

```bash
npm run docs:screenshots:odoo
```

Ver [`docs/guias/guia-administracion-catalogo-odoo.md`](./docs/guias/guia-administracion-catalogo-odoo.md).

Para regenerar las capturas de la guía de fabricación bajo demanda (9 PNG reales en `docs/guias/img/fabricacion/`; crea una configuración/pedido/MO de prueba y completa el flujo real):

```bash
npm run docs:screenshots:fabricacion
```

Ver [`docs/guias/guia-fabricacion-odoo.md`](./docs/guias/guia-fabricacion-odoo.md).

Para regenerar las capturas del sitio web Odoo (7 PNG reales en `docs/guias/img/web/`; solo lectura, verifica páginas, productos, productos de arquetipo y enlaces a configuradores):

```bash
npm run docs:screenshots:web
```

Ver [`docs/11-contenido-sitio-web-odoo.md`](./docs/11-contenido-sitio-web-odoo.md).

> **Estado de verificación:** typecheck, tests (155/155), build de SPA y bundle del BFF están verificados; el despliegue `docker compose up -d --build` está levantado y probado contra Odoo 19 real con los addons `infiniti_configurator` v1.21.1 e `infiniti_manufacturing` v1.6.2 (catálogo con 7 materiales, 5 tipos de material con duración/tarifa, 7 colores, 2 arquetipos semilla con fee fijo 10 USD, divisiones verticales por división horizontal 1–6, respaldo trasero configurable de 3 mm, cajones divididos en columnas y puertas horizontales/verticales con apertura izquierda/derecha/arriba/abajo y animación, 15 variantes/lotes de tablero y cantos; módulo **Configurador** solo para administradores; tema del Website, wizard de 6 pasos con validación por paso, carrito, impuestos, `/shop/cart` e idempotencia; pedidos `S00001`…`S00032` y flujo de fabricación `S00008`…`S00032` con `WH/MO/00001`…`WH/MO/00013`, despiece PDF histórico con costos internos, divisiones verticales, frentes de cajón divididos en columnas, puertas y respaldo, precio de referencia por uso de tableros, imagen de referencia 3D/fallback 2D adjunta a configuración/MO/PDF, operaciones por centro, empleado, consumos, stock terminado, retazos y entrega; arquetipos con imagen de referencia, botones **Guardar arquetipo** / **Guardar y abrir configurador visual**, divisiones verticales, cajones divididos en columnas, puertas horizontales/verticales, respaldo configurable, precio de referencia por uso de tableros y producto publicado en tienda; fabricación con **Listado total de piezas** consolidado por selección de órdenes; sitio web con 10 páginas, 5 categorías, 8 productos de ejemplo + un producto configurable por arquetipo activo con componentes del theme Odoo Website, enlaces productos↔configurador y arquetipos→configurador visual con deep link `?arquetipo=`; despiece oculto al cliente y disponible para el fabricante en Odoo). La base de integración usa USD e impuesto del 15 % por defecto de Odoo. Detalle en [`docs/07-despliegue-docker.md`](./docs/07-despliegue-docker.md#3-estado-de-verificación-en-este-entorno).

## Publicación en GitHub

El remoto apunta a `https://github.com/maury004/infiniti-furniti.git` (rama `main`).
