# Infiniti Furniti — Configurador Paramétrico de Muebles y Despiece

Aplicación web de parametrización 3D de muebles a medida (inspirada en Plykit), con precio y peso en tiempo real, despiece optimizado por tablero (guillotina 2D + retazos, con varias variantes/lotes de tablero por material) y compra integrada con Odoo. Los arquetipos de mueble, tipos de material y colores se parametrizan desde un módulo interno de Odoo visible solo para administradores. La fabricación bajo demanda está integrada con Odoo 19 Community: productos de inventario, variantes/BOM, despiece histórico en PDF, centros y operaciones, empleados, estados, consumos, retazos y entrega.

## Stack

- **Frontend:** TypeScript, React 19, Vite, Zustand, Zod, Three.js + React Three Fiber + drei.
- **BFF:** Hono sobre Node >= 22; valida y recalcula con `src/core/` y habla con el addon de Odoo.
- **Odoo:** ecommerce y fabricación self-hosted (Community 19); centraliza catálogo, materiales, precios, moneda, impuestos, producto configurable, carrito, pedidos, pagos, facturas, stock, MRP y empleados. Addons propios `infiniti_configurator` e `infiniti_manufacturing` (Odoo 19 como referencia).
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
- [`docs/08-next-steps.md`](./docs/08-next-steps.md) — backlog de fixes con códigos (`FIX-001` a `FIX-021`); FIX-008 a FIX-019 implementados y FIX-020/021 propuestos con definición y contenido.
- [`docs/09-decisiones-fabricacion-odoo.md`](./docs/09-decisiones-fabricacion-odoo.md) — decisiones D-01 a D-13 (ADR-002) aplicadas en la fabricación bajo demanda (variantes, BOM, inventario, PDF histórico, centros, empleados y estados).
- [`docs/10-estimacion-costos-fabricacion.md`](./docs/10-estimacion-costos-fabricacion.md) — flujo de estimación de costos desde el arquetipo base con fee de fabricación y ejemplos (FIX-020 propuesto).
- [`docs/11-contenido-sitio-web-odoo.md`](./docs/11-contenido-sitio-web-odoo.md) — contenido del sitio web Odoo (fábrica de muebles, insumos y accesorios tipo Kywi/IKEA) para FIX-021 propuesto.
- [`docs/guias/instructivo-parametrizacion.md`](./docs/guias/instructivo-parametrizacion.md) — instructivo paso a paso con capturas reales de la parametrización, despiece, carrito y móvil.
- [`docs/guias/guia-administracion-catalogo-odoo.md`](./docs/guias/guia-administracion-catalogo-odoo.md) — guía de administración del catálogo en Odoo (arquetipos, tipos de material, colores, materiales, tableros y cantos) con capturas reales del menú **Configurador**.
- [`docs/guias/guia-fabricacion-odoo.md`](./docs/guias/guia-fabricacion-odoo.md) — guía de fabricación bajo demanda (productos de inventario, centros, BOM, despiece PDF, pedido → MO, empleados, estados, consumos y entrega) con capturas reales.

## Estructura

```text
src/core/          Motor determinista TS puro: schema, theme, catalog, geometry, validation, wizard, bom, nesting, manufacturing + tests
src/scene/         Escena R3F (PBR, cotas, silueta humana, apertura de cajones, liberación de recursos)
src/ui/            Store Zustand, wizard/experto, inspector, visor de despiece 2D y barra de carrito
src/integration/   Cliente HTTP tipado del BFF
server/            BFF Hono: /api/health, /api/v1/theme, /api/v1/catalog, /api/v1/cart + snapshot de fabricación + cliente del addon + tests
odoo/addons/infiniti_configurator/  Addon Odoo: catálogo, configuraciones, API interna con token, vistas y seed
odoo/addons/infiniti_manufacturing/ Addon Odoo: inventario, variantes/BOM, despiece PDF, centros, workorders, empleados, estados y retazos
scripts/           Generadores reproducibles de capturas de las guías (instructivo, catálogo y fabricación)
docker/            Configuración de Nginx (SPA + /api + Odoo)
Dockerfile.web, Dockerfile.server, docker-compose.yml, .env.example
```

## Puesta en marcha (desarrollo local)

```bash
npm install
npm run test          # 97 tests (core + BFF)
npm run typecheck
npm run build         # SPA en dist/web (base /configurador/)

# En dos terminales:
npm run server:dev    # BFF en http://localhost:3000 (necesita Odoo en ODOO_INTERNAL_URL)
npm run dev           # SPA en http://localhost:5173/configurador/ con proxy /api → :3000
```

Variables del BFF: `ODOO_INTERNAL_URL` (por defecto `http://localhost:8069`), `ODOO_ADDON_TOKEN` (por defecto `dev-token`), `ALLOWED_ORIGINS`, `CATALOG_CACHE_TTL_MS`, `REQUEST_TIMEOUT_MS`. Ver `.env.example`.

## Puesta en marcha con Docker (integración)

```bash
cp .env.example .env   # ajusta POSTGRES_PASSWORD, INFINITI_API_TOKEN y ALLOWED_ORIGINS
docker compose up -d --build
```

- Configurador: <http://localhost:8080/configurador/>
- Odoo: <http://localhost:8080/>
- Health del BFF: <http://localhost:8080/api/health>

Para regenerar las capturas del instructivo (14 PNG reales en `docs/guias/img/`) con el stack levantado:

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

> **Estado de verificación:** typecheck, tests (97/97), build de SPA y bundle del BFF están verificados; el despliegue `docker compose up -d --build` está levantado y probado contra Odoo 19 real con los addons `infiniti_configurator` v1.5.0 e `infiniti_manufacturing` v1.0.0 (catálogo con 7 materiales, 5 tipos de material, 7 colores, 2 arquetipos, 15 variantes/lotes de tablero y cantos; módulo **Configurador** solo para administradores; tema del Website, wizard de 6 pasos con validación por paso, carrito, impuestos, `/shop/cart` e idempotencia; pedidos `S00001`…`S00020` y flujo de fabricación `S00008`…`S00020` con `WH/MO/00001`…`WH/MO/00008`, despiece PDF histórico, imagen de referencia 3D/fallback 2D adjunta a configuración/MO/PDF, operaciones por centro, empleado, consumos, stock terminado, retazos y entrega; arquetipos con imagen de referencia verificados en el alta visual; despiece oculto al cliente y disponible para el fabricante en Odoo). La base de integración usa USD e impuesto del 15 % por defecto de Odoo. Detalle en [`docs/07-despliegue-docker.md`](./docs/07-despliegue-docker.md#3-estado-de-verificación-en-este-entorno).

## Publicación en GitHub

El remoto apunta a `https://github.com/maury004/infiniti-furniti.git` (rama `main`).
