# Manual técnico — Infiniti Furniti Configurador


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Versión del documento:** 1.0 (2026-12-24)
- **Aplicación:** configurador paramétrico 3D de muebles a medida + carrito e integración de fabricación con Odoo 19 Community (el despiece es interno del fabricante; no visible al cliente).
- **Estado:** FIX-001 a FIX-024 implementados y verificados en Docker + Odoo 19 real (2026-12-24/25); costos con fee de fabricación, sitio web Odoo con enlaces a configuradores y productos de arquetipo, guardado visual de arquetipos, divisiones verticales por división horizontal y respaldo trasero configurable incluidos.
- **Documentación relacionada:** [`README.md`](../README.md), [`docs/03-architecture.md`](./03-architecture.md), [`docs/06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md), [`docs/09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md), [`docs/07-despliegue-docker.md`](./07-despliegue-docker.md), [`docs/08-next-steps.md`](./08-next-steps.md), [`docs/10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md) y [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).

---

## 1. Accesos, URLs y credenciales

### 1.1 Entorno de integración local (Docker Compose)

| Servicio | URL / ubicación | Usuario | Contraseña / credencial |
| --- | --- | --- | --- |
| **Odoo 19 (ERP / backend / admin)** | <http://localhost:8080/odoo> — login: <http://localhost:8080/web/login> | `admin` | `admin` |
| **Odoo Website / tienda** | <http://localhost:8080/> | — | — |
| **Configurador (SPA)** | <http://localhost:8080/configurador/> | — | Usa la sesión/cookie del mismo origen que Odoo |
| **BFF health** | <http://localhost:8080/api/health> | — | — |
| **Catálogo BFF** | <http://localhost:8080/api/v1/catalog> | — | — |
| **Tema BFF** | <http://localhost:8080/api/v1/theme> | — | — |
| **Carrito BFF** | `POST http://localhost:8080/api/v1/cart` | — | Requiere cabecera `Idempotency-Key` (8–128 caracteres) y `Origin` permitido |
| **PostgreSQL (red interna Docker)** | `db:5432` (no publicado al host) | `odoo` | `POSTGRES_PASSWORD` definido en `.env` (no versionado; ver `.env.example`) |
| **Token interno BFF ↔ addon Odoo** | Cabecera `X-Configurator-Token` en `/infiniti/api/v1/*` | — | `INFINITI_API_TOKEN` (Odoo) = `ODOO_ADDON_TOKEN` (BFF); valor en `.env`; no exponer |

> **Seguridad de credenciales:** `admin` / `admin` son las credenciales del entorno local de integración/pruebas. En producción cambia la contraseña de administrador de Odoo (y la de PostgreSQL/token), restringe `/odoo` y `/web/database/manager`, y no publiques `.env` ni tokens. El navegador nunca recibe credenciales de Odoo ni llama a `/infiniti/api/v1/*`: el tráfico externo `/infiniti/*` está bloqueado en Nginx (403) y solo el BFF accede por la red interna.

### 1.2 Roles de acceso a la funcionalidad de fabricación

| Grupo / perfil | Acceso |
| --- | --- |
| **Administrador** (`base.group_system`) | Menú **Configurador** completo (arquetipos, materiales, tipos, colores, tableros, cantos, herrajes, ajustes, configuraciones, retazos, despieces históricos) y configuración de fabricación. |
| **Responsable de producción** (`infiniti_manufacturing.group_infiniti_production_manager`) | Operación de fabricación con permisos de responsable MRP (`mrp.group_mrp_manager`), lectura de configuraciones, despieces históricos y empleados; asignación de responsables. |
| **Operario de taller** (`infiniti_manufacturing.group_infiniti_operator`) | Usuario MRP (`mrp.group_mrp_user`); lectura de despieces históricos y empleados; inicio/fin de sus órdenes de trabajo y filtros de taller. |
| **Usuario interno no administrador / cliente web** | Sin acceso al catálogo/configuración del **Configurador** ni a modelos internos (`infiniti.material`, `infiniti.configuration`, `infiniti.settings`, etc.). |

Para que un operario registre tiempos con su nombre: crea un `hr.employee` vinculado a su usuario de Odoo y asígnale las órdenes de trabajo; el botón **Iniciar** asigna automáticamente ese empleado si la orden no tenía responsable.

---

## 2. Arquitectura general

```text
Navegador
  └─ http://localhost:8080/configurador/        SPA React/Vite (mismo origen que Odoo)
       ├─ /api/*            ──► BFF Hono (server:3000)
       │                          ├─ valida Zod + recalcula con src/core (geometría, precio, peso, BOM, corte, snapshot de fabricación)
       │                          └─ HTTP interno con X-Configurator-Token ──► Odoo /infiniti/api/v1/*
       ├─ /infiniti/*       403 en Nginx desde el exterior
       └─ /, /odoo, /shop   ──► Odoo 19 (website_sale, sale_management, stock, mrp, hr, sale_stock, sale_mrp)
                                    ├─ addon infiniti_configurator (catálogo, configuraciones, carrito, tema)
                                    └─ addon infiniti_manufacturing (inventario, variante/BOM, despiece, centros, workorders, estados, retazos)
                                          │
                                          └─ PostgreSQL 16
```

### 2.1 Capas del repositorio

| Capa | Ruta | Responsabilidad |
| --- | --- | --- |
| **Core determinista** | `src/core/` | TypeScript puro sin React/Three/DOM: `schema.ts`, `catalog.ts`, `geometry.ts`, `validation.ts`, `wizard.ts`, `bom.ts`, `nesting.ts`, `manufacturing.ts`, `theme.ts`. |
| **Escena 3D** | `src/scene/` | Render React Three Fiber (`FurnitureScene.tsx`): materiales PBR, cotas, silueta humana realista en el piso (`humanSilhouette.ts`), apertura de cajones/puertas, liberación de recursos WebGL y registro de captura del canvas (`captureRegistry.ts`). |
| **UI** | `src/ui/` | `App.tsx`, `ConfiguratorWorkspace.tsx`, `Controls.tsx` (wizard/experto), `Fields.tsx` (renderizador genérico de campos del menú dinámico), `Inspector.tsx`, `CutPlan2D.tsx`, `CartBar.tsx`, `store.ts` (Zustand), `referenceImage.ts` (captura 3D/fallback 2D), `theme.ts`, `styles.css`. |
| **Integración cliente** | `src/integration/api.ts` | Cliente HTTP tipado del BFF con validación Zod de respuestas y errores uniformes. |
| **BFF** | `server/` | Hono sobre Node ≥ 22 (`app.ts`, `config.ts`, `index.ts`, `odoo/client.ts`, tests): catálogo/tema cacheados, carrito y snapshot de fabricación. |
| **Addon catálogo/carrito** | `odoo/addons/infiniti_configurator/` | Modelos de catálogo, configuración, retazos, API interna con token, vistas/menús **Configurador** solo `base.group_system`, tema del Website, carrito. |
| **Addon fabricación** | `odoo/addons/infiniti_manufacturing/` | Productos de inventario, variante/BOM, despiece histórico PDF, centros/mapeo, workorders/empleado/estados, consumos y retazos. |
| **Docker / proxy** | `docker/`, `Dockerfile.web`, `Dockerfile.server`, `docker-compose.yml` | Nginx SPA + `/api` + Odoo, BFF, PostgreSQL 16 y Odoo 19. |
| **Scripts de documentación** | `scripts/` | Capturas reproducibles: instructivo (`capturas-instructivo.mjs`), guía de catálogo (`capturas-guia-odoo.mjs`) y fabricación (`capturas-guia-fabricacion.mjs`). |

### 2.2 Reglas de arquitectura (AGENTS.md)

1. `src/core/` no importa React, Three ni APIs del DOM.
2. `src/scene/` concentra Three.js/R3F y libera `BufferGeometry`, `Material`, `Texture` y `WebGLRenderTarget` manuales en desmontaje.
3. `src/ui/` no habla directamente con Odoo; usa `src/integration/`.
4. `src/integration/` solo consume el BFF (sin secretos ni llamadas directas a Odoo).
5. `server/` valida y recalcula con `src/core/`; sin React/Three; sin secretos en cliente.
6. `odoo/` contiene los addons propios; sin React/Three.
7. Determinismo: mismo estado JSON + mismo catálogo ⇒ misma geometría, precio, peso, plan de corte y snapshot/hash de fabricación.
8. Validación antes de renderizar y en cada frontera (Zod + `validateConfig`).
9. Unidades internas en milímetros (`mm`); importes en centavos; UI en cm/mm según preferencia.

---

## 3. Stack tecnológico

| Componente | Versión / tecnología |
| --- | --- |
| Node.js | `>= 22.6.0` (entorno Docker de build con Node 22; verificado también con Node 24) |
| Lenguaje | TypeScript `^7.1.2` |
| Frontend | React `19.3.1`, Vite `8.4.4`, Zustand `5.1.0`, Zod `4.6.7` |
| 3D | Three.js `0.187`, `@react-three/fiber` `9.8`, `@react-three/drei` `10.7` |
| BFF | Hono `5.0.3`, `@hono/node-server` `2.1` |
| Pruebas | Vitest `5.1.2`, `playwright-core` `1.66.1` |
| Odoo | `odoo:19.0` (Community) con `website_sale`, `sale_management`, `stock`, `mrp`, `hr`, `sale_stock`, `sale_mrp`, `account`, `purchase` disponibles |
| Base de datos | PostgreSQL 16 (`postgres:16-alpine`) |
| Proxy | Nginx 1.27 (`docker/nginx.conf`) |
| PDF | Informe QWeb + `wkhtmltopdf 0.12.6.1` incluido en la imagen Odoo |

---

## 4. Modelo de dominio y datos

### 4.1 Esquema del configurador (`src/core/schema.ts`)

- `Catalog`: `version`, `currency`, `product`, `materials[]`, `materialTypes[]`, `colors[]`, `archetypes[]`, `hardware[]`, `edgeBands[]`, `pricing`, `offcuts[]`.
- `ConfiguratorState` (`schemaVersion: "3.0.0"`): unión discriminada por `type` (`under_stairs_cabinet` | `bench` en FIX-028) con `archetype`, `units` (`cm`/`mm`), `dimensions` (ancho, fondo, alto izquierdo/derecho), `params` (`topCompartment`, `interior` con `shelvesCount`/`verticalDivisionsPerShelf`/`drawersCount`/`drawerGapMm`, `backPanel`, `doors`), `materials` (principal, secundario, herraje) y `viewport` (`mode`, `stepId`, cotas, silueta humana y apertura de cajones/puertas); los estados con `stepIndex` legado se migran automáticamente a `stepId`. Los estados `2.0.0` se migran con `migrateConfiguratorState`.
- `MaterialSpec`: tipo/etiqueta, color PBR, espesor, precio/m², densidad, PBR (`roughness`, `metalness`, `textureUrl`), `boardSizes[]`, canto por defecto. `MaterialTypeSpec` añade `operationDurationMinutes` y `costPerHourCents` opcionales.
- `ArchetypeSpec`: geometría (`sloped_cabinet`/`flat_bench`), defaults y límites dinámicos (incluidos `verticalDivisionsPerShelf`, `minVerticalDivisionsPerShelf` y `maxVerticalDivisionsPerShelf`, `backPanelThicknessMode`/`backPanelThicknessMm`), `backPanelRequired`, `defaultBackPanelMaterialId`, restricciones de tipos/colores, recomendados, `referenceImageDataUrl` opcional y `fabricationFeeFixedCents` opcional.
- `PricingConfig`: margen, canto global, tablero/kerf/retazo y `assemblyDurationMinutes`/`assemblyCostPerHourCents` + `finishingDurationMinutes`/`finishingCostPerHourCents` opcionales (FIX-020).

### 4.2 Cortes y BOM (`src/core/bom.ts`, `src/core/nesting.ts`)

- `solveGeometry(state, catalog)` calcula paneles/piezas, herrajes, cotas y colisiones; incluye paneles `vertical_divider` por cada repisa y división vertical configurada (material principal, vano sobre la repisa hasta la siguiente o el techo, repartidos en el ancho interior, canto frontal) que alimentan BOM, corte, componentes, peso y costos (FIX-023).
- `buildBom(model, catalog, state)` calcula piezas, precio material/canto/herraje, **fee de fabricación** (operaciones por tipo de material + ensamblaje + acabados si hay canto + fee fijo del arquetipo), margen, peso y totales (centavos); expone también `fabricationOperations[]` con minutos, tarifa/hora y coste por operación (FIX-020).
- `optimizeFurnitureCuts` / `optimizeCutList` optimizan corte guillotina 2D con kerf, veta, retazos, variantes de tablero por material y búsqueda local determinista con semilla fija.
- Regla: las piezas no colocadas se devuelven en `unplaced`; el BFF rechaza el carrito si el snapshot de fabricación queda con piezas sin colocar.

### 4.3 Snapshot de fabricación (`src/core/manufacturing.ts`)

`buildManufacturingSnapshot(state, catalog)` devuelve un JSON determinista con:

- `schemaVersion: "1.0.0"`, `catalogVersion`, `displayName`, `archetype`, `archetypeLabel`, `units`, `dimensions`, `interior` (incluye `verticalDivisionsPerShelf`).
- `materials[]` (código, etiqueta, tipo, color PBR, espesor, tablero) y `materialTypeIds[]`.
- `pieces[]`: pieza, material, dimensiones, espesor, veta, bordes y longitud de canto; `edgeBandId` resuelto.
- `cutPlan`: `summary` + `sheets[]` con tableros, ubicaciones, retazos sobrantes y aprovechamiento.
- `components[]`: `material` en `m2`, `edgeBand` en `m`, `hardware` en `unit`; cantidades redondeadas a 3 decimales.
- `totals`: panelCount, totalAreaM2, weightKg, boardCount, freshBoardCount, remnantBoardCount, boardAreaM2, wasteAreaM2, utilizationPct.
- `costs` (FIX-020): moneda, `materialCostCents`, `edgeBandingCostCents`, `hardwareCostCents`, `materialsSubtotalCents`, `fabricationOperationsCents`, `fabricationFeeFixedCents`, `fabricationFeeCents`, `costTotalCents`, `marginPct`, `marginCents`, `totalCents` y `operations[]` (código, etiqueta, tipo de material opcional, minutos, tarifa/hora y coste).

`canonicalJson(value)` ordena claves y elimina ambigüedades; el BFF calcula `SHA-256` del JSON canónico y Odoo verifica el hash antes de crear variante/BOM/documento.

### 4.3.1 Imagen de referencia del mueble (FIX-017) y del arquetipo (FIX-018)

- **Mueble a fabricar (FIX-017):** captura del canvas 3D/fallback 2D al añadir al carrito; se guarda inmutable en `infiniti.despiece.document.reference_image*`, se adjunta como `Referencia - <MO>.<ext>` a la MO, se muestra en la configuración/MO y se incrusta en el PDF histórico.
- **Arquetipo (FIX-018) y producto de tienda (FIX-024):** cada arquetipo sincroniza un `product.template` publicado (`INF-ARCH-<CODE>`, tipo servicio, precio de referencia `website_price`) en la categoría **Muebles a medida**; su ficha muestra **Configurar este arquetipo** y oculta el carrito directo. `infiniti.archetype.reference_image` es la imagen del arquetipo y, si existe, se usa como imagen del producto.
- **Arquetipo (FIX-018):** `infiniti.archetype.reference_image` (`fields.Image`, máx. 960×720) se sube en el formulario visual **Configurador → Arquetipos**; `/infiniti/api/v1/catalog` lo expone como `referenceImageDataUrl` (data URL base64, MIME detectado con Pillow) y la tarjeta del arquetipo en el cliente muestra la imagen (`choice-card__image`) o el icono si no hay imagen. El campo es opcional y compatible con catálogos antiguos (Zod lo valida si está presente).
- **Despiece oculto al cliente (FIX-019):** el inspector del configurador no renderiza `CutPlan2D` ni la tabla de componentes; solo precio, peso, cajones y desglose comercial agregado (incluye filas **Fee de fabricación** y **Costo total**, sin operaciones por centro). El BFF/`src/core` siguen calculando BOM/corte/snapshot para costos y fabricación, y el fabricante consulta el despiece y el PDF de costos en Odoo.
- **Costos con fee de fabricación (FIX-020):** `bom.ts`/`manufacturing.ts` calculan y congelan el fee por operaciones y fee fijo; `/infiniti/api/v1/catalog` expone tarifas/hora y duraciones; el PDF histórico incluye **Costos de fabricación (uso interno)**. Detalle en [`10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md).
- **Guardado visual de arquetipos (FIX-022):** el formulario de arquetipo incluye **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** (guarda el registro pendiente y abre `/configurador/?arquetipo=<code>`); la acción exige código antes de abrir.
- **Divisiones verticales por división horizontal (FIX-023):** `interior.verticalDivisionsPerShelf` (default 1; límites 0–6 del arquetipo) en el paso 4 **Interior**; genera `verticalDivisionsPerShelf` paneles `vertical_divider` en cada división horizontal del cuerpo (nivel inferior con o sin cajones, vanos entre repisas y último vano; sin repisas ni cajones el espacio inferior es el nivel 1) y en el maletero superior cuando está activo, con etiquetas `División vertical nivel i - j`/`División vertical maletero - j`. La altura de cada panel llega exactamente a la cara inferior de la cubierta (en inclinados, a la pendiente en la x del panel), sin hueco superior. Se incluyen en geometría, despiece, snapshot, PDF, componentes, peso y costos. Validación `VERTICAL_DIVISIONS_TOO_TIGHT` si el compartimento queda <80 mm; con valor 0 no se generan divisiones.
- **Cajones en columnas, puertas, precio de referencia y listado total (FIX-025):** los cajones se dividen en `verticalDivisionsPerShelf + 1` columnas (cada celda es un frente y un kit de herraje); `doors.mode` añade puertas de tablero secundario y `FurnitureScene` las anima con `doors.opening` y `viewport.openDoorsFactor` por división horizontal (un nivel libre de cajones) o vertical (una por columna encima de los cajones), sin superponerse nunca a `drawer_front`; ambas entran en 3D/BOM/despiece/PDF/peso/costos. El precio de referencia del arquetipo/producto se recalcula desde el BOM (`referencePriceCents`) según el uso de cada tablero y Odoo actualiza `website_price` y `list_price`. `infiniti_manufacturing` v1.2.0 añade **Listado total de piezas** (`infiniti.parts.list.wizard`) para consolidar piezas/cantidades de las órdenes seleccionadas.
- **Silueta humana realista (FIX-027):** `src/scene/humanSilhouette.ts` dibuja en un `CanvasTexture` una silueta anatómica de adulto de pie (cabeza, cuello, torso, brazos, manos, piernas y pies) con los pies en el borde inferior; `FurnitureScene.tsx` la renderiza como sprite con base en `FLOOR_Y`, sombra de contacto y altura real `viewport.humanHeightCm / 100` (compensando el margen superior de la textura). Sustituye las primitivas anteriores, que flotaban sobre el piso.
- **Respaldo trasero configurable (FIX-024):** `backPanel` en el paso 5 **Materiales**; si `archetype.backPanelRequired` es `true` el toggle queda bloqueado activo (validación `BACK_PANEL_REQUIRED`), si no el cliente puede activarlo/desactivarlo. El material del respaldo sale de los permitidos por el arquetipo (color + tipo) y el espesor puede ser **igual al del mueble** (`same`, espesor del tablero principal) o **personalizado** (`custom`, 0,5–50 mm, habitual 3 mm). `solveGeometry` crea un panel `role: "back_panel"` en la trasera (ancho interior, alto hasta la cara inferior más baja de la cubierta, z en la trasera, veta vertical, sin canto) con su material/espesor; BOM, plan de corte, snapshot, PDF, componentes, peso y costos lo incluyen.

### 4.3.2 Captura y contrato de la imagen de referencia del mueble

- `FurnitureScene.tsx` configura `preserveDrawingBuffer` y registra en `src/scene/captureRegistry.ts` una función que renderiza la escena y devuelve `canvas.toDataURL("image/png")`.
- Al pulsar **Añadir al carrito**, `src/ui/referenceImage.ts` obtiene esa captura, la normaliza a JPEG (máx. 960×720, fondo neutro `#f2f0ec`, calidad 0.84) y la envía como `referenceImage: { dataUrl, source: "scene" }`. Si no hay WebGL/captura, dibuja una referencia 2D axonométrica del mueble con los paneles de `solveGeometry` (`source: "fallback"`).
- `ReferenceImageSchema` (Zod) acepta PNG/JPEG/WebP en data URL base64 hasta 1,4 M caracteres. Odoo revalida MIME, base64, tamaño (máx. 1 MB binario), imagen con Pillow y calcula SHA-256; si no llega imagen genera un PNG neutro de respaldo (`source: "placeholder"`).
- La imagen no contiene precios, credenciales ni datos personales y no altera el cálculo determinista de precio/BOM/corte.

### 4.4 Modelo de datos Odoo (`infiniti_configurator`)

| Modelo | Campos / uso |
| --- | --- |
| `infiniti.material` | Nombre, código único, tipo normalizado, color normalizado, espesor, precio/m², densidad, PBR, tablero, canto por defecto; extendido en fabricación con `product_id`. |
| `infiniti.material.type` | Tipo normalizado (código único, nombre, secuencia, descripción, activo); extendido con centro de trabajo, operación, duración y tarifa/hora efectiva vía centro (`costs_hour`). |
| `infiniti.material.color` | Color normalizado con `color_hex` `#RRGGBB` validado y propagación PBR. |
| `infiniti.archetype` | Arquetipo con geometría, defaults, límites, restricciones de catálogo, recomendados, `reference_image` (960×720, FIX-018), `fabrication_fee_fixed` (FIX-020), `website_price` y `website_product_id` (FIX-024), `back_panel_required`, `default_back_panel_material_id`, `default_back_panel_thickness_mode` y `default_back_panel_thickness_mm` (FIX-024), `default/min/max_vertical_divisions_per_shelf` (FIX-023), acción **Guardar y abrir configurador visual** (`/configurador/?arquetipo=<code>&modo=arquetipo`) y **Guardar arquetipo** (FIX-022, persiste recomendados, respaldo y referencia visual); en web sus tarjetas enlazan al configurador y a su producto de tienda (FIX-021/FIX-024). |
| `infiniti.board.size` | Variantes/lotes de tablero por material (dimensiones, lote, coste). |
| `infiniti.edgeband` | Cantos (color, espesor, precio/m); extendido con `product_id`. |
| `infiniti.hardware` | Herrajes (precio, peso); extendido con `product_id`. |
| `infiniti.settings` | Singleton lógico: moneda, producto configurable, web, margen, kerf, retazo mínimo, tablero/canto global; extendido con plantilla de fabricación, atributo y centros/duraciones. |
| `infiniti.configuration` | Configuración enviada al carrito: `config_uuid` único, pedido/línea, JSON de estado/totales (incluye fee, costo total y margen), precio, versión de catálogo, estado; extendido con snapshot/hash, variante/BOM, documento histórico y `description`. |
| `infiniti.offcut` | Retazos reutilizables; extendido con `production_id`. |
| `sale.order.line` | Campo `infiniti_configuration_id` para trazar la línea con su configuración. |

### 4.5 Modelo de datos Odoo (`infiniti_manufacturing`)

| Modelo / extensión | Uso |
| --- | --- |
| `infiniti.despiece.document` | Documento histórico inmutable: configuración, UUID, versión, `variant_key`, producto, BOM, `snapshot_json`, `snapshot_hash` SHA-256, `pdf_document` y `reference_image` (`reference_image_mime`, `reference_image_source`, `reference_image_hash`, `reference_image_filename`); unicidad `(config_uuid, version)`; `write`/`unlink` bloqueados. |
| `infiniti.manufacturing.service` (AbstractModel) | Servicio central: crear/vincula productos de inventario, plantilla/atributo, variante `INF-CFG-*`, BOM `BOM-*`, operaciones, documento/PDF, adjunto a MO, retazos. |
| `infiniti.material` / `.edgeband` / `.hardware` | Extensión con `product_id` almacenable y sincronización de coste; alta automática al crear. |
| `infiniti.material.type` | Extensión con `workcenter_id`, `operation_name`, `operation_duration_minutes`. |
| `infiniti.settings` | Extensión con `manufactured_product_tmpl_id`, `configuration_attribute_id`, `assembly_workcenter_id`, `finishing_workcenter_id`, duraciones. |
| `infiniti.configuration` | Extensión con `description`, `manufacturing_snapshot_json/hash`, `configured_product_id`, `configured_bom_id`, `despiece_document_id`, `production_ids` y `reference_image_preview` (relacionada). |
| `infiniti.offcut` | Extensión con `production_id`. |
| `mrp.bom` | Extensión con `infiniti_snapshot_hash`. |
| `mrp.production` | Extensión: `infiniti_configuration_id`, `infiniti_despiece_document_id`, `infiniti_despiece_attachment_id`, `infiniti_despiece_hash`, `infiniti_despiece_version`, `infiniti_reference_image_attachment_id`, `infiniti_reference_image` (relacionada), `infiniti_reference_image_mime`, `infiniti_business_state`, `infiniti_progress_pct`; botones **Despiece**, **Referencia** y **Configuración**; cierre bloqueado con workorders pendientes; generación de retazos al cerrar. |
| `mrp.workorder` | Extensión: `infiniti_employee_id`, `infiniti_assigned_at`, `infiniti_assigned_by_id`, `infiniti_business_state`, `infiniti_progress_pct`; autoasignación del empleado del usuario al iniciar; filtros/menús de taller. |
| `ir.attachment` | Extensión `infiniti_despiece_locked`; bloquea cambios de contenido/identidad de adjuntos históricos (permite actualizaciones técnicas de miniatura). |
| `sale.order` | Extensión `infiniti_configuration_ids`; confirma/actualiza estado de configuraciones a `ordered`/`cancel`. |

### 4.6 Datos semilla

- **Catálogo:** 7 materiales, 5 tipos de material, 7 colores, 2 arquetipos semilla (en la base local convive además `org_001` de prueba), 15 variantes/lotes de tablero, 3 cantos, 2 herrajes, producto configurable `INFINITI-CUSTOM-FURNITURE`; arquetipos semilla con fee fijo 10 USD y divisiones verticales por división horizontal por defecto 1 (límites 0–6).
- **Fabricación:** 6 centros de trabajo (`WC-MELAMINA`, `WC-MDF`, `WC-MADERA`, `WC-METAL`, `WC-ENSAMBLAJE`, `WC-ACABADOS`), mapeo inicial de los 5 tipos de material, ruta MTO activa, plantilla **Mueble configurado (fabricación)** y atributo **Configuración**.
- **Productos de inventario:** `INF-MAT-<CÓDIGO>` (m²), `INF-EDGE-<CÓDIGO>` (m), `INF-HW-<CÓDIGO>` (ud), con `standard_price` inicial tomado del catálogo.
- **Tarifas y fee (FIX-020):** fee fijo semilla 10 USD en ambos arquetipos; centros `WC-MELAMINA` 12, `WC-MDF` 14, `WC-MADERA` 16, `WC-METAL` 18, `WC-ENSAMBLAJE` 15 y `WC-ACABADOS` 13 USD/h; duraciones 30/30/40/35/45 min por tipo + ensamblaje 45 y acabados 30 (configurables en Odoo).
- **Sitio web (FIX-021):** `website_content.py` publica 10 páginas (`/`, `/fabrica`, `/muebles-a-medida`, `/guias`, `/contacto`, `/contacto-gracias`, `/privacidad`, `/terminos`, `/envios-devoluciones`, `/garantia`), menú principal, 5 categorías (`Muebles a medida`, `Organización y cajas`, `Tableros y cantos`, `Herrajes y mecanismos`, `Accesorios de organización`), 8 productos de ejemplo y un producto configurable por arquetipo activo (`INF-ARCH-<CODE>`), además de 8 productos de ejemplo (`ORG-CAJA-PLEG-30-GRIS`, `ORG-CAJA-PLEG-30-20-BEIGE`, `ORG-CAJA-PLEG-TAPA-40`, `ORG-CESTO-PLEG-40`, `ORG-SET-3-CAJAS-30`, `ORG-CAJON-MOD-5`, `HER-CORR-TEL-45`, `INS-TAB-MEL-18`) con imagen generada, descripciones, SEO, precio de ejemplo y 25 ud iniciales en `WH/Stock`; plantillas de enlaces en `views/website_templates.xml`.

---

## 5. Contratos HTTP

### 5.1 API pública del BFF (a través de Nginx, mismo origen)

| Método y ruta | Descripción | Respuesta |
| --- | --- | --- |
| `GET /api/health` | Liveness | `{ ok: true }` |
| `GET /api/v1/theme` | Tema del Website activo de Odoo (colores/fuentes) validado con Zod, cacheado TTL y con fallback `DEFAULT_THEME` | `{ version, colors, fonts }` |
| `GET /api/v1/catalog` | Snapshot validado del catálogo de Odoo | `Catalog` (`version`, `currency`, `product`, `materials[]`, `materialTypes[]` con duración/tarifa/hora, `colors[]`, `archetypes[]` con `referenceImageDataUrl`, `fabricationFeeFixedCents` y defaults/límites de `verticalDivisionsPerShelf` opcionales, `hardware[]`, `edgeBands[]`, `pricing` con tarifas de ensamblaje/acabados, `offcuts[]`) |
| `POST /api/v1/cart` | Valida con Zod + `src/core`, recalcula precio/peso/BOM/corte con fee de fabricación, construye el snapshot de fabricación y valida `referenceImage` opcional; exige `Idempotency-Key`, comprueba `Origin`, reenvía cookie/host/proto | `{ cartUrl, orderId, orderName, lineId, configurationId, totals }` (totales con fee/costo/margen) |

- Cabeceras del carrito: `Content-Type: application/json`, `Origin` permitido, `Idempotency-Key` (8–128; se convierte en `config_uuid`).
- Errores uniformes: `{ error: { code, message, details? } }` con `VALIDATION_ERROR`, `INVALID_CONFIGURATION`, `MISSING_IDEMPOTENCY_KEY`, `ORIGIN_NOT_ALLOWED`, `ODOO_UNAVAILABLE`, `ODOO_INTEGRATION_ERROR`, `INTERNAL_ERROR`.
- El payload reenviado a Odoo incluye `manufacturingSnapshot: { json, hash }` (JSON canónico y SHA-256) y, si existe, `referenceImage: { dataUrl, source }`; el snapshot contiene `costs.operations[]` (FIX-020). El navegador nunca fija precios ni costes de inventario.

### 5.2 API interna del addon Odoo (solo red interna, `X-Configurator-Token`)

| Método y ruta | Uso |
| --- | --- |
| `GET /infiniti/api/v1/health` | Salud del addon |
| `GET /infiniti/api/v1/theme` | Colores/fuentes extraídos del bundle `web.assets_frontend` del Website activo |
| `GET /infiniti/api/v1/catalog` | Serializa catálogo y ajustes |
| `POST /infiniti/api/v1/cart` | Crea/actualiza configuración, valida snapshot, crea/reutiliza variante y BOM, genera documento histórico/PDF, crea línea de pedido y devuelve enlaces/IDs |

---

## 6. Flujos funcionales

### 6.1 Configuración y carrito

1. La SPA carga `/api/v1/catalog` y `/api/v1/theme`; si la URL trae `?arquetipo=<code>` o `?archetype=<code>` (enlaces desde la web/arquetipos), preselecciona el arquetipo activo con sus valores recomendados y limpia el parámetro. La barra superior enlaza Inicio (`/`), Muebles a medida (`/muebles-a-medida`) y Tienda (`/shop`).
2. El usuario configura en wizard de 6 pasos o modo experto; `src/core/` valida límites del arquetipo, materiales permitidos y calcula geometría (repisas y divisiones verticales por división horizontal), BOM, fee de fabricación, coste/peso y plan de corte.
3. **Añadir al carrito** genera/reutiliza `Idempotency-Key`, captura la imagen de referencia del mueble (3D o fallback 2D) y llama `POST /api/v1/cart`.
4. El BFF valida, recalcula con fee y construye `manufacturingSnapshot`; Odoo verifica el hash SHA-256, valida/almacena la imagen de referencia, crea/reutiliza la variante configurada + BOM y genera el documento histórico con PDF (imagen de referencia + desglose interno de costos).
5. La línea del pedido usa la variante configurada; el precio sin impuestos (con fee de fabricación) lo fija el BFF y Odoo aplica impuestos/moneda.

### 6.1.1 Sitio web y enlaces cruzados (FIX-021)

- **Páginas:** `/` (Inicio), `/fabrica`, `/muebles-a-medida`, `/guias`, `/contacto`, `/contacto-gracias`, `/privacidad`, `/terminos`, `/envios-devoluciones` y `/garantia`; menú **Inicio · Fábrica · Muebles a medida · Tienda · Guías · Contacto · Configurar mi mueble** y pie de página propio con enlaces legales.
- **Tienda:** 5 categorías, 8 productos de ejemplo y un producto configurable por arquetipo activo publicados (`/shop`), con ficha HTML, especificaciones, SEO, imagen generada, precio de ejemplo/stock 25 ud o precio de referencia del arquetipo (editables por el negocio). Los productos de arquetipo ocultan el carrito directo y ofrecen **Configurar este arquetipo**.
- **Enlaces en productos:** cada ficha de ejemplo incluye el bloque **¿Necesitas un mueble a medida?** con enlaces a `/configurador/`, `/muebles-a-medida`, `/shop` y a los configuradores por arquetipo (`/configurador/?arquetipo=under_stairs_cabinet`, `/configurador/?arquetipo=custom_bench` y los arquetipos activos que publique Odoo). Las fichas de productos de arquetipo muestran **Configura tu … a medida** con **Configurar este arquetipo** y ocultan el carrito directo.
- **Enlaces en arquetipos:** las tarjetas de `/muebles-a-medida` y la portada enlazan al configurador visual con el arquetipo preseleccionado; en Odoo, la lista y el formulario de `infiniti.archetype` ofrecen **Guardar y abrir configurador visual** (y **Guardar arquetipo**) con el mismo deep link.
- **Capturas:** 7 capturas reales en `docs/guias/img/web/` regenerables con `npm run docs:screenshots:web` (ver [`11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md)).

### 6.2 Venta → orden de fabricación

1. Confirmar el pedido en **Ventas** dispara la ruta estándar **MTO + Manifestar/Fabricar**.
2. Se crea la MO confirmada con la variante/BOM de la configuración, el adjunto PDF del despiece, el adjunto de **imagen de referencia** (`Referencia - <MO>.<ext>`), la vista previa/ botón **Referencia** y la disponibilidad estándar de componentes.
3. El responsable planifica (**Planificar**), asigna empleado por orden de trabajo y el taller inicia/finaliza operaciones.
4. Al finalizar todas las workorders se pulsa **Producir**/**Producir todo**: consume componentes del BOM, ingresa el terminado en stock y crea retazos enlazados a la MO.
5. La entrega se valida con el picking estándar del pedido.

### 6.3 Estados de negocio y avance

| Estado de negocio | MO | Workorder |
| --- | --- | --- |
| **Pendiente** | Confirmada/draft sin planificar | Sin fechas ni empleado |
| **Planificada** | Confirmada con `is_planned` o workorders con fechas | Con fechas inicio/fin |
| **Asignada** | Todas las workorders activas con empleado | Con empleado responsable |
| **En proceso** | Estado nativo `progress`/`to_close` o workorder en progreso | Estado nativo `progress` |
| **Finalizada** | `done` | `done` |
| **Cancelada** | `cancel` | `cancel` |

### 6.4 Despiece histórico e inmutabilidad

- Cada configuración tiene un `infiniti.despiece.document` con versión, snapshot JSON, SHA-256, PDF QWeb e **imagen de referencia** (render 3D del mueble o fallback 2D/placeholder); el PDF incluye la sección *Referencia visual del mueble*.
- **El despiece es facultad del fabricante:** el cliente nunca ve piezas, cortes ni componentes en el configurador; el despiece histórico/PDF, los componentes y las operaciones se consultan en Odoo (menú **Despieces históricos**, botón **Despiece** y pestaña Componentes de la MO).
- El PDF y la imagen de referencia se adjuntan al crear la MO (`ir.attachment` con `infiniti_despiece_locked=True`).
- El documento no permite `write`/`unlink`; el adjunto bloquea cambios de contenido/identidad, pero permite actualizaciones técnicas internas (miniatura del chatter).
- El botón **Despiece** de la MO descarga el PDF; **Referencia** descarga la imagen; el menú **Configurador → Despieces históricos** (y **Fabricación → Operaciones → Despieces históricos**) permite consultarlos.
- Sin WebGL, la UI usa una referencia 2D; sin imagen en el payload, Odoo genera un PNG de respaldo (`placeholder`, también visible en el PDF/MO).

### 6.5 Centros, operaciones y mapeo

- Cada tipo de material define un centro de trabajo, nombre de operación y duración estimada.
- Al construir el BOM se generan operaciones `mrp.routing.workcenter` en el orden: una por tipo de material presente → **Ensamblaje** (si hay centro configurado) → **Acabados y canteado** (si `needsFinishing`).
- Odoo crea workorders por centro; la secuencia encadena operaciones y una MO puede involucrar varios centros.

---

## 7. Seguridad

- **Credenciales Odoo en servidor:** el BFF usa `ODOO_INTERNAL_URL` y token interno; el navegador solo ve `/api/v1/*`.
- **Aislamiento de API interna:** Nginx devuelve 403 a `/infiniti/*` desde el exterior; el addon comprueba `X-Configurator-Token` contra `ir.config_parameter` (`infiniti_configurator.api_token`).
- **Separación de permisos:** catálogo/configuración solo `base.group_system`; grupos `group_infiniti_production_manager` y `group_infiniti_operator` para taller; ACL de lectura acotada para despieces/configuraciones/empleados.
- **Validación:** Zod en BFF + `validateConfig` en core + validaciones Odoo; snapshot verificado por SHA-256; importes en centavos y precio autoritativo en servidor.
- **Inmutabilidad histórica:** documento y adjunto del despiece bloqueados a nivel de modelo; hash/versión visibles en configuración y MO.
- **CORS/Origen:** `ALLOWED_ORIGINS` limita `POST /api/v1/cart`; la cookie de sesión de Odoo viaja al BFF solo para reenviarla al addon.
- **Producción:** cambiar `admin/admin`, `POSTGRES_PASSWORD`, `INFINITI_API_TOKEN`/`ODOO_ADDON_TOKEN`; añadir TLS/HSTS, rate limit, límite de body, CSP y backup; mantener `/infiniti/*` bloqueado externamente.

---

## 8. Operación y despliegue

### 8.1 Arranque Docker (integración)

```bash
cp .env.example .env   # ajusta POSTGRES_PASSWORD, INFINITI_API_TOKEN y ALLOWED_ORIGINS
docker compose up -d --build
```

Servicios: `db` (PostgreSQL 16), `odoo` (imagen `odoo:19.0` con addons montados), `server` (BFF Hono), `web` (Nginx en `:8080`).

### 8.2 Desarrollo local

```bash
npm install
npm run test          # 97 tests (80 core + 17 BFF)
npm run typecheck
npm run build         # SPA en dist/web (base /configurador/)
npm run server:dev    # BFF en :3000
npm run dev           # SPA en :5173/configurador/ con proxy /api
```

Variables BFF: `ODOO_INTERNAL_URL`, `ODOO_ADDON_TOKEN`, `ALLOWED_ORIGINS`, `CATALOG_CACHE_TTL_MS`, `REQUEST_TIMEOUT_MS` (ver `.env.example`).

### 8.3 Instalar/actualizar addons Odoo

```bash
# Actualizar addons existentes
docker compose stop odoo
docker compose run --rm --no-deps odoo -d odoo -u infiniti_configurator,infiniti_manufacturing --stop-after-init
docker compose up -d odoo
docker compose up -d --build server web

# Instalar fabricación en una base existente que ya tenga infiniti_configurator
docker compose stop odoo
docker compose run --rm --no-deps odoo -d odoo -i infiniti_manufacturing --without-demo --stop-after-init
docker compose up -d odoo
```

- `post_init_hook` de `infiniti_manufacturing` es idempotente: crea productos de inventario, centros, mapeo, rutas y plantilla sin pisar ediciones.
- El comando de arranque de `docker-compose.yml` instala en base nueva `website_sale,infiniti_configurator,infiniti_manufacturing`.
- Migraciones del addon base: `19.0.1.1.0`, `19.0.1.2.0`, `19.0.1.4.0`, `19.0.1.5.0`, `19.0.1.7.0`, `19.0.1.8.0` (divisiones verticales), `19.0.1.9.0` (reseed del contenido web con componentes del theme) `19.0.1.10.0` (respaldo de arquetipos y productos de tienda) `19.0.1.11.0` (puertas y precios de referencia) y `19.0.1.12.0` (sentido de apertura de puertas); versión actual `infiniti_configurator` `1.12.0` e `infiniti_manufacturing` `1.2.0` (`19.0.1.1.0`, tarifas/hora de centros).

### 8.4 Documentación reproducible (capturas)

```bash
npm run docs:screenshots              # 16 PNG del instructivo (crea pedido borrador; cliente sin despiece)
npm run docs:screenshots:odoo         # 8 PNG de guía de catálogo (solo lectura)
npm run docs:screenshots:fabricacion  # 9 PNG de guía de fabricación (crea pedido/MO/E2E y completa el flujo)
npm run docs:screenshots:web          # 7 PNG del sitio web Odoo (solo lectura; verifica enlaces, deep links y productos de arquetipo)
```

Requieren Edge/Chrome/Chromium del sistema (`PLAYWRIGHT_CHROMIUM_EXECUTABLE` opcional), stack Docker activo y credenciales admin (`ODOO_ADMIN_LOGIN`/`ODOO_ADMIN_PASSWORD`, por defecto `admin`/`admin`). `docs:screenshots:fabricacion` crea datos de prueba en la base de integración desde la UI real (última ejecución verificada: `S00032`, configuración `33`, `WH/MO/00013` finalizada al 100 %, 3 operaciones, 14 piezas con 3 divisiones verticales y respaldo, 5 retazos, imagen `source=scene` hash `2b9bc075…` adjunto `999`, PDF 73,2 KB con desglose de costos).

---

## 9. Pruebas y verificación

### 9.1 Automatizadas

- `npm run typecheck`: TypeScript estricto en cliente, core, BFF y scripts.
- `npm test`: **155/155** pruebas en 15 archivos (core + BFF; incluye menú dinámico, layout de los 8 tipos nuevos, accesorios, validaciones, BOM/snapshot deterministas, pricing `used_area`/`sheet_usage`/`net_area` y selección Tipo → Modelo).
- `npm run build`: compilación de la SPA (Vite).
- `npm run server:build`: bundle ESM autocontenido del BFF.
- Validación en vivo contra Odoo 19 real mediante RPC/HTTP y E2E de capturas de fabricación.

### 9.2 Evidencia de integración real

- Base de integración con catálogo `odoo-20261225012930293624` (7 materiales, 5 tipos con duración/tarifa, 7 colores, 2 arquetipos semilla + `org_001` con fee fijo 1000 ¢, divisiones verticales por defecto 1 / límites 0–6 y respaldo requerido de 3 mm en los semilla, 15 variantes de tablero, 3 cantos, 2 herrajes, 5 categorías, 8 productos web de ejemplo y 3 productos de arquetipo publicados `INF-ARCH-UNDER_STAIRS_CABINET`/`INF-ARCH-ORG_001`/`INF-ARCH-CUSTOM_BENCH`).
- Pedidos de prueba `S00001`–`S00032`; flujo de fabricación `S00008`–`S00032` con `WH/MO/00001`–`WH/MO/00013`; última ejecución `docs:screenshots:fabricacion`: `S00032` → configuración `33` → `WH/MO/00013` finalizada al 100 %, 3 operaciones, empleado demo asignado, consumos de BOM, stock terminado y 5 retazos; PDF histórico (73,2 KB) con bloque de costos internos y bloqueo de inmutabilidad verificados; imagen de referencia `source=scene` (`image/jpeg`, hash `2b9bc075…`) adjunta a la MO (`Referencia - WH/MO/00013.jpg`, adjunto `999`) y embebida en el PDF. `totals_json` y `snapshot_json` registran `fabricationOperationsCents=2375`, `fabricationFeeFixedCents=1000`, `fabricationFeeCents=3375`, `costTotalCents=35730`, `marginCents=10719` y `totalCents=46449` (operaciones: melamina 600, ensamblaje 1125, acabados 650), 14 piezas (4 frentes de cajón en 2 columnas, 3 divisiones verticales + respaldo) y componentes actualizados. Instructivo regenerado con pedido `S00031` (configuración 32, **667,13 USD**) y 16 capturas sin despiece visible; capturas de administración regeneradas (8 PNG) con botón **Guardar arquetipo**, **Guardar y abrir configurador visual**, fee fijo, divisiones verticales, puertas y respaldo; capturas web regeneradas (7 PNG) con productos de arquetipo en tienda.
- **FIX-020 (2026-12-24):** configurador real muestra **464,49 USD** (ejemplo A, por defecto) y **264,88 USD** con deep link `?arquetipo=custom_bench` (ejemplo C), con desglose de fee/costo total/margen y sin despiece; `06-resumen.png` muestra **667,13 USD** (ejemplo B); tests **117/117**.
- **FIX-021 (2026-12-24):** páginas, tienda, menú y enlaces verificados: enlaces internos con 0 fallos; todas las páginas y fichas responden `200` y usan los componentes/snippets del theme Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc`, `bg-o-color-*`, `btn-primary`, `s_website_form`) sin colores hexadecimales fijos; `?arquetipo=custom_bench` carga Banco / mueble bajo con **264,88 USD** y limpia la URL con 0 errores de consola; 7 capturas reales regeneradas en `docs/guias/img/web/` mediante `npm run docs:screenshots:web` (solo lectura), incluidos los productos de arquetipo en `/shop`.
- **FIX-022 (2026-12-24):** formulario con **Guardar arquetipo** y **Guardar y abrir configurador visual** (`/configurador/?arquetipo=<code>&modo=arquetipo`); en modo arquetipo la SPA oculta **Añadir al carrito** y muestra **Guardar arquetipo**. Verificación Playwright/Odoo real con el arquetipo temporal `demo_visual_editor2`: repisas 3, divisiones 2, guardado con éxito y referencia JPEG persistida (26 840 bytes) expuesta en el catálogo; 403 para no administradores y 400 para configuración/código inválidos comprobados en tests; registro temporal eliminado y 0 errores de consola.
- **FIX-023 (2026-12-24):** configuración por defecto con 3 divisiones verticales (niveles 1–3, 4 frentes de cajón en 2 columnas y respaldo: 14 piezas) y **464,49 USD**; ejemplo B con maletero y 3 repisas: 5 divisiones (4 niveles + maletero) y **667,13 USD**; ejemplo E sin repisas ni cajones: 1 división (nivel 1) y **181,64 USD**; snapshot/PDF de `S00032` con piezas `División vertical nivel 1..3 - 1`, 4 frentes de cajón y `Respaldo`; componentes de material/canto actualizados; tests de geometría, validación, wizard y snapshot en verde.
- Pruebas de permisos: operario denegado en `infiniti.material`, `infiniti.configuration`, `infiniti.settings`, `infiniti.material.type`; lectura permitida de workorders, empleados y despieces.
- **FIX-018/019 (2026-12-24):** alta visual del arquetipo temporal `demo_imagen` con imagen PNG guardada y mostrada en la tarjeta del cliente (3 tarjetas, `choice-card__image` cargada, `naturalWidth > 0`), limpieza posterior; inspector del cliente sin `#cutplan-title`, sin `.cutplan` y sin textos `Despiece y cortes`/`Componentes y cantos`; `npm run docs:screenshots` regenerado (16 capturas del instructivo) y `npm run docs:screenshots:odoo` actualizado (8 capturas de catálogo).
- Nota: la base local de integración acumula pedidos/MOs de prueba y no tiene stock inicial de materias primas, por lo que los consumos dejan stock negativo hasta recibir/ajustar inventario. Es esperado en pruebas.

---

## 10. Capturas de referencia

### Configurador

![Configurador — resumen del mueble (precio, peso y desglose sin despiece)](./guias/img/06-resumen.png)

![Configurador — paso 5 con materiales y herrajes](./guias/img/05-materiales.png)

### Fabricación en Odoo

![Fabricación — orden de fabricación con despiece, estado de negocio e imagen de referencia](./guias/img/fabricacion/06-orden-fabricacion.png)

![Fabricación — documento histórico con referencia visual del mueble](./guias/img/fabricacion/08-despiece-historico.png)

![Fabricación — orden finalizada](./guias/img/fabricacion/09-orden-finalizada.png)

### Sitio web Odoo (FIX-021)

![Sitio web — inicio con hero, configurador y productos destacados](./guias/img/web/01-inicio.png)

![Sitio web — ficha de producto con enlaces a configuradores por arquetipo](./guias/img/web/06-producto-enlaces-configurador.png)

Guías completas con todas las capturas:

- [`docs/guias/instructivo-parametrizacion.md`](./guias/instructivo-parametrizacion.md) — usuario final paso a paso (16 capturas; el despiece no se muestra al cliente).
- [`docs/guias/guia-administracion-catalogo-odoo.md`](./guias/guia-administracion-catalogo-odoo.md) — catálogo en Odoo (8 capturas).
- [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) — fabricación bajo demanda (9 capturas).
- [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md) — sitio web Odoo (7 capturas en `docs/guias/img/web/`).

---

## 11. Backlog y siguiente iteración

- **FIX-001 a FIX-007:** instructivo, catálogo dinámico (tipos/colores/arquetipos/tableros/cantos), optimización de corte, tema Odoo y wizard de 6 pasos — **Hecho**.
- **FIX-008 a FIX-016:** fabricación bajo demanda en Odoo 19 Community (inventario, snapshot/BOM, despiece PDF, venta→MO, centros, empleados/estados, consumos/retazos/entrega, seguridad/E2E, guía) — **Hecho**.
- **FIX-017:** **imagen de referencia del mueble a fabricar** — **Hecho** (2026-12-24). Captura 3D/fallback 2D en el configurador, validación y almacenamiento inmutable en documento/MO, PDF con imagen, botón **Referencia** en la MO, respaldo PNG de Odoo sin imagen y verificación real (ver [`docs/08-next-steps.md`](./08-next-steps.md#fix-017--imagen-de-referencia-del-mueble-a-fabricar)).
- **FIX-018:** **imagen de referencia en el alta visual de arquetipos** — **Hecho** (2026-12-24). `infiniti.archetype.reference_image`, `referenceImageDataUrl` en catálogo y tarjeta del cliente; verificado con alta/guardado visual y limpieza.
- **FIX-019:** **despiece exclusivo del fabricante** — **Hecho** (2026-12-24). Despiece oculto en el configurador del cliente; el cálculo interno, el snapshot, el PDF histórico y los componentes en Odoo siguen activos para costos y fabricación.
- **FIX-020:** **flujo de estimación de costos con fee de fabricación** — **Hecho** (2026-12-24). Fee fijo por arquetipo + tarifas/hora de centros × duraciones, cálculo determinista en core/BFF/Odoo, snapshot/PDF con operaciones y ejemplos A–E en [`docs/10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md); pedido `S00032`/`WH/MO/00013` verificado.
- **FIX-021:** **sitio web Odoo y enlaces a configuradores** — **Hecho** (2026-12-24). Páginas, menú, 5 categorías, 8 productos de ejemplo + producto configurable por arquetipo activo publicados con componentes/snippets del theme Odoo Website (sin estilos hexadecimales fijos), enlaces en fichas de producto y arquetipos → `/configurador/?arquetipo=<code>`, botón en Odoo, barra superior del configurador y 7 capturas en `docs/guias/img/web/`; detalle en [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).
- **FIX-022:** **guardar arquetipo desde la configuración visual** — **Hecho** (2026-12-24). Botones **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** en el formulario de `infiniti.archetype`; modo arquetipo en la SPA con **Guardar arquetipo** (sin **Añadir al carrito**) que persiste recomendados y referencia visual vía `POST /api/v1/archetype` y `/infiniti/api/v1/archetype` (solo administradores); validación de código/estado y verificación real.
- **FIX-023:** **divisiones verticales por división horizontal** — **Hecho** (2026-12-24). `interior.verticalDivisionsPerShelf` (default 1; límites por arquetipo 0–6), control en paso 4, paneles `vertical_divider` en cada nivel del cuerpo (inferior con/sin cajones, vanos entre repisas, último vano) y en el maletero, con altura exacta hasta la cara inferior de la cubierta, incluidos en geometría/despiece/componentes/PDF/peso/costos; migración `19.0.1.8.0` y pedido `S00032`/`WH/MO/00013` verificado.
- **FIX-027:** **silueta humana realista apoyada en el piso** — **Hecho** (2026-12-25). `humanSilhouette.ts` con textura anatómica de persona adulta de pie, sprite con pies en `FLOOR_Y`, sombra de contacto y altura exacta 100–230 cm; verificado en 3D a 175/230 cm.
- **FIX-030..040:** **selección Tipo → Modelo, menú Odoo por tipo, arquetipos por tipo, accesorios y 10 tipos de mueble** — **Hecho en local** (2026-12-26/27). Catálogo `furnitureTypes[]`, modelos `infiniti.furniture.type/step/field`, `infiniti.archetype.furniture_type_id` con `defaults_json`/`limits_json` y migraciones `19.0.1.13.0`–`19.0.1.16.0`; 12 herrajes/accesorios con `INF-HW-*`/`INF-ACC-*`; `layoutGeometry.ts` para Organizador, Velador, Cómoda, Zapatera, Escritorio, Peinadora, Closet y Esquinero; UI `TypeModelSelector.tsx` con deep links `?tipo=`/`?arquetipo=`, `Fields.tsx` con `segmented` múltiple y `repeatable` para bahías; pruebas **152/152** y validación local Docker.
- **FIX-041..049 + ajuste 2026-12-27:** **pricing por m² usados por tablero (`used_area`), mano de obra derivada del sueldo base Ecuador (620 USD / 160 h = 3,875 USD/h), cajones/puertas, fee oculto, quote BFF, catálogo público, PDF membretado con piezas agrupadas y corrección de acentos** — **Hecho en local**. `pricing.ts` (`CostBreakdown`/`PublicQuote`), `used_area`/`sheet_usage`/`net_area`/merma, `infiniti.drawer.type`/`door.hardware.rule`/`fabrication.operation` (tarifas y nombres con acentos corregidos vía migraciones `19.0.1.18.0` y `19.0.1.19.0`), operaciones internas y fee absorbido; `/api/v1/quote`, catálogo sanitizado, carrito público, snapshot/PDF interno con `breakdown`, `infiniti_configurator` v1.20.1 e `infiniti_manufacturing` v1.6.1 (reporte con Document Layout **Bold** de Odoo, administrador **Configurador → Plantillas de impresión** `infiniti.print.template` con vista previa HTML embebida, `report.url=http://odoo:8069` para assets en Docker, piezas agrupadas por material/medida/veta/canto con **Cantidad**; listado de materiales en el resumen: completo solo en modo definición de arquetipo y resumen por material en modo cliente/petición); `customer_visible` en tipos/arquetipos; cajones homologados; 27 precios de referencia recalculados con `used_area` y tarifa de mano de obra; pruebas **152/152**.
- **FIX-029:** **motor de menú dinámico y renderizador de campos** ? **Hecho en local** (2026-12-26). `MenuStepSpec`/`FieldSpec`/`Condition`, `defaultSteps` por tipo, `viewport.stepId` con migración desde `stepIndex`, orden/visibilidad/condiciones en `src/core`, renderizador genérico `src/ui/Fields.tsx` (incluido `repeatable`), errores inline por `field_key`, modo experto en orden del tipo y `validateMenuSteps`; pruebas **133/133**.
- **FIX-028:** **tipos de mueble, estado v3 y migración** ? **Hecho en local** (2026-12-26). `src/core/furnitureTypes/` (blueprint, contrato, `allowedFieldKeys`), estado `3.0.0` con `type`/`params`, migración automática `2.0.0 → 3.0.0`, `ArchetypeSpec.typeCode` con fallback y validación `ARCHETYPE_TYPE_MISMATCH`; pruebas 123/123.
- **FIX-026:** **apertura de puertas y animación** — **Hecho** (2026-12-25). `doors.opening` (`left`/`right`/`up`/`down`), `default_door_opening`, deslizador **Abrir puertas (vista)** (`viewport.openDoorsFactor`) y giro 3D sobre bisagra; migración `19.0.1.12.0`; verificación visual de los cuatro sentidos.
- **FIX-025:** **cajones divididos, puertas, precio de referencia y listado total de piezas** — **Hecho** (2026-12-25). `doors` en estado/UI (`mode` y `opening`) y `default_door_mode`/`default_door_opening` en arquetipo; cajones en columnas con kit por celda; precio de referencia recalculado desde BOM por uso de tablero (`referencePriceCents` → `website_price` → producto); asistente **Listado total de piezas** en `infiniti_manufacturing` v1.2.0; verificado con `S00032`/`WH/MO/00013`, `S00031`, puertas horizontales/verticales y consolidación de 23 piezas en 15 líneas.
- **FIX-024:** **respaldo trasero configurable y arquetipos como productos en Odoo** — **Hecho** (2026-12-25). `backPanel` en estado/UI (material, color, tipo y espesor igual al mueble o personalizado; 3 mm habitual), panel `back_panel` en 3D/BOM/despiece/PDF/costos, campos de respaldo y `website_price`/`website_product_id` en `infiniti.archetype`, migración `19.0.1.10.0`, producto `INF-ARCH-<CODE>` publicado en `/shop` (categoría **Muebles a medida**) con CTA **Configurar este arquetipo** y carrito directo oculto; verificado con `S00032`/`WH/MO/00013` (pieza Respaldo 3 mm) y guardado visual `demo_bp_tmp` (mel-oak-18, 5 mm).

---

## 12. Limitaciones conocidas y recomendaciones

- **Una empresa/almacén:** la implementación asume una compañía; multiempresa/multi-almacén requiere añadir `company_id`/reglas y pruebas adicionales.
- **Mercado/impuestos:** moneda e impuestos de la empresa Odoo (base nueva USD + 15 % por defecto); ajustar en Odoo si el negocio usa EUR/IVA español.
- **Abastecimiento:** no se generan órdenes de compra automáticas al faltar materiales; la disponibilidad se muestra con indicadores estándar de MRP/Stock.
- **Planificación:** planificación estándar manual; sin planificador finito de capacidad avanzado.
- **Lotes/seriales:** no obligatorios en fase 1; se pueden activar en productos/operaciones si el negocio lo requiere.
- **Despiece PDF:** genera tabla de piezas/materiales/componentes, imagen de referencia y resumen de tableros; no dibuja un plano 2D acotado página a página (el layout JSON está en el snapshot; se puede ampliar en una iteración).
- **Imagen de referencia:** usa captura del canvas WebGL normalizada a JPEG (máx. 960×720) con fallback 2D/placeholder; no es un render fotorrealista de servidor ni incluye despiece 3D por pieza. Límite de 1 MB por imagen; si se necesita más resolución habrá que ajustar tamaño/límite y almacenamiento.
- **Portal cliente:** el documento histórico/PDF es interno de producción; no se publica en el portal del cliente.
- **Dominio de costos (FIX-020):** el fee de fabricación (tarifas/hora de centros × duraciones + fee fijo del arquetipo) se suma antes del margen y se congela en el snapshot/PDF; la base de materiales usa el área neta de piezas del BOM y la valoración del consumo real de tableros/retazos queda como mejora futura. Las tarifas/fee de la semilla son configurables en Odoo y deben ajustarse a costes reales; el fee no se contabiliza como ingreso separado.
- **Producción:** cambiar credenciales por defecto, activar TLS/HSTS, rate limit, backup de PostgreSQL/filestore y revisar logs.
- **`docs/nextversions/`:** la especificación de la siguiente versión quedó versionada en `a4e0032`; el backlog FIX-001 a FIX-024 está completado y verificado el 2026-12-24/25 (contenido web, respaldo configurable, arquetipos como productos y tarifas de ejemplo editables por el negocio).

---

## 13. Referencias y archivos clave

- Configurar y operar la app: [`README.md`](../README.md), [`docs/guias/instructivo-parametrizacion.md`](./guias/instructivo-parametrizacion.md).
- Administrar catálogo en Odoo: [`docs/guias/guia-administracion-catalogo-odoo.md`](./guias/guia-administracion-catalogo-odoo.md).
- Fabricación en Odoo: [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md).
- Decisiones de arquitectura: [`docs/06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md) y [`docs/09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md).
- Reglas de dominio y criterios: [`docs/02-domain-rules.md`](./02-domain-rules.md), [`docs/05-acceptance-criteria.md`](./05-acceptance-criteria.md).
- Despliegue y verificación: [`docs/07-despliegue-docker.md`](./07-despliegue-docker.md).
- Backlog: [`docs/08-next-steps.md`](./08-next-steps.md).
- Costos con fee: [`docs/10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md).
- Contenido del sitio web Odoo: [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).
- Código principal: `src/core/manufacturing.ts`, `src/core/schema.ts`, `src/ui/referenceImage.ts`, `src/ui/store.ts`, `src/scene/captureRegistry.ts`, `src/scene/FurnitureScene.tsx`, `server/app.ts`, `server/odoo/client.ts`, `odoo/addons/infiniti_configurator/controllers/api.py`, `odoo/addons/infiniti_manufacturing/`.
