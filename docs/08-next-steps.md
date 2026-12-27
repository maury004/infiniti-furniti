# 08 — Next Steps (backlog de fixes)

- **Fecha:** 2026-12-24

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Contexto:** despliegue Docker Compose activo y verificado contra Odoo 19 (`docs/07-despliegue-docker.md`). Estas tareas son la siguiente iteración; cada una tiene un **código de fix** estable para referenciarla en commits, PRs e incidencias.

## Tablero de tareas

| Código | Fix | Área | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| [FIX-001](#fix-001--instructivo-con-capturas-de-pantalla-de-la-parametrización) | Instructivo con capturas de pantalla de cada paso de parametrización | Docs / UI / E2E | Alta | Hecho |
| [FIX-002](#fix-002--colores-y-tipos-de-tablero-integrados-desde-odoo) | Colores y tipos de tablero integrados con Odoo | Odoo / Catálogo / UI / 3D | Alta | Hecho |
| [FIX-003](#fix-003--optimización-de-cortes-y-tamaños-de-tablero-por-material-en-odoo) | Optimizar cortes y parametrizar tamaños de tablero por material en Odoo | Odoo / Core / UI | Alta | Hecho |
| [FIX-004](#fix-004--tema-del-configurador-acorde-a-los-colores-de-odoo) | Tema del configurador acorde a los colores de Odoo | UI / Odoo / Nginx | Media | Hecho |
| [FIX-005](#fix-005--varios-tamaños-de-tablero-por-material) | Varios tamaños de tablero por material | Odoo / Core / UI | Alta | Hecho |
| [FIX-006](#fix-006--módulo-interno-de-odoo-para-parametrizar-arquetipos-tipos-de-material-y-colores) | Módulo interno de Odoo (solo administradores) para parametrizar arquetipos, tipos de material y colores | Odoo / Core / BFF / UI | Alta | Hecho |
| [FIX-007](#fix-007--mejorar-el-asistente-de-parametrización-de-6-pasos) | Mejorar el asistente de parametrización de 6 pasos | Core / UI / Docs | Alta | Hecho |
| [FIX-008](#fix-008--productos-de-inventario-vinculados-al-catálogo) | Productos de inventario vinculados al catálogo | Odoo / Inventario / Catálogo | Alta | Hecho |
| [FIX-009](#fix-009--variantes-fabricables-lista-de-materiales-y-plan-de-fabricación) | Variantes fabricables, lista de materiales y plan de fabricación | Core / BFF / Odoo / MRP | Alta | Hecho |
| [FIX-010](#fix-010--despiece-versionado-y-copia-pdf-inmutable-adjunta-a-la-fabricación) | Despiece versionado y copia PDF inmutable adjunta a la fabricación | Odoo / MRP / Docs | Alta | Hecho |
| [FIX-011](#fix-011--venta-confirmada-a-orden-de-fabricación-y-disponibilidad-de-materiales) | Venta confirmada a orden de fabricación y disponibilidad de materiales | Odoo / Ventas / Stock / MRP | Alta | Hecho |
| [FIX-012](#fix-012--centros-de-trabajo-operaciones-y-ruteo-por-tipo-de-material) | Centros de trabajo, operaciones y ruteo por tipo de material | Odoo / MRP / Catálogo | Alta | Hecho |
| [FIX-013](#fix-013--empleado-responsable-estados-de-negocio-y-avance-de-órdenes-de-trabajo) | Empleado responsable, estados de negocio y avance de órdenes de trabajo | Odoo / MRP / HR | Alta | Hecho |
| [FIX-014](#fix-014--consumos-cierre-de-fabricación-inventario-terminado-y-entrega-trazable) | Consumos, cierre de fabricación, inventario terminado y entrega trazable | Odoo / Stock / MRP / Ventas | Alta | Hecho |
| [FIX-015](#fix-015--seguridad-grupos-migraciones-y-pruebas-e2e-del-flujo-de-fabricación) | Seguridad, grupos, migraciones y pruebas E2E del flujo de fabricación | Odoo / Seguridad / QA | Alta | Hecho |
| [FIX-016](#fix-016--guía-de-fabricación-bajo-demanda-y-capturas-reales-en-odoo) | Guía de fabricación bajo demanda y capturas reales en Odoo | Docs / E2E | Media | Hecho |
| [FIX-017](#fix-017--imagen-de-referencia-del-mueble-a-fabricar) | Imagen de referencia del mueble a fabricar | Core / Scene / BFF / Odoo / PDF / Docs | Alta | Hecho |
| [FIX-018](#fix-018--imagen-de-referencia-en-el-alta-visual-de-arquetipos) | Imagen de referencia en el alta visual de arquetipos | Odoo / Catálogo / UI | Alta | Hecho |
| [FIX-019](#fix-019--despiece-exclusivo-del-fabricante-oculto-al-cliente) | Despiece exclusivo del fabricante (oculto al cliente) | UI / Core / Odoo / Docs | Alta | Hecho |
| [FIX-020](#fix-020--flujo-de-estimación-de-costos-con-fee-de-fabricación-y-ejemplos) | Flujo de estimación de costos con fee de fabricación y ejemplos | Core / BFF / Odoo / Docs | Alta | Hecho |
| [FIX-021](#fix-021--contenido-del-sitio-web-odoo-fábrica-insumos-y-accesorios) | Contenido del sitio web Odoo (fábrica, insumos y accesorios) | Odoo Website / Contenido | Media | Hecho |
| [FIX-022](#fix-022--guardar-arquetipo-desde-la-configuración-visual) | Guardar arquetipo desde la configuración visual | Odoo / UI / Catálogo | Alta | Hecho |
| [FIX-023](#fix-023--divisiones-verticales-por-división-horizontal-en-despiece-y-componentes) | Divisiones verticales por división horizontal en geometría, despiece y componentes | Core / UI / Odoo / Docs | Alta | Hecho |
| [FIX-024](#fix-024--respaldo-trasero-configurable-y-arquetipos-como-productos-en-odoo) | Respaldo trasero configurable y arquetipos como productos en Odoo | Core / Scene / UI / Odoo / Docs | Alta | Hecho |
| [FIX-025](#fix-025--cajones-divididos-puertas-precio-de-referencia-y-listado-total-de-piezas) | Cajones divididos, puertas, precio de referencia y listado total de piezas | Core / UI / Odoo / Docs | Alta | Hecho |
| [FIX-026](#fix-026--apertura-de-puertas-y-animación-en-el-visor) | Apertura de puertas (izquierda/derecha/arriba/abajo) y animación | Core / Scene / UI / Odoo | Alta | Hecho |
| [FIX-027](#fix-027--silueta-humana-realista-apoyada-en-el-piso) | Silueta humana realista apoyada en el piso | Scene / Docs | Media | Hecho |

Convención de commits: `fix(FIX-003): ...`, `docs(FIX-001): ...`. Al completar una tarea, actualizar su estado aquí a `Hecho` y enlazar el commit/PR.

> **Siguiente versión (fabricación en Odoo 19 Community):** FIX-008 a FIX-016 están **implementados** (addon `infiniti_manufacturing` v1.2.0, snapshot de fabricación en `src/core`/BFF, pruebas y guía con capturas). Las decisiones D-01 a D-13 quedaron resueltas con las recomendaciones de [`09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md). **FIX-017** también quedó **implementado**: imagen de referencia del mueble a fabricar (captura 3D/fallback 2D, almacenamiento inmutable, PDF y orden de fabricación). **FIX-018**, **FIX-019**, **FIX-020**, **FIX-021**, **FIX-022**, **FIX-023**, **FIX-024**, **FIX-025**, **FIX-026** y **FIX-027** quedaron **implementados** el 2026-12-24/25: imagen de referencia en arquetipos, despiece exclusivo del fabricante, flujo de costos con fee de fabricación en core/BFF/Odoo, sitio web Odoo con páginas, tienda de insumos y enlaces cruzados a los configuradores, guardado explícito del arquetipo desde la configuración visual, divisiones verticales por división horizontal en geometría/despiece/componentes, respaldo trasero configurable, arquetipos publicados como productos en Odoo, cajones divididos en columnas, puertas horizontales/verticales, precio de referencia por uso de tableros y listado total de piezas en fabricación; detalles en [`10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md), [`11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md) y las secciones FIX-022/FIX-023/FIX-024/FIX-025.

---

## FIX-001 — Instructivo con capturas de pantalla de la parametrización

**Objetivo:** generar una guía paso a paso, con capturas reales, de cómo parametrizar un mueble en el configurador.

**Alcance:**

- Recorrido completo del asistente (pasos 1–6: arquetipo, dimensiones, cubierta/maletetero, interiores, materiales, resumen) con al menos una captura por paso.
- Cubrir también: cambio **Asistente / Experto**, unidades **cm / mm**, selección de tablero principal/secundario y herrajes, vista 3D con cotas, visor de despiece 2D, precio/peso en la barra inferior, **Añadir al carrito** y verificación en `/shop/cart`.
- Dos ejemplos completos: `under_stairs_cabinet` (armario bajo escalera) y `custom_bench` (banco/mueble bajo), con valores de ejemplo y explicación de cada campo y rango válido.
- Capturas de escritorio (≥ 1440×900) y al menos una de móvil (390×844), sin credenciales, tokens ni datos personales.

**Implementación sugerida:**

- `docs/guias/instructivo-parametrizacion.md` con índice, texto por paso e imágenes en `docs/guias/img/` (`01-arquetipo.png`, `02-dimensiones.png`, … `10-carrito.png`).
- Script reproducible `scripts/capturas-instructivo.mjs` (Playwright/Chromium) que arranca sesión contra `http://localhost:8080/configurador/`, espera el `canvas` y los estados del store, pulsa/rellena los controles reales y guarda las capturas. Añadir script npm `docs:screenshots`.
- Enlazar la guía desde `README.md` y desde la propia UI (enlace discreto “¿Cómo funciona?” si aplica).

**Criterios de aceptación:**

- [x] Cada paso del asistente tiene captura y explicación de qué se configura.
- [x] La guía se puede regenerar con un solo comando con el stack Docker levantado.
- [x] Las capturas corresponden a la UI y datos reales de Odoo 19 (colores, materiales, precios en la moneda configurada).
- [x] Guía enlazada en `README.md`.

**Implementado (2026-12-24):**

- **Guía:** `docs/guias/instructivo-parametrizacion.md` con índice de 17 secciones, explicación por paso (1 Arquetipo, 2 Dimensiones, 3 Maletero, 4 Interior, 5 Materiales y herrajes, 6 Resumen), modo Asistente/Experto, unidades cm/mm, visor 3D con cotas y escala humana, despiece 2D con tabla de componentes/cantos/bordes, precio/peso, **Añadir al carrito**, verificación en `/shop/cart`, uso en móvil, dos ejemplos completos (`under_stairs_cabinet` 180×50×190/110 cm con maletero 35 cm, 3 repisas, 2 cajones; `custom_bench` 140×40×45 cm con 1 repisa y 1 cajón) con JSON importable, tabla de rangos/errores y procedimiento de regeneración.
- **Script:** `scripts/capturas-instructivo.mjs` (npm `docs:screenshots`, devDependency `playwright-core`) usa Edge/Chrome/Chromium del sistema (`PLAYWRIGHT_CHROMIUM_EXECUTABLE` opcional, `INSTRUCTIVO_BASE_URL` por defecto `http://localhost:8080`). Espera `/api/health`, catálogo y tema reales, abre un contexto limpio, interactúa con los controles reales (incluido el radio por `input[name="material-primaryId|material-secondaryId|hardware"][value=…]`), comprueba validez, tableros esperados en el despiece y errores de consola.
- **Capturas (16 PNG en `docs/guias/img/`):** `01-arquetipo`, `02-dimensiones`, `03-maletero`, `04-interior`, `05-materiales`, `05c-respaldo`, `05b-materiales-herraje`, `06-resumen`, `07-experto`, `08-unidades-mm`, `11-carrito`, `12-shop-cart`, `13-movil`, `14-movil-parametros`, `15-banco-resumen`. Escritorio 1440×900 y móvil 390×844, sin credenciales, tokens ni datos personales; el despiece no se muestra al cliente (eliminadas las antiguas capturas de despiece).
- **Verificación real (Odoo 19 + Docker):** ejecución completa de `npm run docs:screenshots` con código 0 y sin errores de consola; catálogo `odoo-20261221034152924295` (7 materiales, USD) y tema `odoo-theme-1a80d3758f79`. `/shop/cart` verificado con el pedido borrador nuevo de la última ejecución (`S00004`, línea `555,24 US$` + impuestos = `638,53 US$`). Ambas configuraciones de ejemplo válidas; el despiece del banco muestra `2070 × 2800` (grafito) y `2400 × 3050` (roble). Sin cambios en `src/`, `server/` ni `odoo/`.
- **README:** guía enlazada en Documentación y comando `npm run docs:screenshots` documentado en la puesta en marcha Docker. No se añadió enlace “¿Cómo funciona?” en la UI (el Markdown está fuera del bundle Vite/Nginx; la especificación lo indicaba como “si aplica”).

**Archivos previstos:** `docs/guias/`, `scripts/capturas-instructivo.mjs`, `package.json`, `README.md`.

---

## FIX-002 — Colores y tipos de tablero integrados desde Odoo

**Objetivo:** que colores y tipos de tablero se gestionen exclusivamente en el listado de materiales de Odoo y se reflejen en el configurador (swatches, etiquetas y escena 3D), sin valores duplicados en el frontend.

**Situación actual:** `infiniti.material` ya tiene `material_type`, `color_hex`, `roughness`, `metalness` y `texture_url`; `Controls.tsx` pinta el swatch con `colorHex`. Pero las etiquetas de tipo están duplicadas en UI (`MATERIAL_TYPE_LABELS`), Odoo no valida `color_hex`, no se muestra la textura disponible y la semilla solo cubre 3 materiales.

**Alcance:**

- **Odoo (`infiniti_configurator`):**
  - Validar `color_hex` con patrón `^#[0-9a-fA-F]{6}$` (constraint o `@api.constrains`).
  - Exponer en `/infiniti/api/v1/catalog` la etiqueta del tipo (`typeLabel`, traducida desde `material_type`) y `hasTexture`/`textureUrl`.
  - Ampliar la semilla con al menos un material por tipo (melamina, melamina texturizada, contrachapado, MDF lacado, madera maciza) y varios colores, con precios, densidad y PBR coherentes.
  - Listado de materiales en Odoo con columnas de tipo, color (widget `color`) y dimensiones de tablero si FIX-003 ya está aplicado.
- **Core / BFF:**
  - Extender `MaterialSpecSchema` con `typeLabel` opcional y `hasTexture` (compatible hacia atrás).
  - Tests de catálogo: `colorHex` inválido rechazado; `typeLabel` propagado.
- **UI / 3D:**
  - `Controls.tsx`: swatch con el color de Odoo, indicador de tipo y de textura; si hay `textureUrl`, mostrar miniatura en lugar de plano.
  - `FurnitureScene.tsx`: aplicar `colorHex`, `roughness`, `metalness` y textura desde el catálogo; liberar `Texture`/`Material` en desmontaje.
  - Contraste del texto sobre el swatch y `aria-label` descriptivo del color.

**Criterios de aceptación:**

- [x] Cambiar `color_hex`, `material_type` o `texture_url` en Odoo y recargar `/configurador/` actualiza swatch, etiqueta y escena 3D sin tocar código ni recompilar la SPA.
- [x] No queda ningún mapeo de tipos ni color de material hardcodeado en `src/ui` o `src/scene`.
- [x] Un `color_hex` inválido se rechaza en Odoo y por Zod antes de renderizar.
- [x] Tests core/BFF en verde y smoke en navegador contra Odoo real.

**Implementado (v1.1.0 del addon, 2026-12-21):**

- `infiniti.material`: `models.Constraint` `CHECK` + `@api.constrains` sobre `color_hex` (`#RRGGBB`), ayudas de `texture_url`; listado de materiales con `color_hex` y `texture_url` (oculta por defecto).
- `/infiniti/api/v1/catalog`: `typeLabel` (desde la selección `material_type` de Odoo), `hasTexture` y `textureUrl`; semilla ampliada a 7 materiales (melamina blanca/roble/grafito, MDF lacado, melamina texturizada, contrachapado y madera maciza) con migración `migrations/19.0.1.1.0/post-migrate.py` idempotente para bases existentes.
- `src/core/schema.ts`: `typeLabel` y `hasTexture` opcionales (compatibles con catálogos antiguos).
- `src/ui/Controls.tsx`: etiqueta de tipo desde Odoo, swatch con `colorHex`/miniatura de textura, código hexadecimal, badge **Textura** y `aria-label` descriptivo; eliminado `MATERIAL_TYPE_LABELS`.
- `src/scene/FurnitureScene.tsx`: material con `colorHex`/`roughness`/`metalness` y textura PBR cargada de forma diferida con fallback al color plano y liberación de recursos.
- Verificación real: escritura por RPC en Odoo de `color_hex=#7A1F2B` + `texture_url` → catálogo y UI actualizados sin rebuild (badge Textura y miniatura); `color_hex=rojo` rechazado con `El color PBR debe tener el formato hexadecimal #RRGGBB.`; valores revertidos a la semilla. `npm test` (31 tests), `npm run typecheck` y smoke sin errores de consola.

**Archivos previstos:** `odoo/addons/infiniti_configurator/models/infiniti_material.py`, `controllers/api.py`, `hooks.py`, `views/views.xml`, `src/core/schema.ts`, `src/core/__tests__/catalog.test.ts`, `src/ui/Controls.tsx`, `src/scene/FurnitureScene.tsx`.

---

## FIX-003 — Optimización de cortes y tamaños de tablero por material en Odoo

**Objetivo:** mejorar el plano de corte y permitir configurar el tamaño de tablero de cada material desde el listado de materiales de Odoo.

**Situación actual:** el nesting es una guillotina básica en `src/core/nesting.ts`; el tamaño de tablero (`default_board_width_mm` × `default_board_height_mm`) es global en `infiniti.settings`; no se puede definir por material ni se comparan estrategias de colocación.

**Alcance:**

- **Odoo (`infiniti.material`):**
  - Nuevos campos `board_width_mm` y `board_height_mm` (mm; `0` o vacío = usar el valor por defecto de `infiniti.settings`).
  - Mostrarlos y editarlos en el listado (columnas) y en el formulario de materiales; idealmente permitir varios tamaños por material (variantes de tablero por lote) con un modelo `infiniti.board.size` o campos extra, manteniendo el caso simple.
  - Extender `/infiniti/api/v1/catalog`: `boardWidthMm` / `boardHeightMm` por material y tamaño efectivo resuelto; mantener `pricing.defaultBoardWidthMm/HeightMm` como fallback.
  - Migración/actualización del addon (`-u infiniti_configurator`) y seed con tamaños por defecto.
- **Core (`src/core`):**
  - `MaterialSpecSchema`/`PricingConfigSchema`: tamaño de tablero por material (Zod, validación positiva y mínimo razonable).
  - `optimizeCutList`: elegir tamaño de tablero según material; colocar primero retazos disponibles ordenados por área; usar heurística de empaquetado tipo guillotina con evaluación de estrategias (p. ej. orden por área/alto/ancho y orientación por veta) y escoger la de menor desperdicio/menos tableros; soportar múltiples tamaños de tablero por material; mantener determinismo (desempate estable por `id`).
  - Métricas por hoja y globales: utilización %, desperdicio, retazos generados reutilizables.
  - Tests con fixtures: varios tableros, veta bloqueada, kerf, retazos, piezas que no caben y regresión de determinismo.
- **UI:**
  - `CutPlan2D` y resumen de despiece muestran el tamaño de tablero usado y permiten comparar antes/después; reflejar el material y su tamaño configurado en Odoo.

**Criterios de aceptación:**

- [x] Se puede editar el tamaño de tablero por material desde el listado de materiales de Odoo y el catálogo lo devuelve.
- [x] Dos materiales con tamaños distintos generan planos de corte acordes a su tablero.
- [x] La nueva heurística iguala o mejora (menos tableros o menos desperdicio) el fixture de referencia, con tests verdes.
- [x] El mismo estado JSON produce siempre el mismo plan de corte.
- [x] Documentado en `docs/02-domain-rules.md` / `docs/07-despliegue-docker.md`.

**Implementado (v1.2.0 del addon, 2026-12-21):**

- **Odoo (`infiniti_configurator`):**
  - `infiniti.material`: campos `board_width_mm` y `board_height_mm` (0 = usar el tablero por defecto de `infiniti.settings`), expuestos y editables en el listado y en el formulario; `models.Constraint` (`>= 0`) y `@api.constrains` rechazan valores 1–99 y negativos (válidos: `0` o `>= 100`). Nuevo campo `default_edge_band_id`.
  - Nuevo modelo `infiniti.edgeband` (código único, nombre, color `#RRGGBB` validado, espesor, precio por metro, activo), con vista de listado/formulario, acción y menú **Configurador → Cantos**; permisos de sistema y lectura para ventas.
  - Semilla: los 7 materiales tienen tamaño de tablero (2400×3050, 2070×2800 o 1220×2440) y canto por defecto; 3 tipos de canto (`pvc-white-22` 2,50/m, `pvc-oak-22` 3,20/m, `abs-graphite-22` 3,80/m). Migración idempotente `migrations/19.0.1.2.0/post-migrate.py` para bases existentes (crea cantos y completa tableros/cantos sin pisar ediciones).
  - `/infiniti/api/v1/catalog`: `edgeBands[]`, `boardWidthMm`/`boardHeightMm` efectivos por material (resueltos con fallback a `pricing.defaultBoard*`), `defaultEdgeBandId`; `version` incluye también los cantos.
- **Core (`src/core`):**
  - `schema.ts`: `EdgeBandSpecSchema`, `Catalog.edgeBands`, `MaterialSpec.boardWidthMm/boardHeightMm` (entero `>= 100` opcional) y `defaultEdgeBandId`.
  - `bom.ts`: coste de canto por longitud canteada × precio del metro del tipo de canto de la pieza (o `defaultEdgeBandId` del material, o precio global como fallback); la pieza conserva `edgeBandId`.
  - `nesting.ts`: tamaño de tablero por material (`boardSizeByMaterial` desde `catalog.materials`), evaluación determinista de estrategias por grupo y selección lexicográfica por menos piezas sin colocar, menos tableros nuevos, menor área de tablero, menos hojas y menos retazos devueltos; grupos ordenados por clave para independencia del orden de entrada. Nuevo resumen global `summary` (tableros nuevos/retazos, área usada/tablero/desperdicio, % aprovechamiento, piezas sin colocar). **Mejora posterior (2026-12-24):** cartera ampliada a 112 estrategias (7 ordenaciones × 4 heurísticas de colocación —lado corto, lado largo, área y arriba-izquierda— × 4 reglas de corte guillotina —sobrante más corto/largo, minimizar/maximizar área—) y búsqueda local determinista sobre el orden de corte (intercambios, inserciones, inversiones y bloques; semilla mulberry32 fija por grupo; presupuesto adaptativo 48–320 iteraciones; reevaluación de heurísticas/reglas al mejorar). Test añadido con lote de 7 piezas que pasa de 3 a 2 tableros de 1000×1000 mm (67,41 % de aprovechamiento, sin solapes ni piezas duplicadas, independiente del orden de entrada); 54 tests en total. Verificación 2026-12-24: `npm run typecheck`, `npm test` (54/54), `npm run build`, `npm run server:build`, `docker compose up -d --build server web` y `npm run docs:screenshots` en verde contra Odoo 19 real (capturas 09 y 16 regeneradas con el nuevo plan, pedido `S00005`, sin errores de consola).
- **UI:**
  - `CutPlan2D`: resumen global de aprovechamiento/desperdicio, tamaño de tablero en cada hoja, y tabla **Componentes y cantos** con componente, medidas, cantidad, material, veta, tipo de canto (muestra de color) y bordes canteados (Sup/Inf/Izq/Der).
  - `Controls`: cada material del catálogo muestra su tamaño de tablero; `Inspector` y `ConfiguratorWorkspace` conectan el resumen y el catálogo con el despiece.
- **Verificación real:** `npm run typecheck`, `npm test` (41/41), `npm run build` y `npm run server:build` en verde. En Odoo 19 real (migración `19.0.1.2.0` aplicada): 7 materiales y 3 cantos en `/api/v1/catalog`; escritura temporal `lac-grey-19` 1800×2600 → catálogo y UI actualizados y revertidos a 2070×2800; `board_width_mm=50`/`99`/`-5` rechazados por el addon; `pvc-oak-22` a 3,55/m → catálogo 355 c/m y revertido a 3,20/m; `color_hex=rojo` rechazado. Smoke en navegador: tableros 2400×3050 y 2070×2800 en el mismo plano, tabla de componentes con canto ABS grafito/PVC blanco y bordes, sin errores de consola. **Añadir al carrito** con la configuración mixta: línea `286.99 US$` sin impuestos, `43.05` de impuesto, `330.04` total; pedido `S00001` acumulado `565.00` + `84.75` = `649.75`.

**Archivos previstos:** `odoo/addons/infiniti_configurator/models/infiniti_material.py`, `infiniti_edgeband.py`, `infiniti_settings.py`, `controllers/api.py`, `hooks.py`, `views/views.xml`, `security/ir.model.access.csv`, `migrations/19.0.1.2.0/post-migrate.py`, `src/core/schema.ts`, `src/core/nesting.ts`, `src/core/bom.ts`, `src/core/__tests__/`, `src/ui/CutPlan2D.tsx`, `Controls.tsx`, `Inspector.tsx`, `ConfiguratorWorkspace.tsx`, `styles.css`.

---

## FIX-004 — Tema del configurador acorde a los colores de Odoo

**Objetivo:** que el configurador se sienta como la misma página que Odoo, adoptando su paleta, tipografía y estilo de componentes, sin dejar de lado la usabilidad del visor 3D.

**Situación actual:** la SPA usa un tema propio (bosque/terracota) definido en `:root` de `src/ui/styles.css`; Odoo Website usa su propia paleta (`--o-color-1..5`, colores de cabecera/footer, fuentes).

**Alcance:**

- **Odoo:** exponer los colores del Website activo (primario, secundario, fondos, texto, fuentes) mediante el catálogo o `GET /infiniti/api/v1/theme` (con cache), leyendo la configuración del `website` (variables SCSS/tema).
- **BFF:** validar el objeto `theme` con Zod y servirlo en `/api/v1/theme` o dentro de `/api/v1/catalog`; fallback seguro si Odoo no define tema.
- **UI:**
  - Sustituir los colores fijos de `styles.css` por variables CSS mapeadas a las de Odoo (`--accent`, `--bg`, `--surface`, `--ink`, `--line`, `--terracotta`/estado), aplicadas en tiempo de carga.
  - Alinear tipografía, radios de botones/inputs y estilo de barra superior/pie con Odoo (o integrar el chrome de Odoo y dejar solo el área del configurador).
  - Revisar estados hover/focus/disabled y contraste AA (texto sobre primario, botones, alertas).
  - Ajustar `CutPlan2D` y etiquetas de la escena para que no dependan de colores hardcodeados.
- **Verificación:** comparativa visual junto a `/shop` y `/` con el mismo tema; prueba cambiando el color primario en Odoo y recargando la SPA sin rebuild.

**Criterios de aceptación:**

- [x] Cambiar los colores del tema en Odoo se refleja en `/configurador/` al recargar, sin recompilar.
- [x] Contraste WCAG AA en texto, botones y mensajes de error/warning.
- [x] Aspecto coherente con Odoo Website en escritorio y móvil.
- [x] Sin errores de consola ni regresiones en 3D/despiece.

**Implementado (v1.3.0 del addon, 2026-12-21):**

- **Odoo (`infiniti_configurator`):** nueva ruta interna `GET /infiniti/api/v1/theme` (token `X-Configurator-Token`, `auth="public"`) que lee el Website activo y extrae del bundle compilado `web.assets_frontend` (SCSS + CSS con `website_id`, `unique=1` y `lang`) las variables `--o-color-1..5`, `--body-color`, `--body-bg`, `--menu`, `--footer`, `--danger`, `--warning`, `--success`, `--info`, `--font-sans-serif`, `--headings-font` y `--font-monospace`, con valores por defecto de Odoo 19 si faltan. Devuelve `{ version: "odoo-theme-<sha1 12>", colors, fonts }`; versión `1.3.0` del manifiesto, sin migración de datos.
- **Core (`src/core`):** `schema.ts` añade `ThemeSchema`/`Theme` y `DEFAULT_THEME` (Odoo 19: primario `#714B67`, secundario `#F0CDA8`, fondos `#F6F5F4`/`#FFFFFF`, texto `#212529`, fuentes Inter/Inter Tight/mono); `theme.ts` (nuevo, exportado en `index.ts`) implementa utilidades deterministas de color (`normalizeHex`, `mixHex`, `withAlpha`, `relativeLuminance`, `contrastRatio`, `pickContrastText`, `ensureContrast`) y `buildThemeTokens(theme)`, que deriva todos los tokens visuales garantizando WCAG AA: `ink` ≥ 7:1 sobre todas las superficies, `inkSoft`/`muted` ≥ 4.5:1, `accentInk`/`accentHover` ≥ 4.5:1, `terracotta` derivado de `secondary`, estados `danger`/`warn`/`success`/`info` y etiquetas del despiece y de la escena. Tests en `src/core/__tests__/theme.test.ts` (8 tests) para tema por defecto, tema personalizado, primario oscuro/claro y determinismo (53 tests en total).
- **BFF (`server`):** `OdooGateway.getTheme()` en `server/odoo/client.ts`; `ThemeService` en `server/app.ts` con caché TTL (`CATALOG_CACHE_TTL_MS`) y `GET /api/v1/theme` (`Cache-Control: no-store`) validado con Zod, con fallback a `DEFAULT_THEME` si Odoo falla o el payload es inválido (y log del error). Tests en `server/app.test.ts` (tema válido, fallback por caída, fallback por payload inválido y caché por TTL; 10 tests del BFF).
- **Integración y UI:** `fetchTheme()` en `src/integration/api.ts` valida con `ThemeSchema`; `src/ui/theme.ts` (nuevo) traduce los tokens a variables CSS (`--bg`, `--surface`, `--ink`, `--accent`, `--accent-ink`, `--accent-hover`, `--sheet-piece`, `--scene-*`, `--font-*`, …) y `applyTheme()` las escribe en `<html>` junto con `data-theme-version`; el store carga catálogo y tema en paralelo (fallback `DEFAULT_THEME`) y aplica el tema antes de `ready`. `styles.css` usa como `:root` el fallback exacto de Odoo 19, sin colores fijos fuera de `:root`, radios de controles/botones/inputs `6.4px` y barra superior/inferior y paneles alineados con Odoo; `CutPlan2D` usa clases SVG (`sheet__board`, `sheet__remnant`, `sheet__piece`, `sheet__piece-label`) con variables CSS; `FurnitureScene` lee `--scene-*`, `--font-sans` y reconstruye etiquetas al cambiar `themeVersion`.
- **Estados y contraste:** hover primario `#5F3F57` (o `--accent-hover`), disabled con `surface-2` + `ink-soft`, foco visible con `--accent-strong`; alertas de error/warning con `--danger-soft`/`--warn-soft` y sus tintas AA.
- **Verificación real en Odoo 19 + navegador:** `GET /api/v1/theme` devuelve por defecto `odoo-theme-1a80d3758f79` (`#714B67`/`#F0CDA8`). Cambiando temporalmente la paleta del Website en Odoo (`o-color-1=#0F6B5C`, `o-color-2=#E9A23B`) y regenerando assets, `/api/v1/theme` pasa a `odoo-theme-b318389d5318`; al recargar `/configurador/` **sin rebuild** se aplican `--accent #0F6B5C`, `--accent-hover #0D5A4D`, `--accent-soft #E2EDEB`, `--sheet-piece #0F6B5C` y `--terracotta #885E23`, con el despiece y los botones en verde; `/shop` y `/` muestran `--o-color-1 #0F6B5C`, fuentes Inter/Inter Tight y fondos/texto coincidentes. Revertida la personalización (sin adjuntos `/_custom`), todo vuelve a `#714B67`. También se comprobó el fallback `fallback-odoo-19` durante el arranque de Odoo. Capturas en escritorio 1440×900 y móvil 390×844, estados hover/focus/disabled verificados por `getComputedStyle` y **sin errores de consola** (solo avisos de deprecación de Three.js).
- **Calidad:** `npm run typecheck`, `npm test` (53/53), `npm run build`, `npm run server:build`, `python -m py_compile`, `-u infiniti_configurator` y `docker compose up -d --build server web` en verde.

**Archivos previstos:** `odoo/addons/infiniti_configurator/controllers/api.py`, `__manifest__.py`, `src/core/schema.ts`, `src/core/theme.ts`, `src/core/index.ts`, `src/core/__tests__/theme.test.ts`, `server/app.ts`, `server/app.test.ts`, `server/odoo/client.ts`, `src/integration/api.ts`, `src/ui/theme.ts`, `src/ui/store.ts`, `src/ui/ConfiguratorWorkspace.tsx`, `src/ui/styles.css`, `src/ui/CutPlan2D.tsx`, `src/scene/FurnitureScene.tsx`, `docs/04-lookdev-spec.md`.

---

## FIX-005 — Varios tamaños de tablero por material

**Objetivo:** permitir varios tamaños/lotes de tablero por material en Odoo y que el optimizador elija la variante o combinación de menor coste y desperdicio, respetando kerf, veta y retazos.

**Situación actual (antes de FIX-005):** cada material tenía un único `board_width_mm`/`board_height_mm` en `infiniti.material`; el optimizador solo aceptaba un tamaño por material y no podía combinar tableros grandes y pequeños ni comparar lotes por coste.

**Alcance:**

- **Odoo (`infiniti_configurator`):**
  - Nuevo modelo `infiniti.board.size` por material con código único, nombre, dimensiones en mm (`>= 100`), lote/procedencia, coste por tablero (`>= 0`, `0` = precio por m² del material), orden y activo.
  - One2many `board_size_ids` en `infiniti.material` (pestaña **Tamaños de tablero** en el formulario), menú **Configurador → Catálogo → Tamaños de tablero** y permisos de sistema/lectura ventas.
  - Semilla idempotente con varias variantes por material y migración `migrations/19.0.1.4.0/post-migrate.py`.
  - Exponer `boardSizes[]` por material en `/infiniti/api/v1/catalog` y `/api/v1/catalog`, manteniendo `boardWidthMm`/`boardHeightMm` como respaldo; la versión del catálogo incluye las variantes.
- **Core / BFF:**
  - Zod: `BoardSizeSpecSchema` y `MaterialSpec.boardSizes` (default `[]`, medidas enteras `>= 100`, coste no negativo, códigos/etiquetas no vacíos).
  - `listBoardSizes(material, pricing)` para UI y fallback al tablero del material o al global.
  - `optimizeCutList`/`optimizeFurnitureCuts`: varias variantes por material, modo fijo por variante y modo dinámico que elige la más económica que quepa; coste por tablero explícito o derivado de `pricePerM2Cents`; objetivo lexicográfico por coste de tableros nuevos, desperdicio, nº de tableros, hojas y retazos; salida determinista e independiente del orden.
  - Metadatos de hoja (`boardSizeId`, `boardLabel`, `boardLot`, `boardCostCents`) y tests de selección, combinación, coste, veta, retazos, determinismo y BFF.
- **UI:**
  - `Controls` muestra los tamaños/lotes disponibles de cada material; `CutPlan2D` indica la variante/lote elegido en cada tablero.
- **Documentación y capturas:** reglas de dominio, arquitectura, criterios de aceptación, despliegue Docker, instructivo y script de capturas adaptado a `boardSizes`.

**Criterios de aceptación:**

- [x] Se pueden definir varios tamaños/lotes de tablero por material en Odoo y el catálogo los devuelve validados.
- [x] El optimizador elige el tamaño o combinación de menor coste/desperdicio respetando kerf, veta, retazos y determinismo.
- [x] La UI muestra los tamaños disponibles y el tamaño/variante elegido en el despiece.
- [x] Variantes con medidas `1–99`, coste negativo o código duplicado se rechazan en Odoo y en Zod.
- [x] Tests core/BFF, build, despliegue Docker con `-u infiniti_configurator`, verificación RPC/API real y capturas en verde.

**Implementado (v1.4.0 del addon, 2026-12-24):**

- **Odoo (`infiniti_configurator`):**
  - Nuevo modelo `infiniti.board.size` (`infiniti_board_size.py`): `name`, `code` único, `sequence`, `material_id` (`ondelete="cascade"`), `width_mm`/`height_mm` (`>= 100`), `lot`, `cost_per_board` (`>= 0`), `active`; `models.Constraint` + `@api.constrains` con mensajes en español. `infiniti.material` añade `board_size_ids` (One2many) y conserva `board_width_mm`/`board_height_mm` como respaldo para materiales sin variantes; formulario con pestaña **Tamaños de tablero** editable.
  - Semilla `BOARD_SIZE_SEED` con 15 variantes para los 7 materiales (p. ej. `mel-white-18`: 2400×3050 Habitual, 2070×2800 Lote alternativo, 1220×2440 Lote taller; `mel-oak-18`: 2400×3050 y 1220×2440; `ply-birch-18`: 1220×2440 y 1525×2440; resto de materiales con 2 variantes cada uno), `ensure_board_sizes(env)` idempotente en `post_init_hook`, migración `migrations/19.0.1.4.0/post-migrate.py` y manifiesto `1.4.0`. Vistas de listado/formulario, acción y menú **Configurador → Catálogo → Tamaños de tablero**; permisos de sistema (CRUD) y lectura para ventas.
  - `/infiniti/api/v1/catalog`: `boardSizes[]` por material (`id`, `code`, `label`, `widthMm`, `heightMm`, `lot?`, `costPerBoardCents?` solo si `cost_per_board > 0`); `boardWidthMm`/`boardHeightMm` se mantienen como respaldo; `version` incluye `write_date` de las variantes.
- **Core (`src/core`):**
  - `schema.ts`: `BoardSizeSpecSchema`/`BoardSizeSpec` y `MaterialSpec.boardSizes` (default `[]`, compatible con catálogos antiguos).
  - `catalog.ts`: `listBoardSizes(material, pricing)` devuelve las variantes o el tablero de respaldo del material o el global.
  - `nesting.ts`: `BoardSize` ampliado (`id`, `label`, `lot`, `costCents`), `NestingOptions.boardSizesByMaterial`, `SheetLayout` con metadatos de variante y `optimizeFurnitureCuts` deriva `costCents = costPerBoardCents ?? round(areaM2 × pricePerM2Cents)` (fallback al área si no hay precio). Deduplicación por dimensiones conservando el menor coste; modos por material (cada variante fija + modo dinámico que combina la variante más económica que quepa); objetivo lexicográfico: menos piezas sin colocar → menor coste total de tableros nuevos (`freshCostScore`) → menor área de tablero (desperdicio) → menos tableros nuevos → menos hojas → menos retazos devueltos. Con un único tablero la salida es idéntica a FIX-003 y los 54 tests previos siguen pasando.
  - Tests nuevos (9): catálogo (propagación/default de `boardSizes`, rechazo de variantes inválidas y `listBoardSizes`), nesting (elección por coste, combinación de variantes, coste explícito sobre área, veta bloqueada, coste derivado/override en `optimizeFurnitureCuts` y determinismo/independencia del orden con retazos) y BFF (`boardSizes` en `/api/v1/catalog`). Total: **63 tests** (53 core + 10 BFF).
- **UI:**
  - `Controls.tsx`: cada material lista sus tamaños disponibles con `listBoardSizes` (etiqueta, dimensiones y lote; p. ej. «Tableros disponibles: Estándar · 2400 × 3050 mm (Habitual) | …»).
  - `CutPlan2D.tsx`: la cabecera de cada tablero nuevo muestra dimensiones + variante y lote elegidos (`Estándar · Habitual`) y lo incluye en el `aria-label`.
  - `scripts/capturas-instructivo.mjs`: valida que el despiece del banco muestre cualquiera de los tableros de `boardSizes` del material principal (o el respaldo legacy).
- **Verificación real (Odoo 19 + Docker):**
  - `npm run typecheck`, `npm test` (63/63), `npm run build`, `npm run server:build`, `-u infiniti_configurator` (migración `19.0.1.4.0` aplicada) y `docker compose up -d --build server web` en verde. Catálogo `odoo-20261224202221436862`, USD, 7 materiales y 15 variantes de tablero.
  - RPC contra Odoo real: `infiniti.board.size` rechaza ancho 99, alto 50, coste negativo y código duplicado con los mensajes del modelo; creación temporal `test-lac-tmp` (1800×2600, lote `Prueba`, coste 12,50) → catálogo con `costPerBoardCents: 1250` y nueva versión; actualización a coste 0 elimina `costPerBoardCents` y cambia la versión; borrado restaura las 2 variantes de `lac-grey-19` y las 15 totales; escritura inválida `width_mm=10` rechazada sin modificar el registro.
  - `npm run docs:screenshots` completo sin errores de consola: capturas 05/05b con «Tableros disponibles» y 09/16 regeneradas con los rótulos de variante/lote; ejemplo `custom_bench` usa grafito `2070 × 2800` (Estándar · Habitual) y roble `2400 × 3050` (Estándar · Habitual); pedido `S00006` verificado en `/shop/cart`. Benchmark local con 3 variantes: ~14–34 ms por grupo (media ~19,5 ms).
  - Documentado en `docs/02-domain-rules.md`, `docs/03-architecture.md`, `docs/05-acceptance-criteria.md`, `docs/07-despliegue-docker.md`, `docs/guias/instructivo-parametrizacion.md` y `README.md`.

**Archivos previstos:** `odoo/addons/infiniti_configurator/models/infiniti_board_size.py`, `infiniti_material.py`, `models/__init__.py`, `hooks.py`, `controllers/api.py`, `views/views.xml`, `security/ir.model.access.csv`, `__manifest__.py`, `migrations/19.0.1.4.0/post-migrate.py`, `src/core/schema.ts`, `catalog.ts`, `nesting.ts`, `src/core/__tests__/catalog.test.ts`, `nesting.test.ts`, `fixtures.ts`, `server/app.test.ts`, `src/ui/Controls.tsx`, `CutPlan2D.tsx`, `scripts/capturas-instructivo.mjs`, `docs/`.

---

## FIX-006 — Módulo interno de Odoo para parametrizar arquetipos, tipos de material y colores

**Objetivo:** disponer en Odoo de un módulo interno, visible solo para administradores, para definir y parametrizar arquetipos de mueble (incluidos defaults, límites y restricciones de catálogo), tipos de material y colores, sin exponerlo a clientes ni duplicar valores en el frontend.

**Situación actual (antes de FIX-006):** los arquetipos (`under_stairs_cabinet`, `custom_bench`) y los tipos de material estaban fijados en el frontend/core; el color se editaba como hexadecimal suelto en cada material; los menús del configurador tenían accesos de lectura para ventas; no existía un modelo de arquetipo ni de tipos/colores normalizados.

**Alcance:**

- **Odoo (`infiniti_configurator`):**
  - Nuevos modelos `infiniti.material.type` (tipos de material) e `infiniti.material.color` (colores con hexadecimal validado y propagación PBR a sus materiales).
  - Nuevo modelo `infiniti.archetype` con geometría, valores recomendados, límites de dimensiones/maletero/interior, tipos y colores permitidos y materiales/herraje recomendados; validaciones de coherencia y código único.
  - `infiniti.material` enlaza tipo y color normalizados manteniendo sincronizadas las columnas heredadas `material_type`/`color_hex`.
  - Seguridad exclusiva para `base.group_system` (accesos de modelo y menús **Configurador**), sin accesos para ventas ni usuarios internos no administradores. Vistas de listado y formulario para los nuevos modelos; menús en **Configurador → Arquetipos** y **Configurador → Catálogo → Tipos de material / Colores de material**.
  - Semilla idempotente (5 tipos, 7 colores, 2 arquetipos), migración `migrations/19.0.1.5.0/post-migrate.py`, manifiesto `1.5.0` y API de catálogo ampliada.
- **Core / BFF:**
  - Esquemas Zod y catálogo dinámicos para `materialTypes[]`, `colors[]`, `archetypes[]` y `colorId`/`colorLabel` en materiales, con fallbacks integrados (`BUILT_IN_ARCHETYPES`, `BUILT_IN_MATERIAL_TYPES`) para catálogos antiguos.
  - Validación con límites y restricciones del arquetipo activo; creación de estado inicial y normalización de estados persistidos/importados frente al catálogo; nombre del pedido en el BFF con la etiqueta del arquetipo del catálogo.
- **UI:**
  - Tarjetas de arquetipo dinámicas (icono, descripción, medidas recomendadas y geometría), etiquetas de tipo/color desde Odoo y filtrado de materiales por tipo/color permitidos por el arquetipo.
- **Documentación y pruebas:** dominio, arquitectura, criterios de aceptación, despliegue, instructivo, tests core/BFF y verificación real contra Odoo 19.

**Criterios de aceptación:**

- [x] Los menús y modelos del configurador solo son accesibles a administradores (`base.group_system`); un usuario interno no administrador no ve el menú ni puede leer los modelos del catálogo.
- [x] Se pueden crear/editar arquetipos, tipos de material y colores desde Odoo con validaciones de límites, defaults, códigos únicos, hexadecimal y materiales recomendados permitidos.
- [x] `/infiniti/api/v1/catalog` y `/api/v1/catalog` exponen `materialTypes[]`, `colors[]`, `archetypes[]` y `colorId`/`colorLabel`; un arquetipo nuevo aparece en el configurador al expirar la caché del BFF sin recompilar la SPA.
- [x] El core valida usando los límites y restricciones del arquetipo y mantiene compatibilidad con catálogos antiguos mediante fallbacks.
- [x] Cambiar el color de un color de material propaga el hexadecimal a sus materiales; cambiar el código de un tipo actualiza la columna heredada de sus materiales.
- [x] Tests core/BFF en verde, migración `19.0.1.5.0`, verificación real contra Odoo 19 y documentación actualizada.

**Implementado (v1.5.0 del addon, 2026-12-24):**

- **Odoo (`infiniti_configurator`):**
  - `models/infiniti_material_type.py`: `infiniti.material.type` (`name`, `code` único con patrón `^[a-z0-9][a-z0-9_]*$`, `sequence`, `description`, `active`, One2many `material_ids`). Al renombrar `code`, propaga el nuevo código a `material_type` (heredado) y `material_type_id` de sus materiales.
  - `models/infiniti_material_color.py`: `infiniti.material.color` (`name`, `code` único, `sequence`, `color_hex` con constraint `CHECK` + `@api.constrains` `#RRGGBB`, `active`, One2many `material_ids`). Al cambiar `color_hex`, propaga el color PBR a sus materiales con contexto `infiniti_skip_taxonomy_sync`.
  - `models/infiniti_archetype.py`: `infiniti.archetype` con `name`, `code` único, `sequence`, `description`, `icon`, `geometry` (`sloped_cabinet`/`flat_bench`), `active`, valores recomendados (`default_*`), límites (`min_*`/`max_*` de ancho, fondo, altura, maletero, repisas, cajones y holgura), M2M `allowed_material_type_ids`/`allowed_color_ids` (vacío = todos) y M2O `default_primary_material_id`/`default_secondary_material_id`/`default_hardware_id`. Validaciones: límites positivos y mínimo ≤ máximo, contadores no negativos, recomendados dentro de rango, arquetipo recto con alturas recomendadas iguales y materiales recomendados dentro de los tipos/colores permitidos.
  - `models/infiniti_material.py`: añade `material_type_id` y `color_id` (M2O, `ondelete="restrict"`) sincronizados con `material_type` y `color_hex` en `create`/`write`. `material_type` pasa de `Selection` a `Char` («Código de tipo (heredado)») para admitir tipos personalizados sin que falle la validación estricta de selecciones de Odoo 19; el catálogo resuelve la etiqueta con `_DEFAULT_MATERIAL_TYPE_LABELS` y los nombres de `infiniti.material.type`.
  - Semilla en `hooks.py`: 5 tipos (`melamine`, `textured_melamine`, `plywood`, `mdf_lacquered`, `solid_wood`), 7 colores (`white` `#F2EFE8`, `oak` `#B88A5A`, `graphite` `#5B5F66`, `grey` `#C9C7C1`, `antracite` `#3A3D42`, `birch` `#D9B77C`, `solid_oak` `#9C6B3F`) y 2 arquetipos (`under_stairs_cabinet` ◺ `sloped_cabinet`, `custom_bench` ▭ `flat_bench`) con sus defaults, límites y recomendados; `assign_material_taxonomy` enlaza los 7 materiales existentes y `migrations/19.0.1.5.0/post-migrate.py` lo reaplica de forma idempotente en bases existentes.
  - Seguridad y vistas: `security/ir.model.access.csv` restringe los 10 accesos de modelo (incluidos los 3 nuevos) a `base.group_system`, sin accesos `*_sales`; todos los menús **Configurador** llevan `groups="base.group_system"`. Vistas lista/formulario de tipos, colores y arquetipos; el formulario de material muestra `material_type_id`/`color_id` y mantiene oculto el código heredado.
  - `controllers/api.py`: `/infiniti/api/v1/catalog` añade `materialTypes[]` (`id`, `code`, `label`), `colors[]` (`id`, `code`, `label`, `colorHex`) y `archetypes[]` (metadatos, `defaults`, `limits`, `allowedMaterialTypeIds`, `allowedColorIds` y recomendados opcionales); los materiales añaden `colorId`/`colorLabel` y resuelven `type`/`typeLabel`/`colorHex` desde los modelos normalizados con respaldo en los campos heredados. La `version` incluye `write_date` de tipos, colores y arquetipos.
- **Core / BFF:**
  - `schema.ts`: `MaterialTypeSpecSchema`, `MaterialColorSpecSchema`, `ArchetypeSpecSchema` (geometría, defaults, límites, restricciones y recomendados) con validación de coherencia; `ArchetypeId` y `MaterialType` pasan a `string`; `Catalog.materialTypes/colors/archetypes` con default `[]`; `MaterialSpec` añade `colorId`/`colorLabel`.
  - `catalog.ts`: `BUILT_IN_MATERIAL_TYPES` y `BUILT_IN_ARCHETYPES` como respaldo; helpers `listArchetypes`, `findArchetype`, `requireArchetype`, `listMaterialTypes`, `findMaterialType`, `materialTypeLabel`, `listMaterialColors` (deriva colores de materiales si el catálogo es antiguo), `materialColorLabel`, `isMaterialAllowedForArchetype` y `listMaterialsForArchetype`; `createDefaultState(catalog, archetypeId?)` usa defaults, límites, restricciones y recomendados del arquetipo.
  - `validation.ts`: `UNKNOWN_ARCHETYPE`, `MATERIAL_TYPE_NOT_ALLOWED` y `MATERIAL_COLOR_NOT_ALLOWED`; los rangos de dimensiones, maletero, repisas, cajones y holgura se toman del arquetipo activo; una restricción de color exige material con `colorId` normalizado.
  - BFF: `describeConfiguration` usa `findArchetype(catalog, state.archetype)?.label` para el nombre de línea/pedido.
- **UI:** `Controls.tsx` pinta las tarjetas de arquetipo desde el catálogo (icono, descripción, medidas recomendadas, geometría), muestra los límites del arquetipo, filtra materiales por tipo/color permitidos con nota de filtrado y usa etiquetas dinámicas de tipo/color; `ConfiguratorWorkspace.tsx` y `format.ts` sustituyen `ARCHETYPE_LABELS` por `archetypeLabel(catalog, id)`; `store.ts` normaliza estados persistidos/importados con `normalizeStateForCatalog` antes de validarlos.
- **Tests:** nuevos/ampliados en `catalog.test.ts`, `geometry.test.ts` y `server/app.test.ts` (catálogos legados sin arquetipos/tipos/colores, rechazo de arquetipos incoherentes, etiquetas dinámicas, filtrado por tipo/color, límites del arquetipo, arquetipo dinámico recto, creación de estado por arquetipo, rechazo de materiales no permitidos y etiqueta de arquetipo en el pedido). Total del proyecto: **90 tests** (76 core + 14 BFF).
- **Verificación real (Odoo 19 + Docker, 2026-12-24):** script temporal de verificación con **23/23 comprobaciones OK**: módulo `19.0.1.5.0` instalado; semillas 7 materiales / 5 tipos / 7 colores / 2 arquetipos; todos los materiales enlazados a tipo y color; 10 accesos solo `base.group_system` y 0 accesos `*_sales`; menú **Configurador** (con Arquetipos, Tipos de material, Colores de material) visible para administrador en `/web/webclient/load_menus` y oculto para un usuario interno no administrador; usuario interno sin permisos de lectura en material, tipo, color y arquetipo; RPC rechaza límites incoherentes, recomendado fuera de rango y material recomendado de color no permitido; color/tipo/material temporales sincronizan `color_hex`, `material_type` y `material_type_id`, y escribir el color propaga el nuevo hexadecimal; arquetipo temporal visible en `/api/v1/catalog` y ausente tras borrarlo y expirar el TTL del BFF; limpieza de registros temporales. Catálogo real `odoo-20261224204210425648` (USD, 7 materiales, 5 tipos, 7 colores, 2 arquetipos con iconos `◺`/`▭`).
- **Calidad:** `npm run typecheck`, `npm test` (90/90), `npm run build`, `npm run server:build`, `-u infiniti_configurator` (migración `19.0.1.5.0`), `docker compose up -d --build server web` y `npm run docs:screenshots` en verde.
- **Guía de administración:** nuevo [`docs/guias/guia-administracion-catalogo-odoo.md`](./guias/guia-administracion-catalogo-odoo.md) con el procedimiento paso a paso (tipos, colores, materiales, arquetipos, verificación, errores y checklist) y 8 capturas reales del menú **Configurador** en `docs/guias/img/odoo/`, regenerables con `npm run docs:screenshots:odoo` (`scripts/capturas-guia-odoo.mjs`, solo lectura en Odoo).

**Archivos previstos:** `odoo/addons/infiniti_configurator/models/infiniti_material_type.py`, `infiniti_material_color.py`, `infiniti_archetype.py`, `infiniti_material.py`, `models/__init__.py`, `hooks.py`, `controllers/api.py`, `views/views.xml`, `security/ir.model.access.csv`, `__manifest__.py`, `migrations/19.0.1.5.0/post-migrate.py`, `src/core/schema.ts`, `catalog.ts`, `validation.ts`, `src/core/__tests__/`, `server/app.ts`, `server/app.test.ts`, `src/ui/Controls.tsx`, `ConfiguratorWorkspace.tsx`, `format.ts`, `store.ts`, `docs/`.

---

## FIX-007 — Mejorar el asistente de parametrización de 6 pasos

**Objetivo:** evaluar y mejorar el wizard actual de 6 pasos (Arquetipo, Dimensiones, Maletero, Interior, Materiales, Resumen) para que guíe mejor, use límites y catálogo dinámicos de Odoo, muestre problemas donde se originan y evite avanzar con errores bloqueantes.

**Situación actual (antes de FIX-007):** el asistente mostraba rangos fijos en los controles, no indicaba el estado de cada paso, permitía pulsar **Siguiente** aunque el paso tuviera errores, no ofrecía recargar los valores recomendados del arquetipo ni conservaba/normalizaba el estado al cambiar de arquetipo o catálogo; el paso Resumen no listaba materiales ni accesos directos a cada paso.

**Alcance:**

- **Core (`src/core/wizard.ts`):**
  - Definición única de pasos (`WIZARD_STEPS`), cambio de arquetipo conservando medidas e interior actuales ajustados a los nuevos límites, carga de valores recomendados, normalización frente al catálogo y clasificación de incidencias por paso.
  - Estados por paso (`ok`/`warning`/`error`) y bloqueo de avance solo por errores.
- **UI (`src/ui/Controls.tsx`, `styles.css`, `store.ts`):**
  - Controles con mínimos/máximos dinámicos del arquetipo, tarjetas de arquetipo con recomendados, botón **Cargar valores recomendados**, filtrado de materiales y problemas inline por paso.
  - Puntos de paso con estado, **Siguiente** deshabilitado si el paso actual tiene errores, Resumen con materiales, estado por paso y accesos **Ir al paso**, y normalización de estados persistidos/importados.
- **Pruebas, capturas y documentación:** tests específicos de `wizard.ts`, regeneración de capturas del instructivo y actualización de guías.

**Criterios de aceptación:**

- [x] Los 6 pasos muestran su estado (correcto/aviso/error) y los errores del paso actual se listan inline.
- [x] **Siguiente** se bloquea solo si el paso actual tiene errores bloqueantes; los avisos no bloquean.
- [x] Cambiar de arquetipo conserva las medidas e interior actuales ajustándolos a los nuevos límites y no resetea repisas/cajones; **Cargar valores recomendados** aplica los defaults del arquetipo conservando unidades y vista.
- [x] Los límites de dimensiones, maletero e interior salen del arquetipo del catálogo; los materiales se filtran por tipo/color permitidos.
- [x] El paso Resumen lista materiales seleccionados, estado por paso y accesos **Ir al paso**; un estado persistido/importado obsoleto se normaliza y valida antes de aplicarse.
- [x] Tests core/UI (90 en total), build, capturas regeneradas y verificación real en navegador contra Odoo 19.

**Implementado (2026-12-24):**

- **Core (`src/core/wizard.ts`, exportado en `index.ts`):**
  - `WIZARD_STEP_IDS`/`WIZARD_STEPS` (Arquetipo, Dimensiones, Maletero, Interior, Materiales, Resumen) con títulos y ayudas; `activeArchetypes(catalog)` con fallback integrado.
  - `clampStateToArchetype`: ajusta dimensiones, altura de maletero, repisas, cajones, holgura y materiales al arquetipo (en `flat_bench` iguala las alturas); reasigna materiales no permitidos al recomendado o al primero permitido evitando que principal y secundario coincidan si hay alternativa.
  - `switchArchetype`: cambia de arquetipo conservando medidas, maletero e interior actuales (ajustados a límites) y materiales si siguen permitidos; ignora arquetipos desconocidos.
  - `applyArchetypeDefaults`: carga los valores recomendados del arquetipo (creados con `createDefaultState(catalog, archetypeId)`) conservando `units` y `viewport`.
  - `normalizeStateForCatalog`: corrige arquetipo inactivo/eliminado (usa el primer arquetipo activo), límites, materiales, `humanHeightCm` (100–230), `openFactor` (0–1) y `stepIndex` (0–5).
  - `issueStep`, `getStepIssues`, `getStepStatuses` y `stepHasBlockingErrors`: asignan cada incidencia a un paso (campos `dimensions`, `topCompartment`, `interior`, `materials`, `archetype`, `viewport` y códigos como `DRAWER_EXCEEDS_SLOPE`, `TOP_COMPARTMENT_TOO_TALL`, `MATERIAL_COLOR_NOT_ALLOWED`, etc.) y calculan el peor estado del paso.
- **UI (`src/ui/Controls.tsx`, `styles.css`):**
  - Paso 1: tarjetas dinámicas con icono, descripción, dimensiones recomendadas y geometría; botón **Cargar valores recomendados**; nota con los límites del arquetipo y aviso si filtra materiales por tipo/color.
  - Pasos 2–4: mínimos, máximos, pasos de deslizador y ayudas salen de `archetype.limits`; en arquetipos rectos se muestra un único **Alto** sincronizado; el paso 4 muestra el mínimo/máximo de holgura del arquetipo.
  - Paso 5: materiales filtrados con `listMaterialsForArchetype`, nota de filtrado con etiquetas de tipo/color, etiquetas dinámicas `materialTypeLabel`/`materialColorLabel` y badge de color.
  - Paso 6: ficha rápida con fila de **Materiales** (principal, secundario y herraje), lista de los 6 pasos con estado y botón **Ir al paso** (pasos 1–5), opciones de vista y comprobaciones globales.
  - Navegación: puntos de paso con clases/estado (`ok`/`warning`/`error`, `data-status`, `title` y `aria-label`), incidencias inline bajo el control en cada paso (también en modo Experto) y **Siguiente →** deshabilitado con `title` explicativo si el paso actual tiene errores; se conservan los selectores existentes (`input[name="archetype"]`, `.choice-card`, `aria-label="Paso N: …"`, `/^Siguiente/`, `.issues-empty`, `.stepper-field`, radios de materiales/herraje, `#cutplan-title`).
  - Estilos nuevos para estados de paso, metas de tarjeta de arquetipo, acciones de arquetipo, fila ancha de ficha rápida, lista de revisión por pasos, nota de filtrado y ajustes responsive a 420 px.
  - `store.ts`: al inicializar y al importar JSON se normaliza el estado con `normalizeStateForCatalog` antes de validar; si es válido se persiste ya normalizado.
- **Tests:** nuevo `src/core/__tests__/wizard.test.ts` (10 tests): títulos de pasos, cambio de arquetipo conservando medidas/interior, arquetipo desconocido, ajuste a límites/restricciones, valores recomendados conservando unidades/vista, normalización de estado obsoleto, normalización sin cambios de un estado válido, clasificación de incidencias por paso y bloqueo, todos los pasos correctos y arquetipo inactivo. Total del proyecto: **90 tests** (76 core + 14 BFF).
- **Verificación real (Odoo 19 + Docker, 2026-12-24):** `npm run typecheck`, `npm test` (90/90 en 7 archivos), `npm run build`, `npm run server:build`, `docker compose up -d --build server web` y `npm run docs:screenshots` en verde. Capturas del instructivo regeneradas contra el catálogo real `odoo-20261224204210425648` (18 PNG en `docs/guias/img/`, 17 actualizadas) con el flujo de 6 pasos, carrito real verificado en `/shop/cart` (pedido `S00007`) y sin errores de consola; revisadas visualmente `01-arquetipo.png`, `05-materiales.png` y `06-resumen.png` con las nuevas tarjetas, filtros y resumen por pasos.

**Archivos previstos:** `src/core/wizard.ts`, `src/core/index.ts`, `src/core/__tests__/wizard.test.ts`, `src/ui/Controls.tsx`, `src/ui/store.ts`, `src/ui/styles.css`, `docs/guias/img/`, `docs/guias/instructivo-parametrizacion.md`, `docs/`.

---

## FIX-008 — Productos de inventario vinculados al catálogo

**Estado:** Hecho (siguiente versión). **Decisiones previas:** D-01, D-03, D-04, D-11, D-12. **Depende de:** —.

**Objetivo:** que cada material, canto y herraje del catálogo del configurador esté vinculado a un producto almacenable de Odoo con unidad de medida, coste y existencias, sin duplicar precios ni exponer costes al navegador.

**Alcance propuesto:**

- **Odoo / inventario:**
  - Añadir `product_id` (M2O `product.product`, `ondelete="restrict"` o `set null` si no hay stock) a `infiniti.material`, `infiniti.edgeband` y `infiniti.hardware`; si D-03 elige tablero por unidad, vincular también las variantes de tablero (`infiniti.board.size`).
  - Alta/vinculación idempotente en `post_init_hook` y migración de actualización desde v1.5.0: productos `is_storable`, referencia interna desde el código del catálogo, categoría de inventario, UoM (`m²`, `m`, `ud` según D-03) y coste (`standard_price`) según D-04.
  - Constraint de unicidad para no crear productos duplicados; marcar/archivar productos cuando el registro de catálogo quede inactivo sin borrar histórico; permitir al administrador sustituir el producto enlazado.
  - Vistas de administración del **Configurador** con columna/enlace al producto y botón **Abrir producto**; sin conceder acceso a usuarios de tienda.
- **Core / BFF:**
  - Mantener los precios de venta del catálogo tal como los calcula hoy `src/core/`; no enviar costes, existencias ni identificadores internos de coste al navegador.
  - Si el snapshot de fabricación (FIX-009) necesita la referencia de producto/UoM, añadirla al contrato interno sin romper `POST /api/v1/cart` ni la idempotencia.
- **Pruebas y documentación:** tests de enlace/actualización de coste y no duplicación (RPC contra Odoo real), migración idempotente, actualización de `docs/06`, `docs/07` y guía de administración.

**Criterios de aceptación:**

- [ ] Los materiales, cantos y herrajes del catálogo (semilla y nuevos) tienen producto de inventario almacenable o una vinculación manual explícita.
- [ ] El alta/actualización no duplica productos y conserva enlaces existentes.
- [ ] Las existencias y el coste se consultan en Odoo; el navegador sigue sin recibir precios de coste ni credenciales.
- [ ] Existen pruebas de regresión del catálogo/carrito y de la migración desde la versión anterior.

**Archivos previstos:** modelos de catálogo del addon, nuevo addon o extensión según D-12, `hooks.py`, migración, vistas, `security/`, `docker-compose.yml`, `docs/`.

---

## FIX-009 — Variantes fabricables, lista de materiales y plan de fabricación

**Estado:** Hecho. **Decisiones previas:** D-01, D-02, D-03, D-04, D-06, D-12. **Depende de:** FIX-008.

**Objetivo:** convertir cada configuración vendible en un producto/variante almacenable con una lista de materiales (BOM) determinista y un snapshot de ingeniería reutilizable, de modo que la misma configuración JSON produzca siempre la misma variante, el mismo BOM y el mismo plan de fabricación.

**Alcance propuesto:**

- **Core (TS puro, sin React/DOM/Three):**
  - Nuevo módulo de plan de fabricación, por ejemplo `src/core/manufacturing.ts`: a partir del estado validado, el catálogo y el plan de corte (`solveGeometry` + `buildBom` + `optimizeFurnitureCuts`), derivar de forma determinista los componentes por UoM (tableros/material en m² o tableros, canto en m, herraje en ud), los tipos de material presentes, las piezas y un hash canónico del snapshot.
  - Tests unitarios de determinismo, orden estable, redondeos de UoM y rechazo de configuraciones sin despiece válido.
- **BFF:**
  - En `POST /api/v1/cart`, tras validar y recalcular, construir el snapshot de fabricación (D-06) y enviarlo a Odoo junto con la configuración; conservar la idempotencia por `Idempotency-Key`/`config_uuid` y el precio autoritativo del servidor.
  - Serialización/validación Zod del snapshot y manejo de errores uniforme si el catálogo no permite generar BOM.
- **Odoo / MRP:**
  - Plantilla de mueble configurado almacenable con ruta **Fabricar** y variante por configuración única (hash) según D-02, oculta de la tienda pública y con código/nombre legibles.
  - BOM específico de la variante (`mrp.bom` + líneas de componentes enlazadas a los productos de FIX-008) generado desde el snapshot; no crear BOM/línea si el despiece no es válido.
  - Campos en `infiniti.configuration`: snapshot de fabricación JSON, hash, versión, variante/producto y BOM; reutilización de variante/BOM para configuraciones idénticas.
  - Configuración administrable de categoría/ruta/atributo técnico y migración de configuraciones existentes.
- **Pruebas y documentación:** tests core/BFF/Odoo (misma configuración → misma variante/BOM; configuración distinta → otra; carrito idempotente), actualización de `docs/02`, `docs/06`, `docs/07` y `docs/09` (marcar decisiones aceptadas).

**Criterios de aceptación:**

- [ ] Toda configuración fabricable tiene snapshot, producto/variante y BOM vinculados; una configuración inválida no los crea.
- [ ] El mismo estado JSON y catálogo produce siempre el mismo hash, variante, BOM y componentes.
- [ ] La variante es almacenable, tiene ruta de fabricación y el BOM enlaza los productos de inventario correctos con UoM y cantidades.
- [ ] El precio de la línea sigue viniendo del recálculo del BFF; el navegador no fija precios ni conoce el coste interno.

**Archivos previstos:** `src/core/manufacturing.ts`, `src/core/__tests__/manufacturing.test.ts`, `src/core/index.ts`, `src/core/schema.ts`, `server/app.ts`, `server/app.test.ts`, `server/odoo/client.ts`, modelos/vistas/migraciones del addon, `docs/`.

---

## FIX-010 — Despiece versionado y copia PDF inmutable adjunta a la fabricación

**Estado:** Hecho. **Decisiones previas:** D-01, D-06, D-07, D-12. **Depende de:** FIX-009.

**Objetivo:** conservar una versión histórica e inmutable del despiece de cada configuración y adjuntar una copia PDF consultable a la orden de fabricación, de forma que cambios posteriores del catálogo, del estado o de la configuración no alteren el documento de una fabricación ya creada.

**Alcance propuesto:**

- **Odoo / documento histórico:**
  - Modelo de documento/versión de despiece (`infiniti.despiece.document` o equivalente) con: configuración, variante, versión, snapshot JSON canónico, hash SHA-256, binario PDF, fecha/autor, estado y unicidad por configuración+versión.
  - Generación de PDF con informe QWeb de Odoo desde el snapshot (D-07): piezas con dimensiones/espesor/veta, material, cantos, herrajes, resumen y layout de tableros, versión, fecha, hash y datos de pedido/configuración; sin precios ni datos personales.
  - Adjunto `ir.attachment` en la orden de fabricación al recuperar el despiece, con botón **Despiece** en la MO y campos de trazabilidad (`infiniti_despiece_document_id`, versión, hash).
  - Inmutabilidad: no sobrescribir el JSON/PDF ni el adjunto histórico; bloquear escritura/borrado desde la UI con reglas/override y verificar hash; versiones nuevas solo bajo acción explícita y nunca reemplazan el adjunto de una MO existente.
- **Vínculo con fabricación:** recuperar el despiece correspondiente a la variante/configuración al crear la MO o al adjuntarlo; si falta, error claro o marca visible según D-05/D-06.
- **Pruebas y documentación:** tests de creación/consulta, hash estable, inmutabilidad tras cambio de catálogo, permisos de lectura y PDF generado; documentar el procedimiento y limitaciones de custodia (un administrador de BD puede alterar archivos).

**Criterios de aceptación:**

- [ ] RF-01: toda variante fabricable tiene despiece asociado y documento histórico.
- [ ] RF-02: el despiece se consulta desde la orden de fabricación (botón/adjunto) con su versión y hash.
- [ ] RF-03: al generar la fabricación se recupera el despiece correspondiente.
- [ ] RF-04: se adjunta una copia PDF legible al vínculo de fabricación.
- [ ] RF-05: cambiar el original/catálogo después no modifica la copia ni el hash histórico.

**Archivos previstos:** modelos/vistas/informes QWeb del addon, `security/`, migración, `controllers/` internos si aplica, tests, `docs/`.

---

## FIX-011 — Venta confirmada a orden de fabricación y disponibilidad de materiales

**Estado:** Hecho. **Decisiones previas:** D-05, D-06, D-07, D-09, D-13. **Depende de:** FIX-008, FIX-009, FIX-010.

**Objetivo:** que al confirmar un pedido de un mueble configurable se cree automáticamente su orden de fabricación mediante la ruta configurada, con la BOM, la variante y el despiece histórico adjuntos, y que la disponibilidad de materiales sea visible antes de lanzar la fabricación.

**Alcance propuesto:**

- **Odoo / rutas y pedido:**
  - Activar en el producto/variante la ruta estándar MTO + Manufactura (D-05) con el BOM de FIX-009; declarar dependencias `sale_management`, `sale_stock`, `sale_mrp`, `stock`, `mrp` y verificar el flujo de almacén estándar.
  - Al confirmar el pedido, crear la MO vinculada al pedido/línea/configuración (usar el vínculo nativo de `sale_mrp` o campo propio si hace falta) y adjuntar el despiece de FIX-010; evitar duplicados por idempotencia/regla estándar.
  - Definir comportamiento ante falta de despiece/BOM o configuración no fabricable (bloqueo con mensaje claro o marca, según D-05); validar que la cantidad de la MO coincide con la línea.
  - Mostrar disponibilidad de componentes con los campos estándar de MRP (`reservation_state`, `components_availability_state`, componentes faltantes); no generar compras automáticas salvo decisión expresa.
- **Administración:** campos/menús para configurar ruta/almacén/producto configurable; vistas de pedido con acceso a configuración, despiece y MO; política de cancelación del pedido frente a la MO.
- **Pruebas y documentación:** E2E pedido → MO con BOM y despiece; pedido sin despiece; disponibilidad con y sin stock; actualización de `docs/06`, `docs/07` y `docs/09`.

**Criterios de aceptación:**

- [ ] Confirmar un pedido con variante fabricable crea exactamente una MO vinculada mediante la ruta configurada.
- [ ] La MO recupera la BOM de la variante y tiene adjunta la copia histórica del despiece.
- [ ] La falta de materiales se refleja como no disponibilidad/aviso sin fijar precios desde el navegador.
- [ ] Cancelar el pedido sigue una política definida y no deja MO huérfanas bloqueando stock.

**Archivos previstos:** manifiesto/dependencias, `docker-compose.yml` (`-i` módulos), modelos/vistas de pedido-MO, datos de rutas, tests, `docs/`.

---

## FIX-012 — Centros de trabajo, operaciones y ruteo por tipo de material

**Estado:** Hecho. **Decisiones previas:** D-08, D-02, D-03, D-05. **Depende de:** FIX-009 (y FIX-008).

**Objetivo:** disponer de centros de trabajo configurables y generar las operaciones/órdenes de trabajo de cada fabricación según los tipos de material presentes en el despiece, permitiendo que una MO involucre varios centros y consultar trabajos por centro.

**Alcance propuesto:**

- **Centros de trabajo:** datos semilla idempotentes por empresa con los 6 centros propuestos: **Producción Melamina**, **Producción MDF**, **Producción Madera**, **Producción Metal**, **Ensamblaje** y **Acabados** (código, secuencia, calendario/capacidad estándar, coste/hora si aplica).
- **Mapeo tipo de material → operación:** modelo/campos configurables en `infiniti.material.type` (o modelo de reglas si se decide así en D-08) con centro, nombre de operación, secuencia y duración estimada; vistas de administración en el **Configurador** o en **Manufactura** según D-08; sin acceso de usuarios de tienda.
- **Generación de operaciones:** al construir el BOM de la variante, añadir operaciones estándar `mrp.routing.workcenter` para cada tipo de material usado en el despiece + Ensamblaje y Acabados/Canteado según reglas acordadas; Odoo crea las `mrp.workorder` por centro. Una MO puede tener varias workorders en centros distintos; conservar secuencia y vínculo operación-fabricación.
- **Consultas:** vistas/filtros de workorders pendientes y en ejecución por centro, agrupación por centro y estado, indicador de avance de la MO; puntos de menú/acciones estándar de MRP.
- **Pruebas y documentación:** ejemplo escritorio (melamina + canto → Melamina + Ensamblaje + Acabados), mueble con MDF/madera/metal → varios centros, cambio de mapeo en catálogo no altera MO históricas; documentar en `docs/02`, `docs/09` y guía.

**Criterios de aceptación:**

- [ ] RF-07: el tipo de material requerido se identifica en el despiece/BOM y determina el centro/operación.
- [ ] RF-08: las operaciones se dirigen al centro de trabajo correspondiente.
- [ ] RF-09: una misma MO puede tener workorders en varios centros.
- [ ] RF-10/RF-11: se consultan trabajos pendientes/en ejecución por centro y se conserva la relación operación → fabricación.
- [ ] Las operaciones se generan de forma determinista solo para los materiales presentes y los centros son configurables por administradores.

**Archivos previstos:** datos semilla de `mrp.workcenter`, modelos/vistas del mapeo, extensión de BOM/operaciones, `security/`, migración, tests, `docs/`.

---

## FIX-013 — Empleado responsable, estados de negocio y avance de órdenes de trabajo

**Estado:** Hecho. **Decisiones previas:** D-09, D-10, D-11. **Depende de:** FIX-012 (y FIX-009/011).

**Objetivo:** asignar de forma persistente un empleado responsable a cada orden de trabajo, soportar varias órdenes por empleado, filtrar/consultar por empleado y centro, registrar inicio/fin de operaciones y exponer los estados de negocio y el avance de la fabricación.

**Alcance propuesto:**

- **Modelo Odoo:**
  - Extender `mrp.workorder` con `infiniti_employee_id` (M2O `hr.employee`, persistente, con fecha/usuario de asignación) y campos de estado de negocio/progreso calculados y buscables (`infiniti_business_state`, `infiniti_progress_pct`) según D-09; no sobrescribir los estados nativos calculados de Odoo.
  - Extender `mrp.production` con estado de negocio/progreso/avance derivado de sus workorders y cantidad producida; etiquetas Pendiente, Planificada, Asignada, En proceso, Finalizada, Cancelada con la precedencia acordada.
- **Asignación y seguimiento:**
  - Acciones de asignar/reasignar responsable (individual y masiva), validando empleado activo y empresa; un empleado puede tener varias workorders; filtros y agrupaciones por empleado, centro y estado; vistas **Mis trabajos** / **Pendientes y en ejecución por centro**.
  - Inicio/fin: usar botones estándar `button_start`/`button_finish`/`action_mark_as_done` o acciones equivalentes según D-10; registrar inicio/duración, actualizar avance y permitir cancelación; impedir transiciones inválidas (p. ej. cerrar con operaciones obligatorias pendientes).
  - Vistas lista/kanban/formulario y permisos de FIX-015/D-11.
- **Pruebas y documentación:** persistencia de asignación, múltiples órdenes por empleado, filtros por empleado/centro, transiciones de estado y avance, usuario sin permisos de administración; documentar en `docs/02`, `docs/07` y `docs/09`.

**Criterios de aceptación:**

- [ ] RF-12: se asigna un empleado responsable persistente por orden de trabajo.
- [ ] RF-13: un mismo empleado puede tener varias workorders asignadas.
- [ ] RF-14: los trabajos se filtran por empleado y por centro.
- [ ] RF-15: se registra inicio y finalización de operaciones con fecha/duración.
- [ ] RF-16: el avance de la fabricación es consultable (estado de negocio y porcentaje/cantidad).
- [ ] Los estados nativos de Odoo siguen funcionando (planificar, iniciar, finalizar, cancelar).

**Archivos previstos:** extensiones de `mrp.workorder`/`mrp.production`/`hr.employee`, vistas/menús, acciones, `security/`, tests, `docs/`.

---

## FIX-014 — Consumos, cierre de fabricación, inventario terminado y entrega trazable

**Estado:** Hecho. **Decisiones previas:** D-03, D-05, D-09, D-13. **Depende de:** FIX-009 a FIX-013.

**Objetivo:** cerrar la fabricación tras completar las operaciones requeridas registrando los consumos de materiales, ingresar el mueble terminado en inventario y mantener la trazabilidad completa hasta la entrega del pedido.

**Alcance propuesto:**

- **Consumos de materiales:** al cerrar la MO, consumir los componentes del BOM/snapshot desde los productos de FIX-008 con las UoM definidas (materiales en m²/tableros, canto en m, herrajes en ud), validando redondeos, faltantes y ajustes reales antes de validar (según D-13). No permitir cerrar con operaciones obligatorias pendientes.
- **Cierre e inventario terminado:** botón estándar de cierre de MO (`button_mark_done`/acción equivalente) con generación del movimiento de producto terminado y actualización de existencias; lotes/seriales solo si D-13 lo requiere; estado de la configuración actualizado (pedido/finalizado).
- **Retazos:** si D-13 lo decide, actualizar `infiniti.offcut` con los sobrantes resultantes del snapshot o enlazarlos a ubicación/inventario; documentar si no forman parte de la valoración.
- **Entrega y trazabilidad:** entrega estándar del pedido (picking de `sale_stock`/`sale_mrp`) con política de entrega parcial/backorder definida; botones/enlaces de trazabilidad pedido ↔ configuración ↔ snapshot/documento PDF ↔ MO ↔ workorders/empleado/tiempos ↔ consumos ↔ producto terminado ↔ entrega; comprobación de que cancelar/duplicar no deja movimientos inconsistentes.
- **Pruebas y documentación:** flujo E2E completo con el escritorio de ejemplo (pedido 140 cm nogal melamina 18 mm): confirmar → MO + despiece → operaciones por centros → asignar → iniciar/finalizar → consumo → stock terminado → entrega; verificación de existencias y trazabilidad; documentar en `docs/02`, `docs/07`, `docs/09` y guía.

**Criterios de aceptación:**

- [ ] RF-17: la fabricación se finaliza solo tras completar las operaciones requeridas y registrando consumos.
- [ ] Los consumos descuentan existencias de los productos de materiales/cantos/herrajes según BOM y snapshot.
- [ ] El mueble terminado ingresa al inventario y se mueve a la entrega del pedido.
- [ ] La trazabilidad venta → configuración → despiece → fabricación → operaciones → consumos → inventario → entrega es consultable.
- [ ] Los criterios de aceptación de la especificación (materiales/productos, variantes/despiece, pedido→MO, despiece histórico, consumos, centros, empleados/avance, existencias y trazabilidad) quedan cubiertos por pruebas.

**Archivos previstos:** extensiones de `mrp.production`, `stock.move`, `sale.order`/picking (si aplica), modelos de trazabilidad, vistas/informes, migración, tests E2E, `docs/`.

---

## FIX-015 — Seguridad, grupos, migraciones y pruebas E2E del flujo de fabricación

**Estado:** Hecho. **Decisiones previas:** D-11, D-12 (y D-01). **Depende de:** FIX-008 a FIX-014.

**Objetivo:** cerrar la integración con permisos mínimos, soporte de actualización desde la versión actual y pruebas automatizadas y manuales del flujo completo, incluyendo el despliegue Docker.

**Alcance propuesto:**

- **Permisos y seguridad:**
  - Mantener catálogo y configuración del **Configurador** solo en `base.group_system`; crear grupos de producción (responsable/supervisor y operario) con record rules para workorders, documentos de despiece, adjuntos y MOs según D-11; impedir que operarios accedan a precios/costes o configuración comercial no necesaria.
  - Proteger endpoints internos con `X-Configurator-Token` y no exponer nuevas rutas por Nginx público; validar permisos de lectura/escritura de PDF/adjuntos; revisar que el navegador no reciba costes ni credenciales.
  - Definir y aplicar la política de multiempresa (una empresa documentada o `company_id` + record rules si D-11 elige varias); moneda/impuestos de Odoo sin cambios; lenguaje/etiquetas traducibles donde aplique.
- **Addon, datos y migraciones:**
  - Estructura de addon(s) según D-12; manifiestos/dependencias (`sale_management`, `sale_stock`, `sale_mrp`, `stock`, `mrp`, `hr`), versión y migraciones idempotentes desde v1.5.0; semilla de centros/mapeo/productos sin pisar configuración existente; actualizar `docker-compose.yml` (`-i ...`) y documentación de despliegue.
  - Probar tanto instalación nueva como actualización `-u` sobre la base Docker actual, con copia/seguridad.
- **Pruebas:**
  - Tests unitarios core/BFF nuevos (`manufacturing`, snapshot, totales, idempotencia) y regresión de los 90 actuales; pruebas de modelos/permisos en Odoo (unitarias o script RPC de integración); smoke E2E real con pedido, MO, PDF, workorders, empleado, inicio/fin, consumo, inventario y entrega.
  - Documentar evidencia y comandos de la puerta de calidad (`npm run typecheck`, `npm test`, `npm run build`, `npm run server:build`, `docker compose ...`, pruebas Odoo).

**Criterios de aceptación:**

- [ ] Un usuario no administrador no accede al catálogo/configuración ni a la API interna; un operario solo ve/opera lo permitido por su grupo.
- [ ] La instalación nueva y la actualización desde v1.5.0 son reproducibles e idempotentes.
- [ ] El flujo E2E completo pasa en Docker contra Odoo 19 Community sin módulos Enterprise ni terceros.
- [ ] Los tests existentes y nuevos están en verde y la documentación de seguridad/despliegue está actualizada.

**Archivos previstos:** `security/`, manifiestos, migraciones, `docker-compose.yml`, tests core/BFF/Odoo, scripts de verificación, `docs/06`, `docs/07`, `docs/08`, `docs/09`.

---

## FIX-016 — Guía de fabricación bajo demanda y capturas reales en Odoo

**Estado:** Hecho. **Decisiones previas:** todas (D-01 a D-13) al documentar el flujo final. **Depende de:** FIX-008 a FIX-015.

**Objetivo:** documentar con capturas reales el procedimiento de administración y operación de la fabricación bajo demanda: catálogo de materiales, productos/BOM, centros y mapeo, pedido → MO, despiece PDF, asignación, avance, consumos, inventario y entrega.

**Alcance propuesto:**

- Nueva guía `docs/guias/guia-fabricacion-odoo.md` con índice, procedimiento paso a paso para administrador y taller, estados y filtros, errores frecuentes, checklist y regeneración de capturas; cubrir el flujo de ejemplo de la especificación (escritorio 140 cm nogal melamina 18 mm).
- Script reproducible `scripts/capturas-guia-fabricacion.mjs` + `npm run docs:screenshots:fabricacion` (misma línea que `docs:screenshots:odoo`: `playwright-core` con Edge/Chrome/Chromium, login administrador, capturas 1440×900 sin credenciales ni datos personales en `docs/guias/img/fabricacion/`).
  - El script debe usar datos de prueba controlados o un entorno de integración; si crea pedidos/MOs de prueba, documentar que modifica la base de integración (a diferencia de la guía de catálogo, que es solo lectura).
- Enlazar la guía y comando desde `README.md`, `docs/07-despliegue-docker.md`, `docs/08-next-steps.md` y el cierre de `docs/09-decisiones-fabricacion-odoo.md` (convertir decisiones aceptadas en ADR-002).
- Actualizar `docs/03-architecture.md` (nuevos módulos/modelos/capas), `docs/06` (ADR-001 o referencia a ADR-002), `docs/02` y `docs/05` con reglas/criterios de fabricación implementados.

**Criterios de aceptación:**

- [ ] La guía permite a un administrador configurar y a un operario ejecutar el flujo completo de fabricación.
- [ ] Las capturas son reales contra Odoo 19 Community y se regeneran con un comando reproducible.
- [ ] La documentación enlaza las decisiones aprobadas y refleja la arquitectura, seguridad, despliegue y operación reales.
- [ ] No se incluyen credenciales, tokens ni datos personales en capturas ni documentación.

**Archivos previstos:** `docs/guias/guia-fabricacion-odoo.md`, `scripts/capturas-guia-fabricacion.mjs`, `docs/guias/img/fabricacion/`, `package.json`, `README.md`, `docs/02`, `docs/03`, `docs/05`, `docs/06`, `docs/07`, `docs/09`.

**Implementado (2026-12-24):** guía [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) con 9 capturas reales en `docs/guias/img/fabricacion/`, script `scripts/capturas-guia-fabricacion.mjs` (`npm run docs:screenshots:fabricacion`) que añade la configuración desde la UI real (capturando la imagen de referencia 3D), confirma el pedido, planifica/asigna, captura las vistas y completa el flujo hasta la orden finalizada con retazos; resultado de la última ejecución (con FIX-017): pedido `S00017`, configuración `19`, `WH/MO/00008` finalizada al 100 %, 5 retazos e imagen de referencia `source=scene` (JPEG) adjunta a la MO.

---

## FIX-017 — Imagen de referencia del mueble a fabricar

**Estado:** Hecho (implementado el 2026-12-24). **Prioridad:** Alta. **Área:** Core / Scene / UI / BFF / Odoo / PDF / Docs. **Depende de:** FIX-009, FIX-010, FIX-011 y FIX-014 (ya implementados).

**Contexto de la revisión:** la versión actual (FIX-008 a FIX-016) adjunta a la orden de fabricación el despiece histórico en PDF con piezas, materiales, componentes y resumen de tableros, pero **no incluye una imagen visual del mueble configurado**. El taller debe consultar la geometría/parámetros en texto o volver al configurador para identificar el modelo; falta una referencia gráfica rápida del mueble a fabricar.

**Objetivo:** incluir una **imagen de referencia del mueble configurado** (render 3D o captura visual normalizada) en el expediente de fabricación, consultable y adjunta a la configuración, al documento histórico/PDF y a la orden de fabricación, de modo que el operario identifique sin ambigüedad el mueble que va a fabricar.

**Alcance propuesto:**

- **Captura de la imagen:**
  - Obtener una imagen del mueble configurado desde la escena 3D (`src/scene/FurnitureScene.tsx`) con cámara/encuadre y material PBR coherentes con el estado, o un render determinista equivalente en servidor/headless; fondo neutro y tamaño normalizado (p. ej. PNG/WebP 800–1280 px).
  - Alternativa/fallback si el navegador no dispone de WebGL: imagen 2D de referencia generada con la geometría/silueta del core o no adjuntar imagen marcando el motivo, sin bloquear la fabricación.
  - No incluir en la imagen precios, datos personales ni credenciales; puede llevar una leyenda con arquetipo, medidas y materiales.
- **Integración con core/BFF/Odoo:**
  - Enviar la imagen al BFF junto con el snapshot de fabricación o en un campo específico del payload del carrito, validando tipo/tamaño y límites de seguridad; no debe afectar el cálculo determinista de precio/BOM.
  - Almacenar la imagen como adjunto de la configuración/documento histórico (`infiniti.configuration` / `infiniti.despiece.document` / `ir.attachment` bloqueado como histórico) y asociarla a la MO.
  - Mantener la inmutabilidad histórica: cambios posteriores de diseño/material no modifican la imagen adjunta a una configuración/MO ya existente; nuevas configuraciones o versiones generan su propia imagen.
- **Visualización:**
  - Incrustar la imagen de referencia en el **PDF histórico del despiece** (primera página o sección “Referencia visual del mueble”) y mostrarla en la ficha de la configuración y/o de la orden de fabricación (miniatura/adjunto).
  - Enlazarla desde la guía de fabricación y el manual técnico.
- **Pruebas y documentación:** pruebas unitarias de validación del payload/imagen, prueba E2E real con captura en navegador, PDF con imagen y MO con miniatura/adjunto; actualizar documentación/capturas y este FIX.

**Decisiones a confirmar antes de implementar:**

- Origen de la imagen: render desde el cliente (canvas WebGL) vs render headless en servidor vs imagen por arquetipo con overlay de medidas.
- Formato, resolución, peso máximo y almacenamiento (binario en Odoo vs filestore/objeto externo).
- Si la imagen se incluye en el PDF histórico, solo en la MO/adjunto o también en correo/portal del cliente (recomendado: interno de producción).
- Comportamiento con WebGL no disponible y con configuraciones de gran tamaño o muchas variantes.

**Criterios de aceptación:**

- [x] El snapshot/expediente de fabricación incluye una imagen de referencia válida del mueble configurado.
- [x] El documento histórico/PDF y la orden de fabricación muestran o adjuntan la imagen de referencia.
- [x] La imagen es inmutable en documentos/MOs existentes y no se altera con cambios posteriores de catálogo o estado.
- [x] El flujo funciona con WebGL disponible y tiene un fallback documentado si no lo está; no expone precios/datos personales ni rompe el determinismo del precio/BOM.
- [x] Pruebas core/BFF/Odoo y capturas reales actualizadas; documentación enlazada.

**Implementado (2026-12-24):**

- **Captura en el configurador:** `src/scene/FurnitureScene.tsx` habilita `preserveDrawingBuffer` y registra la captura del canvas en `src/scene/captureRegistry.ts`; al pulsar **Añadir al carrito**, `src/ui/store.ts` llama a `src/ui/referenceImage.ts`, que normaliza el render 3D a JPEG (máx. 960×720, fondo neutro) y, si no hay WebGL/escena disponible, dibuja una referencia 2D axonométrica del mueble con los paneles de `solveGeometry`. Si tampoco hay canvas, Odoo genera un PNG de respaldo con Pillow.
- **Contrato y validación:** `ReferenceImageSchema` (PNG/JPEG/WebP en `data:image/*;base64`, máx. 1,4 M caracteres) viaja opcionalmente en `POST /api/v1/cart` (`referenceImage: { dataUrl, source }`); el BFF lo valida y lo reenvía a Odoo; el addon valida MIME, base64, tamaño, imagen con Pillow y SHA-256.
- **Persistencia e inmutabilidad:** `infiniti.despiece.document` guarda `reference_image`, `reference_image_mime`, `reference_image_source` (`scene`/`fallback`/`placeholder`), `reference_image_hash` y `reference_image_filename`; el PDF QWeb incluye la sección **Referencia visual del mueble**; la MO recibe el adjunto bloqueado `Referencia - <MO>.<ext>` (`infiniti_reference_image_attachment_id`), la vista previa `infiniti_reference_image` (relacionada) y el botón **Referencia**; la configuración muestra la vista previa en la pestaña Fabricación; todo queda cubierto por la inmutabilidad histórica existente.
- **Verificación real:** `npm test` 96/96 (incluye reenvío/validación de imagen en BFF); E2E `npm run docs:screenshots:fabricacion` desde la UI real: pedido `S00017` → configuración `19` → `WH/MO/00008` finalizada; imagen `source=scene`, `mime=image/jpeg`, hash `291b2c67…`, adjunto MO `877`; PDF histórico con objeto de imagen embebido (3 objetos de imagen en el PDF); respaldo Odoo verificado con pedido directo sin imagen (`placeholder`/PNG). Capturas actualizadas `05-configuracion-fabricacion.png`, `06-orden-fabricacion.png` y `08-despiece-historico.png`.
- **Fallback y seguridad:** sin WebGL se usa referencia 2D; sin imagen en el payload Odoo genera respaldo neutro; la imagen no lleva precios ni datos personales y no altera el precio/BOM deterministas.

**Archivos previstos:** `src/scene/FurnitureScene.tsx`, `src/scene/captureRegistry.ts`, `src/ui/referenceImage.ts`, `src/ui/store.ts`, `src/integration/api.ts`, `src/core/schema.ts`, `server/app.ts`, `server/odoo/client.ts`, `server/app.test.ts`, `odoo/addons/infiniti_configurator/controllers/api.py`, `odoo/addons/infiniti_manufacturing/models/infiniti_manufacturing_service.py`, `infiniti_despiece_document.py`, `mrp_extension.py`, `infiniti_catalog.py`, `report/despiece_report.xml`, `views/views.xml`, `scripts/capturas-guia-fabricacion.mjs`, `docs/guias/guia-fabricacion-odoo.md`, `docs/manual-tecnico.md`, `docs/08-next-steps.md`.

---

## FIX-018 — Imagen de referencia en el alta visual de arquetipos

**Estado:** Hecho (2026-12-24). **Prioridad:** Alta. **Área:** Odoo / Catálogo / UI. **Depende de:** FIX-006, FIX-017 (imagen de referencia del mueble).

**Objetivo:** que el administrador pueda definir un arquetipo nuevo desde el formulario visual de Odoo (**Configurador → Arquetipos**) incluyendo una **imagen de referencia**, guardarlo y que el cliente lo reciba y vea la imagen en la tarjeta del configurador.

**Implementado:**

- `infiniti.archetype.reference_image` (`fields.Image`, máx. 960×720, adjunto) + campo en la vista lista (opcional) y grupo **Imagen de referencia** en el formulario visual.
- `/infiniti/api/v1/catalog` serializa `referenceImageDataUrl` (data URL con MIME detectado por Pillow) para arquetipos con imagen; `ArchetypeSpecSchema` lo valida opcionalmente y el BFF lo propaga.
- `Controls.tsx` muestra la imagen en la tarjeta del arquetipo (`choice-card__image`) y usa el icono como respaldo si no hay imagen.
- **Verificación real (Playwright + Odoo 19):** se creó por formulario visual el arquetipo temporal `demo_imagen` (“Mueble recibidor demo”) subiendo una imagen PNG; se guardó correctamente, el catálogo expuso `referenceImageDataUrl`, el configurador mostró 3 tarjetas con la nueva y su imagen cargada (`naturalWidth > 0`), y después se eliminó el arquetipo temporal para no ensuciar el catálogo. La guía de administración del catálogo se actualizó con el campo y el procedimiento.

**Criterios de aceptación:**

- [x] El formulario visual de arquetipos permite subir/guardar una imagen de referencia.
- [x] Un arquetipo nuevo guardado aparece para el cliente tras el TTL del catálogo con su imagen visible en la tarjeta.
- [x] Un arquetipo sin imagen sigue usando el icono (compatibilidad).
- [x] La guía de administración documenta el campo y el procedimiento.

---

## FIX-019 — Despiece exclusivo del fabricante (oculto al cliente)

**Estado:** Hecho (2026-12-24). **Prioridad:** Alta. **Área:** UI / Core / Odoo / Docs. **Depende de:** FIX-001, FIX-006, FIX-008..FIX-017.

**Objetivo:** que el **despiece** (piezas, tableros, cortes y tabla de componentes/cantos) sea una facultad del fabricante y **no sea visible por el cliente** en el configurador, manteniendo su cálculo interno para costos, snapshot y fabricación en Odoo.

**Implementado:**

- El inspector del cliente (`Inspector.tsx`) ya no renderiza `CutPlan2D` ni la sección **Despiece y cortes/Componentes y cantos**; el resumen muestra precio orientativo, peso, cajones y desglose de costes, y la barra inferior dejó de mostrar el número de piezas.
- `ConfiguratorWorkspace.tsx` ya no calcula el plan de corte en el cliente; el BFF/servidor sigue calculando BOM, corte, snapshot y costo para el carrito.
- El fabricante conserva el despiece en Odoo: `infiniti.despiece.document` (snapshot + PDF), **Despieces históricos**, botón **Despiece** y componentes/operaciones de la orden de fabricación.
- El script `capturas-instructivo.mjs` ahora verifica que el inspector del cliente no contiene `Despiece y cortes`/`Componentes y cantos`/`cutplan`; guía del usuario actualizada (16 capturas), eliminadas las capturas de despiece del cliente.
- **Verificación real:** inspector del cliente con resumen/precio y sin despiece; sin errores de consola; regresión de los 97 tests core/BFF y flujo de carrito/fabricación verificado.

**Criterios de aceptación:**

- [x] El cliente no ve piezas, planos de corte ni componentes/cantos en el configurador.
- [x] El precio, peso y costo se siguen calculando internamente con el despiece determinista.
- [x] El fabricante conserva el despiece histórico/PDF y los componentes en Odoo.
- [x] La documentación del usuario final refleja que el despiece es interno del fabricante.

---

## FIX-020 — Flujo de estimación de costos con fee de fabricación y ejemplos

**Estado:** Hecho (2026-12-24). **Prioridad:** Alta. **Área:** Core / BFF / Odoo / Docs.

**Objetivo:** implementar el flujo de estimación de costos del mueble a partir del arquetipo base, incluyendo **fee de fabricación** (centros/operaciones + fee fijo configurable), con desglose para el fabricante y ejemplos de costos.

**Definición, ejemplos e implementación:** [`docs/10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md).

**Implementado:**

- **Core:** `bom.ts` calcula `fabricationOperationsCents` (tipos de material × duración × tarifa/hora + ensamblaje + acabados si hay canto), `fabricationFeeFixedCents`, `fabricationFeeCents`, `costTotalCents`, margen y total; `fabricationOperations[]` desglosa cada operación. `manufacturing.ts` congela `costs` (con `operations[]` y moneda) en el snapshot determinista.
- **Catálogo/BFF/Odoo:** `/infiniti/api/v1/catalog` expone tarifas/duraciones por tipo de material, tarifas de ensamblaje/acabados y `fabricationFeeFixedCents` por arquetipo; el BFF recalcula el precio con fee y lo envía a Odoo. Addon `infiniti_configurator` v1.7.0 (migración `19.0.1.7.0`) añade `fabrication_fee_fixed`; `infiniti_manufacturing` v1.1.0 (migración `19.0.1.1.0`) completa tarifas/hora de centros. Semilla local: fee fijo 10 USD/arquetipo, tarifas 12/14/16/18/15/13 USD/h y duraciones 30/35/40/45/45/30 min.
- **Fabricante:** el PDF histórico añade **Costos de fabricación (uso interno)** con materiales, operaciones (min × tarifa/hora), fee fijo, margen y precio; `snapshot_json` y `totals_json` conservan el desglose. El cliente ve solo el desglose comercial agregado sin operaciones ni despiece.
- **Verificación:** `npm test` **117/117** (nuevos tests de fee, operaciones multi-tipo, snapshot, división vertical y BFF); ejemplos A–E documentados contra el catálogo semilla con 1 división vertical por división horizontal y respaldo de 3 mm; UI real muestra **464,49 USD** (A), **667,13 USD** (B) y **264,88 USD** (C); pedido `S00032`/configuración `33`/`WH/MO/00013` guarda fee `33,75 USD`, 14 piezas (4 frentes de cajón en 2 columnas, 3 divisiones verticales + respaldo) y PDF con costos; capturas del instructivo y administración regeneradas (`06-resumen.png`).

**Criterios de aceptación:**

- [x] El cálculo parte del arquetipo base y del catálogo Odoo, sin valores fijos en el frontend.
- [x] El precio final incluye el fee de fabricación configurable y es determinista en core/BFF/Odoo.
- [x] El cliente solo ve precio/desglose comercial agregado; el fabricante ve materiales, operaciones, fee y margen en Odoo/MO/PDF.
- [x] Tests core/BFF/Odoo, ejemplos documentados y capturas actualizadas.

---

## FIX-021 — Contenido del sitio web Odoo: fábrica, insumos y accesorios

**Estado:** Hecho (2026-12-24). **Prioridad:** Media. **Área:** Odoo Website / eCommerce / Contenido / UI.

**Objetivo:** publicar en Odoo Website/eCommerce el contenido del sitio de la fábrica de muebles, incluyendo presentación de la fábrica, página del configurador a medida, tienda de **insumos y accesorios** tipo Kywi/IKEA y enlaces cruzados entre páginas, productos, arquetipos y configuradores.

**Contenido, implementación y verificación:** [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).

**Implementado:**

- **Páginas publicadas:** Inicio (`/`), Fábrica (`/fabrica`), Muebles a medida (`/muebles-a-medida`), Guías (`/guias`), Contacto (`/contacto`), gracias (`/contacto-gracias`) y legales (`/privacidad`, `/terminos`, `/envios-devoluciones`, `/garantia`), con SEO, menú principal y pie de página propio.
- **Tienda:** 5 categorías y 8 productos de ejemplo publicados (cajas/cestos plegables, set de 3 cajas, organizador de cajón, corredera telescópica y tablero de melamina) con imágenes generadas, ficha HTML, especificaciones, SEO, precio de ejemplo y stock inicial (25 ud), más un producto configurable por arquetipo activo (`INF-ARCH-<CODE>`) con precio de referencia y CTA al configurador (FIX-024).
- **Componentes del theme Odoo:** las páginas (`website_content.py`), la ficha de producto y el pie (`views/website_templates.xml`) usan snippets y clases del theme de Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc o_cc1..5`, `bg-o-color-*`/`text-o-color-*`, `btn-primary`, formularios `s_website_form`) sin colores hexadecimales ni gradientes fijos en el HTML, de modo que la paleta y tipografía del Website se aplican automáticamente.
- **Enlaces cruzados:** cada ficha de producto incluye bloque **¿Necesitas un mueble a medida?** con enlaces a `/configurador/`, `/muebles-a-medida`, `/shop` y a cada configurador por arquetipo (`/configurador/?arquetipo=<code>`); las tarjetas de arquetipos enlazan al configurador visual con el arquetipo preseleccionado; Odoo añade el botón **Guardar y abrir configurador visual** en el formulario (y acceso en la lista) de arquetipos, que abre `/configurador/?arquetipo=<code>&modo=arquetipo`; la barra superior del configurador enlaza a Inicio, Muebles a medida y Tienda.
- **Deep link del configurador:** `?arquetipo=<code>` (o `?archetype=`) preselecciona el arquetipo activo, carga sus valores recomendados y limpia el parámetro de la URL; con `&modo=arquetipo` la SPA entra en modo editor del arquetipo.
- **Verificación:** enlaces internos revisados con 0 fallos; todas las páginas, productos y fichas responden `200` con 0 errores de consola; `GET /configurador/?arquetipo=custom_bench` muestra Banco / mueble bajo y **264,88 USD**; las páginas y fichas renderizan con los componentes del theme; los productos de arquetipo muestran CTA **Configurar este arquetipo** y ocultan el carrito directo; capturas reales en `docs/guias/img/web/` (7 PNG, incluida `07-producto-arquetipo.png`) con `npm run docs:screenshots:web`.

**Criterios de aceptación:**

- [x] Páginas Inicio, Fábrica, Muebles a medida y Contacto publicadas en Odoo Website con los textos generados y el theme activo.
- [x] Tienda con categorías y al menos 8 productos de ejemplo publicados con ficha, imágenes, precio y stock inicial configurados.
- [x] Menú y CTAs al configurador y a los configuradores por arquetipo operativos; enlaces internos sin errores.
- [x] SEO básico y páginas legales enlazadas; textos de ejemplo sin copiar literalmente contenido de terceros (revisión comercial final y datos definitivos a cargo del negocio).

---

## FIX-022 — Guardar arquetipo desde la configuración visual

**Estado:** Hecho (2026-12-24). **Prioridad:** Alta. **Área:** Odoo / UI / Catálogo.

**Objetivo:** permitir guardar el arquetipo nuevo/edición desde el formulario visual de **Configurador → Arquetipos** y desde la acción de configuración visual sin que el alta quede bloqueada.

**Implementado:**

- El formulario visual de `infiniti.archetype` incorpora el botón explícito **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** (botón de objeto que guarda el registro pendiente y abre `/configurador/?arquetipo=<code>&modo=arquetipo`); la acción valida que exista código y muestra un error claro si falta.
- En **modo arquetipo** la SPA muestra la insignia **Modo arquetipo**, oculta **Añadir al carrito** y muestra **Guardar arquetipo**. Al guardar envía el estado actual (dimensiones, maletero, repisas, divisiones verticales, cajones, holgura y materiales/herraje) y la **referencia visual** capturada (3D o fallback 2D) a `POST /api/v1/archetype`; el BFF valida con Zod/core y reenvía cookie/host/proto a `POST /infiniti/api/v1/archetype`.
- Odoo exige `base.group_system` (403 para no administradores), valida configuración y código del arquetipo (400 si no coinciden o la configuración es inválida) y persiste los valores recomendados y `reference_image`; el catálogo expone después la imagen como `referenceImageDataUrl`.
- Verificación Playwright/Odoo 19 real: alta del arquetipo temporal `demo_visual_editor2`, apertura en modo arquetipo, cambio de repisas a 3 y divisiones a 2, guardado desde la SPA con éxito y referencia JPEG persistida (26 840 bytes), catálogo con `referenceImageDataUrl`; registro temporal eliminado y 0 errores de consola. La guía de administración documenta el procedimiento.
- **Respaldo y producto de tienda (FIX-024):** el guardado visual también persiste `backPanel` (material/color/tipo, modo de espesor y mm) y actualiza `default_back_panel_*`; cada arquetipo sincroniza su producto `INF-ARCH-<CODE>` (`website_price`, `website_product_id`). Verificado con el temporal `demo_bp_tmp` (respaldo `mel-oak-18`, 5 mm y referencia visual), producto creado en `/shop` con 199 USD; temporal y producto eliminados.

**Criterios de aceptación:**

- [x] El formulario visual de arquetipos permite guardar altas y ediciones con un botón visible.
- [x] **Guardar y abrir configurador visual** guarda el registro antes de abrir el configurador con `?arquetipo=<code>&modo=arquetipo`; un arquetipo sin código no abre el configurador y muestra un mensaje comprensible.
- [x] En modo arquetipo la SPA oculta **Añadir al carrito**, muestra **Guardar arquetipo** y persiste valores recomendados + referencia visual en Odoo; solo administradores pueden guardar.
- [x] Verificación real y documentación actualizadas; sin errores de consola.

---

## FIX-023 — Divisiones verticales por división horizontal en despiece y componentes

**Estado:** Hecho (2026-12-24). **Prioridad:** Alta. **Área:** Core / UI / Odoo / Docs.

**Objetivo:** añadir a la configuración del mueble las **divisiones verticales por cada división horizontal** (nivel inferior con/sin cajones, vanos entre repisas, último vano y maletero), de modo que se reflejen en la geometría 3D, el despiece, el listado de componentes, el peso y los costos.

**Implementado:**

- **Estado y arquetipos:** `interior.verticalDivisionsPerShelf` (entero, semilla/default `1`, límites por arquetipo `0–6`); `infiniti.archetype` añade `default_vertical_divisions_per_shelf`, `min_vertical_divisions_per_shelf` y `max_vertical_divisions_per_shelf`; migración `19.0.1.8.0`; catálogo/Odoo exponen `verticalDivisionsPerShelf` y límites; validación core con `VERTICAL_DIVISIONS_TOO_TIGHT` (aviso si el compartimento queda <80 mm).
- **Geometría y fabricación:** `geometry.ts` genera `verticalDivisionsPerShelf` paneles `role: "vertical_divider"` en **cada división horizontal** del cuerpo: nivel inferior (aunque haya cajones; sin repisas ni cajones ese espacio es el nivel 1), vanos entre repisas y último vano, más el **maletero superior** cuando está activo. Cada panel usa material principal, fondo `max(80, D − 20)` mm, canto frontal y la altura exacta hasta la cara inferior de la cubierta (en el último vano y maletero, a la pendiente real de la cubierta en la x del panel; en mueble recto, a la cara inferior de la tapa); etiquetas `División vertical nivel i - j` y `División vertical maletero - j`. Entra en el BOM, plan de corte, snapshot de piezas/componentes, PDF histórico del fabricante, peso y costos.
- **UI:** paso 4 **Interior** añade el control **Divisiones verticales por división horizontal** (siempre habilitado dentro de los límites del arquetipo) con la ayuda de que se aplica al nivel inferior, a cada vano entre repisas y al maletero; el resumen del paso 6 muestra el valor (`div. vert./nivel`).
- **Verificación:** `npm test` **117/117** (96 core + 21 BFF; tests de geometría por nivel, maletero, banco con varias divisiones, espacio inferior sin repisas ni cajones, 0 divisiones, encuentro superior con cubierta inclinada/recta, límites/aviso de estrechez, normalización en wizard y snapshot de piezas/componentes); `npm run build`/`server:build`; ejemplos A–E con respaldo de 3 mm (A **464,49**, B **667,13**, C **264,88**, D **331,36**, E **181,64 USD**); E2E `S00032`/configuración `33`/`WH/MO/00013` con 14 piezas (4 frentes de cajón en 2 columnas, 3 divisiones verticales en niveles 1–3 y respaldo) en snapshot y PDF de 73,2 KB; UI real **464,49 USD** por defecto y **667,13 USD** en el ejemplo B (5 divisiones: 4 niveles + maletero); capturas regeneradas.

**Criterios de aceptación:**

- [x] La configuración del mueble permite indicar divisiones verticales por división horizontal con límites del arquetipo, aplicables al nivel inferior (con o sin cajones), a cada vano entre repisas y al maletero.
- [x] Cada división se materializa como panel independiente en geometría 3D y despiece (incluidos los niveles inferiores y el maletero).
- [x] El listado de componentes, piezas del PDF, peso y costos incluyen las divisiones verticales.
- [x] Tests, migración, verificación real y documentación actualizados.

---

## FIX-024 — Respaldo trasero configurable y arquetipos como productos en Odoo

**Estado:** Hecho (2026-12-25). **Prioridad:** Alta. **Área:** Core / Scene / UI / Odoo / Docs.

**Objetivo:** corregir el encuentro superior de las divisiones verticales, permitir configurar en el arquetipo y en el cliente si el mueble lleva **respaldo trasero** (material, color, tipo y espesor igual al mueble o personalizado, habitualmente 3 mm) dibujándolo en el visor 3D, y publicar cada arquetipo como **producto de Odoo** para que el cliente lo seleccione y lo parametrice a su gusto.

**Implementado:**

- **Bug FIX-023 (encuentro superior):** `geometry.ts` calcula cada división vertical con altura exacta hasta la cara inferior de la cubierta: los niveles intermedios hasta la cara inferior de la repisa siguiente, el último nivel y el maletero hasta la pendiente real de la cubierta en la x de cada panel (en mueble recto, hasta la cara inferior de la tapa). Se eliminó el recorte a milímetros enteros que dejaba hueco superior y se añadieron tests de encuentro en armario inclinado y banco recto.
- **Respaldo en core/esquema:** `backPanel: { enabled, materialId, thicknessMode: "same"|"custom", thicknessMm }` en `ConfiguratorState`; en `ArchetypeSpec` `backPanelRequired`, `defaultBackPanelMaterialId`, `defaults.backPanelThicknessMode` y `defaults.backPanelThicknessMm` (3 mm semilla). Validación `BACK_PANEL_REQUIRED`, material permitido y espesor 0,5–50 mm. `geometry.ts` genera el panel `role: "back_panel"` en la trasera; BOM, plan de corte, snapshot, PDF, componentes, peso y costos lo incluyen.
- **Respaldo en Odoo/UI:** campos `back_panel_required`, `default_back_panel_material_id`, `default_back_panel_thickness_mode` y `default_back_panel_thickness_mm` en `infiniti.archetype` (formulario **Respaldo trasero**, migración `19.0.1.10.0`), serializados en `/api/v1/catalog`. La SPA muestra **Respaldo trasero** en el paso 5: toggle (bloqueado si es requerido), selector de color/tipo de material y espesor **Igual al mueble** o **Personalizado** (3 mm por defecto), resumen en el paso 6 y guardado visual vía `/api/v1/archetype`.
- **Arquetipos como productos de tienda:** `website_content.py` crea/actualiza un `product.template` por arquetipo (`INF-ARCH-<CODE>`, tipo servicio, `sale_ok`, publicado si el arquetipo está activo, categoría **Muebles a medida**, precio de referencia `website_price`, imagen de referencia o generada), enlazado en `infiniti.archetype.website_product_id` y sincronizado en alta/edición/baja. La ficha del producto de arquetipo muestra **Configura tu … a medida** con **Configurar este arquetipo** (`/configurador/?arquetipo=<code>`), explica las opciones incluido el respaldo y oculta el carrito directo; `/muebles-a-medida` enlaza al configurador y a la ficha en tienda.
- **Verificación:** `npm run typecheck`, `npm test` **117/117** (96 core + 21 BFF, incluidos tests de respaldo en geometría/validación/snapshot y encuentro superior), `npm run build`, `npm run server:build`; E2E `S00032`/configuración `33`/`WH/MO/00013` con 14 piezas (3 divisiones + `Respaldo` de 3 mm `mel-white-18`) y PDF de 73,2 KB; `S00031` (ejemplo B, 667,13 USD) con respaldo; guardado visual `demo_bp_tmp` (`mel-oak-18`, 5 mm) persistido en Odoo; producto de arquetipo visible en `/shop` y ficha con CTA y carrito directo oculto; capturas regeneradas (16 instructivo incluidas `04b-puertas.png` y `05c-respaldo.png`, 8 Odoo, 9 fabricación, 7 web incluida `07-producto-arquetipo.png`).

**Criterios de aceptación:**

- [x] Las divisiones verticales llegan hasta la cara inferior de la cubierta sin hueco superior.
- [x] El arquetipo permite configurar si requiere respaldo, material/color recomendado y espesor (3 mm o igual al mueble).
- [x] El cliente puede activar/ajustar el respaldo (material, color, tipo y espesor) y verlo en 3D, despiece, componentes, peso y precio.
- [x] Cada arquetipo se muestra como producto configurable en Odoo, con acceso al configurador y sin compra directa sin configurar.
- [x] Tests, migración, capturas y documentación actualizados.

---

## FIX-025 — Cajones divididos, puertas, precio de referencia y listado total de piezas

**Estado:** Hecho (2026-12-25). **Prioridad:** Alta. **Área:** Core / UI / Odoo / Docs.

**Objetivo:** dividir los cajones cuando existen divisiones verticales, añadir puertas por división horizontal o vertical sin superponerse a cajones, definir el precio de referencia en función del uso de cada tablero y mostrar el listado total de piezas al seleccionar los muebles a fabricar.

**Implementado:**

- **Cajones divididos:** `computeInteriorBounds` calcula `columns = verticalDivisionsPerShelf + 1` y un ancho de frente por columna; `geometry.ts` genera `Frente cajón i - j` y una apertura por celda; BOM/snapshot consumen `drawersCount × columnas` kits de herraje y validan el ancho mínimo por frente. Con 1 división vertical, A/B tienen 4 frentes/4 kits y C/D 2 frentes/2 kits.
- **Puertas:** `ConfiguratorState.doors.mode` (`none` | `horizontal` | `vertical`) y `ArchetypeSpec.defaults.defaultDoorMode` / `infiniti.archetype.default_door_mode`; UI en el paso 4 (**Puertas**: Sin puertas / Horizontal / Vertical), resumen en paso 6 y guardado visual. `geometry.ts` genera paneles `door` de tablero secundario: por división horizontal una puerta por nivel libre de cajones; por división vertical una puerta por columna desde encima de los cajones hasta la cubierta/base del maletero. Nunca se superponen a un cajón (se excluye la zona de cajones) y entran en BOM/despiece/componentes/PDF/peso/costos.
- **Precio de referencia por uso de tableros:** el BFF calcula `referencePriceCents` con `buildBom(solveGeometry(state,catalog), catalog, state).totals.totalCents` al guardar el arquetipo; el BOM valora cada tablero según su uso real (estructura principal, cubierta/frentes de cajón, puertas y respaldo), canto, herrajes, fee y margen. Odoo lo persiste en `website_price` y en `list_price` del producto de tienda. Semilla actual: `under_stairs_cabinet` 464,49 USD y `custom_bench` 264,88 USD.
- **Listado total de piezas en fabricación:** `infiniti_manufacturing` v1.2.0 añade los modelos transitorios `infiniti.parts.list.wizard` y `infiniti.parts.list.line`, vista de asistente, menú **Fabricación → Listado total de piezas** y acción **Listado total de piezas** en la lista de órdenes de fabricación. Al seleccionar varias órdenes y pulsar **Generar listado de piezas**, consolida por pieza/material/espesor/medidas/veta/canto con cantidad total y órdenes de origen. Verificado con 2 órdenes (`WH/MO/00012` y `WH/MO/00013`): 23 piezas en 15 líneas.
- **Verificación:** `npm run typecheck`, `npm test` **117/117** (96 core + 21 BFF; nuevos tests de cajones en columnas, puertas horizontales/verticales sin solape, BOM de puertas y hardware por celda), `npm run build`, `npm run server:build`; E2E `S00032`/configuración `33`/`WH/MO/00013` con 14 piezas (4 frentes, 3 divisiones, respaldo), 4 kits y PDF de 73,2 KB; `S00031` (B, 667,13 USD); guardado visual `demo_refprice` recalculó precio de referencia 177,22 USD y lo propagó al producto; capturas regeneradas (16 instructivo incluida `04b-puertas.png`, 8 Odoo, 9 fabricación y 7 web).

**Criterios de aceptación:**

- [x] Los cajones se dividen en columnas con las divisiones verticales y cada celda consume su kit de herraje.
- [x] Las puertas se pueden configurar por división horizontal o vertical, nunca se superponen a cajones y se reflejan en 3D/BOM/PDF.
- [x] El precio de referencia se calcula según el uso de cada tablero y se sincroniza con Odoo/tienda.
- [x] En fabricación se obtiene el listado total de piezas consolidado al seleccionar los muebles/órdenes a fabricar.
- [x] Tests, migración `19.0.1.11.0`, capturas y documentación actualizados.

---

## FIX-026 — Apertura de puertas y animación en el visor

**Estado:** Hecho (2026-12-25). **Prioridad:** Alta. **Área:** Core / Scene / UI / Odoo.

**Objetivo:** permitir definir el sentido de apertura de las puertas (izquierda, derecha, arriba o abajo) y animarlas en el visor con un control análogo al de cajones.

**Implementado:**

- `ConfiguratorState.doors.opening` (`left` | `right` | `up` | `down`) y `ArchetypeSpec.defaults.defaultDoorOpening` / `infiniti.archetype.default_door_opening` (`default_door_opening`, migración `19.0.1.12.0`), serializados en catálogo y persistidos por el guardado visual.
- UI paso 4 **Interior**: segmentado **Sentido de apertura** (Izquierda/Derecha/Arriba/Abajo) y deslizador **Abrir puertas (vista)** 0–100 % (`viewport.openDoorsFactor`), deshabilitado sin puertas; resumen en paso 6.
- `FurnitureScene.tsx`: cada panel `door` se renderiza en un grupo pivotado en la bisagra y gira hasta 90° según el sentido (`left`: bisagra izquierda, `right`: derecha, `up`: borde superior, `down`: borde inferior), multiplicado por `openDoorsFactor`. Solo visual: no modifica medidas, BOM, peso ni precio.
- Verificación: `npm run typecheck`, `npm test` **117/117**, builds; Playwright con puertas verticales abiertas al 100 % en los cuatro sentidos y 0 errores de consola; captura `04b-puertas.png` con apertura derecha al 100 %.

**Criterios de aceptación:**

- [x] Se puede elegir apertura izquierda, derecha, arriba o abajo.
- [x] La animación 3D respeta el sentido elegido y el deslizador **Abrir puertas (vista)**.
- [x] El sentido se guarda en el estado/arquetipo y no altera precio ni despiece.

---

## FIX-027 — Silueta humana realista apoyada en el piso

**Estado:** Hecho (2026-12-25). **Prioridad:** Media. **Área:** Scene / Docs.

**Objetivo:** corregir la figura humana de referencia para que represente una persona real y sus pies toquen el piso.

**Implementado:**

- Nuevo `src/scene/humanSilhouette.ts`: genera una textura `CanvasTexture` determinista con una silueta anatómica de adulto de pie (cabeza, cuello, torso, brazos, manos, piernas y pies), con proporciones corregidas y pies en el borde inferior (`y = 1000`).
- `FurnitureScene.tsx`: sustituye el cilindro/cápsulas flotantes (que empezaban a ~21 % de la altura sobre el suelo) por un sprite con la silueta, centrado en la posición de la figura y con la base en `FLOOR_Y` (el mismo plano del piso); añade dos elipses de sombra de contacto.
- La altura real de la silueta (descontando el margen superior de la textura) coincide con `viewport.humanHeightCm` entre 100 y 230 cm; la textura se libera al desmontar.

**Verificación:**

- `npm run typecheck`, `npm test` **117/117**, `npm run build`; Playwright con la silueta activada a 175 cm y 230 cm, pies apoyados en el suelo y 0 errores de consola.

**Criterios de aceptación:**

- [x] La figura tiene silueta de persona real (no cilindros/cápsulas).
- [x] Los pies tocan el piso y la altura corresponde a la estatura configurada.
- [x] No hay regresiones en precio, despiece ni rendimiento del visor.

---

## FIX-041 — Contrato de pricing determinista y separación público/interno

**Estado:** Hecho en local (2026-12-27). **Área:** Core / BFF / Odoo / UI.

- Nuevo motor `src/core/pricing.ts` con `CostBreakdown` interno (`visibility: "internal"`, `pricingVersion`, tableros, retazos, cantos, herrajes, cajones, puertas, operaciones, fee, margen, redondeo y total) y `PublicQuote` mínimo (`totalCents`, `currency`, `weightKg`, `taxIncluded: false`, `pricingVersion`).
- `PricingConfig` ampliado con `materialCostMode`, `offcutValuePct`, `edgeBandTrimWastePct`, `roundingRule` y `pricingVersion`.
- Helpers `buildPublicQuote` y `sanitizePublicCatalog`; cálculo siempre en centavos enteros y determinista.

---

## FIX-042 — Costo de tableros y cantos por uso real del plan de corte

**Estado:** Hecho en local (2026-12-27). **Área:** Core / Nesting / BOM.

- Modo por defecto `used_area`: cobra únicamente los **m² realmente ocupados por las piezas en cada tablero abierto** (`Σ área de piezas colocadas / hoja × pricePerM2Cents`) y, si se usan retazos, los m² ocupados del retazo valorados a `offcutValuePct`; no se cobra el tablero completo ni el área no utilizada. El desglose `boards[]` expone `usedAreaM2`, `boardAreaM2` y `areaM2` facturada.
- Modos legados: `sheet_usage` (tablero completo por variante/lote) y `net_area` (área neta de piezas) conservados para comparación. `infiniti.settings.material_cost_mode` migrado a `used_area` en `19.0.1.18.0`.
- Canto por tipo con merma `edgeBandTrimWastePct`; desglose interno por material, espesor, variante/lote y retazos.
- El mismo plan determinista alimenta snapshot/PDF.

---

## FIX-043 — Costeo de cajones por tipo de cajón

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / Core / BOM / UI.

- Modelo Odoo `infiniti.drawer.type` (correderas, tiradores, caja, material/espesor/alto, minutos de armado, ancho/carga máximos) y semilla `standard`, `premium_softclose`, `push_open`.
- Campo `params.interior.drawerTypeId` en estado/tipos/menú y opciones públicas `drawerTypes[]` sin costos.
- Cada celda de cajón (`filas × columnas`) suma correderas, tirador, caja (laterales, trasera y fondo) y minutos de armado; cambiar tipo cambia BOM, peso y precio final.

---

## FIX-044 — Herrajes y mecanismos de puertas en el precio

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / Core / BOM / PDF.

- Modelo Odoo `infiniti.door.hardware.rule` por estilo `hinged` / `sliding` / `lift_up` / `none`, rangos de alto/ancho y cantidades de bisagras, tiradores, rieles, rodillos y mecanismos.
- Semilla de reglas batiente por altura (2/3/4 bisagras), corrediza y abatible; herraje `lift-mechanism`.
- El BFF/core determina estilo por tipo de apertura y dimensiones de hoja, agrega herrajes y minutos de montaje sin duplicar los placements de geometría; sin puertas no añade herrajes.

---

## FIX-045 — Fee de armado y operaciones internas de fabricación

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / Core / Snapshot / PDF.

- **Mano de obra derivada del sueldo (Ecuador):** `infiniti.settings` incorpora `labor_monthly_salary` (por defecto **620 USD/mes**, salario base de Ecuador), `labor_monthly_hours` (por defecto **160 h/mes**) y `labor_hourly_rate` = `sueldo / horas` (**3,875 USD/h**; serializado a 388 ¢/h). Al cambiar el sueldo o las horas se actualizan automáticamente `infiniti.fabrication.operation.cost_per_hour`, los centros semilla `WC-*` (`costs_hour`) y `assemblyCostPerHourCents`/`finishingCostPerHourCents`. Migraciones `19.0.1.19.0` y `19.0.1.5.1`.
- Modelo Odoo `infiniti.fabrication.operation` con plantillas por tipo de material, tablero, metro de canto, panel, cajón, puerta, módulo o pedido; tarifa/hora derivada del sueldo y minutos configurables.
- Semilla de operaciones internas: corte, canteado, taladrado/CNC, armado de módulos, acabados y embalaje; se suman a `CostoTotal` antes del margen junto al fee fijo del arquetipo.
- Las líneas internas llevan `visibility: "internal"` y nunca aparecen en `PublicQuote`, carrito, factura cliente ni UI pública.

---

## FIX-046 — Precio final, margen, redondeo, versión y precio de referencia

**Estado:** Hecho en local (2026-12-27). **Área:** Core / Odoo / Tienda.

- Precio final = `redondear(CostoTotal + Margen, roundingRule)` con reglas `cent`, `0.05`, `0.10`, `0.90` y `0.99`; impuestos siempre fuera.
- `pricingVersion` viaja en catálogo, quote, carrito, snapshot y PDF; los históricos no cambian al modificar tarifas.
- Precios de referencia recalculados con el nuevo motor y sincronizados en `website_price`/productos de tienda (27 arquetipos locales actualizados; base para migración FIX-049).

---

## FIX-047 — Presupuesto público en BFF, catálogo sanitizado y UI sin fee

**Estado:** Hecho en local (2026-12-27). **Área:** BFF / UI / Integración.

- `POST /api/v1/quote` valida en BFF con catálogo interno y devuelve solo `PublicQuote` + avisos públicos.
- `GET /api/v1/catalog` sanitizado: sin precios de materiales/herrajes/cantos, sin margen, tarifas, fee, duraciones, operaciones ni reglas internas.
- `POST /api/v1/cart` devuelve solo totales públicos; el desglose interno viaja a Odoo en el payload privado/snapshot.
- Inspector y barra de carrito muestran únicamente precio final, peso y texto “incluye materiales, herrajes, armado y acabados”, con estado “Calculando precio…” y debounce en store; ya no calculan `buildBom` en el navegador.

---

## FIX-048 — Administración Odoo de pricing y desglose interno

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / PDF / Seguridad.

- Menú **Configurador → Pricing** (solo `base.group_system`) con Tipos de cajón, Reglas de puertas y Operaciones internas; ajustes de costeo en `infiniti.settings` y `default_drawer_type_id` en arquetipos.
- **Administrador de plantillas de impresión (`infiniti.print.template`):** nuevo modelo y menú **Configurador → Plantillas de impresión** (`base.group_system`) para gestionar los templates del módulo por documento y empresa: Documento (`despiece_document`), Document Layout de Odoo (`report.layout`; por defecto **Bold**), mostrar imagen de referencia, mostrar desglose interno de costos y notas. El reporte de despiece invoca dinámicamente el layout seleccionado (`web.external_layout_bold` por defecto) y hereda logo, colores, tipografía, cabecera y pie del Document Layout de la empresa. Semilla vía `ensure_print_templates` y migración `19.0.1.20.0`; `infiniti_manufacturing` v1.6.0.
- Serialización interna en `/infiniti/api/v1/catalog` y migraciones `19.0.1.17.0` (configurador) / `19.0.1.4.0` (fabricación).
- Snapshot de fabricación conserva `costs.breakdown`, `boards`, `offcuts`, `edgeBands`, `hardware`, `drawers`, `doors`, operaciones, fee y margen; PDF interno muestra desglose completo y sigue siendo exclusivo del fabricante.

---

## FIX-049 — Migración de precios, pruebas integrales y cierre de la versión

**Estado:** Hecho en local (2026-12-27). **Área:** Core / BFF / Odoo / Docker / Docs.

- Recalculados los 27 arquetipos activos con `used_area` (m² usados por tablero), cajones, puertas y operaciones a tarifa derivada del sueldo base (620 USD / 160 h = 3,875 USD/h), con informe de diferencias y sincronización a `website_price`/productos; los snapshots históricos no se modifican.
- PDF de despiece con Document Layout **Bold** de Odoo, tabla de piezas agrupadas con columna **Cantidad**, total de piezas y desglose de tableros/retazos por material; caracteres especiales y acentos corregidos en módulos Odoo, core, BFF y documentos (migración `19.0.1.18.0` corrige nombres semilla existentes).
- **PDF y resumen:** el reporte usa el Document Layout **Bold** de Odoo (`web.external_layout_bold`) elegido dinámicamente desde `infiniti.print.template` (**Configurador → Plantillas de impresión**) con vista previa HTML embebida; `report.url=http://odoo:8069` en Docker permite a wkhtmltopdf cargar los assets y maquetar el PDF. El resumen del configurador muestra el **Listado de materiales**: en modo definición de arquetipo despliega materiales e insumos completos (piezas agrupadas con cantidades, cantos y herrajes/accesorios); en modo cliente y petición solo muestra la primera parte (resumen por material), sin piezas agrupadas, cantos ni herrajes. Sin precios ni costos.
- Suite: **152/152** pruebas (14 archivos, incluidas pricing `used_area`/`sheet_usage`/`net_area`, cajones, puertas, operaciones, redondeo, catálogo sanitizado, quote/carrito, homologación de cajones y resumen de materiales agrupado).
- Docker local reconstruido y validado; pendiente de aprobación para VPS.

---

## FIX-030 — Selección Tipo → Modelo, deep links y compatibilidad

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Store / Docs.

- `listFurnitureTypes`, `listArchetypesForType` y `createCustomStateForType` agrupan arquetipos activos por tipo y calculan el precio “desde” con BOM real.
- `store.ts` incorpora `selection` (`type` → `model` → configurador): `?tipo=` abre modelos, `?arquetipo=` abre directamente el configurador (compatibilidad), breadcrumb Tipo › Modelo y cambio de tipo/modelo.
- `TypeModelSelector.tsx` muestra Paso 1 Tipo con categorías y contadores, Paso 2 Modelo con presets, precios, imagen y “Personalizar desde cero”.
- Pruebas `selection.test.ts`; Playwright local: 10 tipos, 3 modelos de closet, deep link legado.

---

## FIX-031 — Odoo: administración de pasos, campos y opciones por tipo

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / Core / BFF / UI.

- Modelos `infiniti.furniture.type`, `infiniti.furniture.type.step` y `infiniti.furniture.type.field` (ACL solo `base.group_system`) con formularios, lista de pasos y edición inline de campos.
- Validación Odoo de `field_key` por blueprint, duplicados, condiciones declarativas y pasos fijos; unión de `furnitureTypes[]` al catálogo (`/infiniti/api/v1/catalog` → `/api/v1/catalog`).
- Semilla de los 10 tipos desde `furniture_type_seed.py`; el core prioriza el menú de Odoo sobre `defaultSteps` (`Catalog.furnitureTypes`).

---

## FIX-032 — Odoo: arquetipos por tipo y creación de nuevos arquetipos

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / BFF / Core / Tienda.

- `infiniti.archetype.furniture_type_id` obligatorio con validación de blueprint/geometría, `defaults_json`/`limits_json` sincronizados, filtro/agrupación por tipo y pestaña “Menú del tipo (heredado)” con enlace para editar el tipo.
- El endpoint visual valida `state.type`; alta de arquetipo en Odoo sincroniza producto de tienda e imagen. Migración `19.0.1.14.0` asigna tipos a arquetipos existentes.
- Verificado con alta `smoke_fix032` en Odoo: aparece en catálogo/BFF y producto `INF-ARCH-*`; se elimina la prueba después de validar.

---

## FIX-033 — Catálogo de accesorios y modelo de fabricación

**Estado:** Hecho en local (2026-12-27). **Área:** Core / Odoo / BOM / Snapshot / PDF.

- `HardwareSpec` amplía `category`, `uom` e `inventoryProductCode`; semilla de 12 herrajes/insumos (barras, soportes, patas, bisagras, tiradores, pasacables, perchas, fijaciones, pies, correderas).
- Productos `INF-HW-*` / `INF-ACC-*` con UoM unidad/metro y coste sincronizado.
- `FurnitureModel` añade `hardwarePlacements[]` y `accessories[]`; `Opening` admite `door`/`slide`; `PanelRole` añade plinth, leg, worktop, modesty_panel, mirror, corner_post, rod, shoe_shelf, desk_support, pedestal_side, panel_front, bay_divider, bench_top.
- BOM, snapshot, componentes, costos y PDF consumen placements (unidades o metros); nesting solo procesa tableros.

---

## FIX-034 — Tipos Organizador y Velador

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Odoo / BOM.

- Blueprint `box_layout`: grilla columnas/filas/cubos, repisas, cajones, puertas, zócalo y fondo; Velador con cajones, nicho, patas/zócalo/colgado, pasacables, puertas.
- 6 arquetipos semilla (3 Organizador, 3 Velador). Validación de cubos >= 15 cm y configuraciones válidas.

---

## FIX-035 — Tipos Cómoda y Zapatera

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Odoo / BOM.

- Cómoda con columnas y filas de cajones, tiradores, correderas, patas/zócalo y espejo opcional.
- Zapatera con niveles, inclinación, banco, torre y puertas; validación de niveles >= 12 cm y banco.
- 6 arquetipos semilla; panel de espejo y herrajes incluidos en BOM/snapshot.

---

## FIX-036 — Tipos Escritorio y Peinadora

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Odoo / BOM.

- Blueprint `desk`: tablero, soportes laterales/patas/cajonera, panel frontal, hueco de piernas, pasacables; Peinadora añade espejo, iluminación lógica, cajones laterales y nicho.
- Validaciones de hueco de piernas (>= 35 × 55 cm), cajonera (>= 90 cm de ancho), altura de tablero y patas.
- 6 arquetipos semilla y roles `worktop`, `desk_support`, `pedestal_side`, `modesty_panel`, `mirror`.

---

## FIX-037 — Tipo Closet modular por bahías

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Odoo / BOM.

- Campo `repeatable` `params.bays[]` con subcampos ancho y módulos (`segmented` múltiple shelf/hang/drawers/shoe); UI para añadir/quitar bahías.
- Validación 1–N bahías, 30–200 cm por bahía y suma <= ancho total.
- Barras de colgar (`rod-chrome` en metros + 2 soportes), repisas, zapateros, cajones con correderas/tiradores y puertas batientes o corredizas (`Opening.type = "slide"`).
- 3 arquetipos semilla (2 bahías, 3 bahías, vestidor abierto).

---

## FIX-038 — Tipo Esquinero en L / diagonal

**Estado:** Hecho en local (2026-12-27). **Área:** Core / UI / Odoo / BOM.

- Dimensiones `runACm/runBCm/depthACm/depthBCm/angleDeg`; dos tramos sin solape, poste/módulo de esquina, repisas, cajones y puertas orientadas.
- Validaciones de tramos/fondos y ángulo 45–135°. 3 arquetipos semilla.

---

## FIX-039 — Adaptar Bajo escalera y Banco al modelo de tipos

**Estado:** Hecho en local (2026-12-27). **Área:** Core / Odoo / Regresión.

- Los dos tipos actuales conservan blueprint, defaults, límites, precios de referencia (464,49 / 264,88 USD), productos, deep links y todo FIX-022–FIX-029.
- Suite de regresión en verde; la unión discriminada v3 convive con los 8 tipos nuevos.

---

## FIX-040 — Tienda, contenido, migraciones y validación integral

**Estado:** Hecho en local (2026-12-27). **Área:** Odoo / Docker local / Docs / QA.

- Migraciones idempotentes `19.0.1.13.0`–`19.0.1.16.0`: tipos/pasos/campos, relación de arquetipos, accesorios, arquetipos semilla nuevos, sincronización de etiquetas y productos de tienda.
- Docker local reconstruido (BFF + SPA + actualización Odoo) y validado con Playwright/Edge: selección de 10 tipos, closet con bahías repetibles y error de suma, escritorio con cajonera y validación de ancho, deep link legado, 0 errores de consola.
- Documentación actualizada; sin push ni despliegue en VPS hasta aprobación manual.

---

## FIX-029 ? Motor de menú dinámico y renderizador de campos

**Estado:** Hecho en local (2026-12-26). **Área:** Core / UI / Docs.

- `src/core/furnitureTypes/` añade `conditions.ts` (condiciones declarativas `all`/`any`/`not` y operadores), `menuTypes.ts` (`MenuStepSpec`, `FieldSpec`, `ResolvedMenuStep`), `defaultMenus.ts` (semilla de pasos/campos para Bajo escalera y Banco), `paths.ts` (lectura/escritura inmutable de rutas) y `menu.ts` (resolución de pasos/campos visibles, `applyMenuFieldChange`, `validateMenuSteps`).
- `wizard.ts` elimina `WIZARD_STEPS` fijo: `getWizardSteps(state, { steps? })` obtiene el menú del tipo, ordena por `sequence`, evalúa condiciones y oculta pasos sin campos visibles; los pasos fijos `start`/`end` siempre permanecen. `normalizeStateForCatalog` recoloca `viewport.stepId`; los estados con `stepIndex` legado se migran automáticamente.
- Validación: `validation.ts` emite claves canónicas (`params.*`, `dimensions.*`, `materials.*`, `viewport.*`); `getStepIssues`, `getFieldIssues`, `getUnassignedStepIssues`, `getStepStatuses` y `stepHasBlockingErrors` asignan incidencias al paso y campo correspondientes (incluidos campos ocultos como incidencia del paso).
- UI: `src/ui/Fields.tsx` renderiza genéricamente `number`, `integer`, `toggle`, `segmented`, `select`, `material`, `hardware` y `repeatable`; `Controls.tsx` recorre los pasos del tipo en asistente y modo experto sin secciones fijas, muestra errores inline y conserva el paso actual si sigue visible.
- Pruebas nuevas en `src/core/__tests__/menu.test.ts`; `npm run typecheck`, `npm test` **133/133** (10 archivos), `npm run build` y `npm run server:build` en verde.
- Especificación y estado en [`docs/nextversions/02-tipos-mueble-menu-dinamico-y-arquetipos.md`](./nextversions/02-tipos-mueble-menu-dinamico-y-arquetipos.md).

---

## FIX-028 ? Tipos de mueble, estado v3 y migración

**Estado:** Hecho en local (2026-12-26). **Área:** Core / BFF / Odoo / UI / Docs.

- `src/core/furnitureTypes/` con registro de blueprints, versión de contrato y `allowedFieldKeys` para los tipos implementados (`under_stairs_cabinet`, `bench`); códigos de los 10 tipos previstos en `codes.ts`.
- `ConfiguratorState` v3 discriminado por `type` con `params` (`topCompartment`, `interior`, `backPanel`, `doors`), migración automática `2.0.0 → 3.0.0` y normalización por catálogo; `ArchetypeSpec.typeCode` con fallback desde `geometry` y validación `ARCHETYPE_TYPE_MISMATCH`.
- Adaptados geometría, validación, BOM, snapshot, wizard, UI, fixtures y addon Odoo (`params` con compatibilidad v2); nueva prueba `furnitureTypes.test.ts`; `npm run typecheck`, `npm test` **123/123**, `npm run build` y `npm run server:build` en verde.
- Especificación y estado en [`docs/nextversions/02-tipos-mueble-menu-dinamico-y-arquetipos.md`](./nextversions/02-tipos-mueble-menu-dinamico-y-arquetipos.md).

---

## Implementado (FIX-008 a FIX-016, 2026-12-24)

- **FIX-008 — Productos de inventario:** nuevo addon `odoo/addons/infiniti_manufacturing` (v1.0.0, Odoo 19 Community) que enlaza `infiniti.material`, `infiniti.edgeband` e `infiniti.hardware` con `product.product` almacenables (`INF-MAT-*` en `m²`, `INF-EDGE-*` en `m`, `INF-HW-*` en `ud`), con coste inicial sincronizado al cambiar `price_per_m2`/`price_per_meter`/`unit_price`, referencia interna sin duplicados y columnas en las vistas de administración. 7 materiales, 3 cantos y 2 herrajes vinculados en la base Docker real.
- **FIX-009 — Variantes, BOM y snapshot:** `src/core/manufacturing.ts` (exportado en `src/core/index.ts`) construye el snapshot determinista con materiales, piezas, tableros, componentes por UoM, tipos de material y totales; `canonicalJson` y SHA-256 en el BFF (`server/app.ts`) viajan en `manufacturingSnapshot` dentro de `POST /api/v1/cart`. Odoo crea/reutiliza la variante `INF-CFG-<hash12>` en la plantilla almacenable **Mueble configurado (fabricación)** y el BOM `BOM-<hash12>`; configuraciones idénticas comparten variante y BOM.
- **FIX-010 — Despiece histórico:** modelo `infiniti.despiece.document` con snapshot JSON, hash SHA-256, versión, PDF QWeb y unicidad por configuración+versión; `write`/`unlink` bloqueados; adjunto `ir.attachment` bloqueado (`infiniti_despiece_locked`, sin sobrescribir contenido; se permiten actualizaciones técnicas de miniatura); botón **Descargar PDF** y enlace desde la orden de fabricación.
- **FIX-011 — Venta → MO:** ruta estándar MTO + Fabricar activada; al confirmar el pedido se crea la MO confirmada enlazada a la línea/configuración/BOM y con el adjunto PDF del despiece; disponibilidad estándar de componentes (`Not Available` si falta stock). Verificado con `S00008` y siguientes.
- **FIX-012 — Centros y operaciones:** semilla idempotente de los 6 centros (`WC-MELAMINA`, `WC-MDF`, `WC-MADERA`, `WC-METAL`, `WC-ENSAMBLAJE`, `WC-ACABADOS`), campos de mapeo en `infiniti.material.type` (`workcenter_id`, `operation_name`, `operation_duration_minutes`) y generación de `mrp.routing.workcenter`/workorders por tipo de material presente + Ensamblaje + Acabados si hay canto; ajustes de duración/centros globales en `infiniti.settings`.
- **FIX-013 — Empleados, estados y avance:** `mrp.workorder.infiniti_employee_id`, asignación/fecha/usuario, estados de negocio y avance en MO y workorder; filtros **Mis trabajos**, pendientes/en proceso/finalizadas y agrupaciones por empleado/centro/estado; menús **Mis órdenes de trabajo** y **Trabajos por centro**; inicio/fin estándar con autoasignación del empleado del usuario; `button_mark_done` bloquea el cierre con operaciones pendientes.
- **FIX-014 — Consumos, cierre, inventario y entrega:** cierre estándar de MO con consumo de BOM y movimiento de producto terminado a stock; creación de retazos `infiniti.offcut` enlazados a la MO al cerrar (`production_id`); trazabilidad pedido/configuración/despiece/MO/workorders/consumos/entrega; política de cancelación actualiza estado de configuración.
- **FIX-015 — Seguridad y pruebas:** grupos **Responsable de producción** (implica `mrp.group_mrp_manager`) y **Operario de taller** (implica `mrp.group_mrp_user`); ACL de lectura sobre despieces, configuraciones y empleados; documentos/adjuntos históricos inmutables; catálogo/configuración siguen solo `base.group_system`; single-company documentada. Verificación real en Docker: `npm run typecheck`, `npm test` (94/94), `npm run build`, `npm run server:build`, `-i infiniti_manufacturing` / `-u infiniti_manufacturing` y E2E `npm run docs:screenshots:fabricacion` en verde.
- **FIX-016 — Guía:** `docs/guias/guia-fabricacion-odoo.md` con 9 capturas reales y comando `npm run docs:screenshots:fabricacion`; se actualizan README, arquitectura, despliegue, backlog y este documento.

---

## Cobertura de requisitos funcionales de la especificación

| RF | Requisito resumido | Fixes |
| --- | --- | --- |
| RF-01 | Toda variante fabricable tiene despiece asociado | FIX-009, FIX-010 |
| RF-02 | Despiece consultable desde la fabricación | FIX-010 |
| RF-03 | Al generar fabricación se recupera el despiece | FIX-010, FIX-011 |
| RF-04 | Copia inmutable adjunta (preferentemente PDF) | FIX-010 |
| RF-05 | Cambios posteriores no modifican el histórico | FIX-010 |
| RF-06 | Materiales enlazados a productos de inventario | FIX-008, FIX-009 |
| RF-07 | Identificar tipo de material requerido | FIX-008, FIX-009, FIX-012 |
| RF-08 | Operaciones dirigidas al centro correspondiente | FIX-012 |
| RF-09 | Fabricación con varios centros | FIX-012 |
| RF-10 | Consultar trabajos pendientes/en ejecución por centro | FIX-012, FIX-013, FIX-016 |
| RF-11 | Relación operaciones ↔ fabricación origen | FIX-012, FIX-013 |
| RF-12 | Empleado responsable por trabajo | FIX-013 |
| RF-13 | Varias órdenes asignadas a un empleado | FIX-013 |
| RF-14 | Filtrar trabajos por empleado y centro | FIX-013, FIX-016 |
| RF-15 | Registrar inicio y finalización | FIX-013 |
| RF-16 | Consultar avance de fabricación | FIX-013, FIX-014 |
| RF-17 | Finalizar tras operaciones y registrar consumos | FIX-014 |

---

## Orden recomendado

1. **FIX-001**, **FIX-002**, **FIX-003**, **FIX-004**, **FIX-005**, **FIX-006** y **FIX-007** están completados: instructivo con capturas reales, catálogo de Odoo (materiales, tipos, colores, arquetipos, tableros con varias variantes/lotes y cantos, todo administrado solo por administradores), motor de corte por coste/desperdicio, tema visual alineado con el Website de Odoo y asistente de 6 pasos mejorado con validación por paso.
2. **No hay tareas pendientes del backlog FIX-001–FIX-007.** La tabla «Componentes y cantos» ya cubre la demanda que muestra Cutting Optimization Pro (medidas, cantidad, material, fibra, etiqueta, tipo de canto y bordes); no se requiere integración adicional.
3. **Fabricación bajo demanda (FIX-008 a FIX-016):** implementada y verificada el 2026-12-24. El orden seguido fue **FIX-008** → **FIX-009** → **FIX-010** → **FIX-011**; en paralelo/después **FIX-012** → **FIX-013** → **FIX-014**; cierre con **FIX-015** (seguridad/migraciones/E2E) y **FIX-016** (guía y capturas regenerables). Las decisiones de [`09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md) se aplicaron según las recomendaciones (D-01: `src/core` + addon propio; D-12: addon `infiniti_manufacturing`; snapshot congelado en carrito; PDF QWeb en Odoo; variables MTO+Manufactura; estados nativos + estado de negocio calculado).
4. **FIX-017 — Imagen de referencia del mueble a fabricar:** implementado y verificado el 2026-12-24. Captura 3D/fallback 2D en el configurador, almacenamiento inmutable en documento/MO, PDF con imagen y evidencia E2E (`S00017` / `WH/MO/00008`).
5. **FIX-018 — Imagen de referencia en el alta visual de arquetipos:** implementado y verificado el 2026-12-24 (`infiniti.archetype.reference_image`, `referenceImageDataUrl` en catálogo, tarjeta del cliente; creación visual de arquetipo temporal y limpieza).
6. **FIX-019 — Despiece exclusivo del fabricante:** implementado el 2026-12-24; el cliente no ve piezas/cortes/componentes en el configurador, mientras el cálculo interno y el despiece histórico/PDF en Odoo siguen activos para costos y fabricación.
7. **FIX-020 — Flujo de estimación de costos con fee de fabricación:** implementado y verificado el 2026-12-24 (fee fijo + tarifas/hora de centros, snapshot con operaciones y PDF de costos, ejemplos A–E, tests 117/117, pedido `S00032`). Ver [`10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md).
8. **FIX-021 — Contenido del sitio web Odoo:** implementado y verificado el 2026-12-24 (páginas, menú, tienda con 5 categorías/8 productos, enlaces productos↔configurador y arquetipos↔configurador visual, capturas `docs/guias/img/web/`). Ver [`11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).
9. **FIX-022 — Guardar arquetipo desde la configuración visual:** implementado y verificado el 2026-12-24 (botón **Guardar arquetipo** y **Guardar y abrir configurador visual**, validación de código y alta real desde Odoo).
10. **FIX-023 — Divisiones verticales por división horizontal:** implementado y verificado el 2026-12-24 (campo/límites en arquetipo y UI, paneles `vertical_divider` en geometría/despiece/componentes/PDF, pedido `S00032`/`WH/MO/00013`, tests 117/117).
11. **FIX-024 — Respaldo configurable y arquetipos como productos:** implementado y verificado el 2026-12-25 (respaldo 3 mm/material/espesor en 3D y costos, campos de arquetipo + migración `19.0.1.10.0`, producto `INF-ARCH-<CODE>` en tienda con CTA al configurador, tests 117/117, capturas y E2E `S00032`/`WH/MO/00013`).
12. **FIX-025 — Cajones divididos, puertas, precio de referencia y listado total de piezas:** implementado y verificado el 2026-12-25 (cajones en columnas, puertas horizontales/verticales sin solape, precio de referencia por uso de tableros y asistente de listado total de piezas en fabricación; tests 117/117, `infiniti_configurator` v1.12.0 e `infiniti_manufacturing` v1.2.0).
13. **FIX-026 — Apertura de puertas y animación:** implementado y verificado el 2026-12-25 (sentido izquierda/derecha/arriba/abajo, deslizador **Abrir puertas (vista)** y giro 3D sobre bisagra; migración `19.0.1.12.0`).
14. **FIX-027 — Silueta humana realista apoyada en el piso:** implementado y verificado el 2026-12-25 (silueta anatómica en `humanSilhouette.ts`, sprite con pies en el piso y sombra de contacto, altura 100–230 cm; sin cambios de precio/despiece).
