# 03 — Arquitectura del sistema


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2 / infiniti_notifications 1.1.1):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

> Decisión de despliegue e integración comercial: ver [`06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md). Resumen: **configurador independiente + BFF + Odoo como backend de ecommerce**.

## Stack

| Área | Herramienta |
| --- | --- |
| Lenguaje | TypeScript estricto (unidades internas en `mm`, importes en centavos) |
| Frontend | React 19 + Vite 8 + Zustand 5 + Zod 4 |
| 3D | Three.js + `@react-three/fiber` + `@react-three/drei` |
| Backend / integración | BFF con Hono sobre Node >= 22 |
| Pruebas | Vitest |
| Comercio | Odoo (catálogo, impuestos, carrito, pedidos, facturación) |

## Vista general

```text
src/core/         TS puro y determinista (sin React, Three, DOM ni APIs de navegador)
src/scene/        Render 3D (R3F/Three): mallas, PBR, cotas, escala humana, animación, GLB
src/ui/           React + Zustand: wizard, modo experto, paneles, barra de precio/peso, visor 2D
src/integration/  Cliente HTTP del BFF (fetch tipado, validación Zod, sin secretos)
src/workers/      Pendiente: glue de Web Worker para despiece en lotes grandes
server/           BFF Hono: catálogo validado/cacheado y add-to-cart recalibrado; cliente del addon Odoo
odoo/             Addon propio `infiniti_configurator` (modelos, API interna, vistas y seed)
docs/             Especificaciones, ADR, guías, manual técnico, costos, contenido web y backlog
```

Mapa del flujo de datos:

```text
UI (Zustand) ──estado JSON──► core/validation ─► core/geometry ─► core/bom + core/pricing
                                      │                                   │
                                      ▼                                   ▼
                               scene/FurnitureScene                 core/nesting ─► BFF/snapshot de fabricación (no visible al cliente)
                                                                          │
                                       (solo al cotizar)                  ▼
UI ─► integration/api ─► server/ (valida + recalcula con core) ─► addon Odoo /infiniti/api/v1/cart ─► sale.order (carrito/pedido)
```

Reglas duras:

- `src/core/` no importa `react`, `three`, `@react-three/*` ni APIs del DOM/navegador. Debe poder ejecutarse igual en Node (tests y BFF) que en el navegador.
- `src/scene/` solo renderiza a partir del modelo que produce `core`; no contiene reglas de negocio ni precios.
- `src/ui/` orquesta estado y presentación; no duplica fórmulas de negocio.
- `server/` no importa React ni Three; comparte `src/core/` para revalidar/recalcular.
- El navegador nunca llama a Odoo directamente ni recibe credenciales.

## Módulos de `src/core/`

| Módulo | Responsabilidad |
| --- | --- |
| `schema.ts` | Tipos + esquemas Zod (estado v3 con unión discriminada por `type` y migración v2?v3, materiales, tipos de material, colores, arquetipos con `typeCode`/defaults/límites/restricciones, tableros, opciones de precio, tema) y validación de coherencia. |
| `furnitureTypes/` | Registro de tipos/blueprints (10 tipos implementados), contrato de campos, menús semilla (incluye `layoutMenus.ts`), condiciones, validación de menús y metadatos comerciales; el catálogo Odoo `furnitureTypes[]` puede sobrescribir pasos/campos/orden. |
| `theme.ts` | Utilidades deterministas de color/contraste WCAG y `buildThemeTokens(theme)`: deriva los tokens visuales (superficies, tinta, acento, estados, despiece y escena) desde el tema de Odoo. |
| `catalog.ts` | Catálogo versionado: materiales (código, tipo, color, espesor, densidad, precio/m², PBR), tipos y colores de material, arquetipos de mueble con fallbacks integrados (`BUILT_IN_MATERIAL_TYPES`, `BUILT_IN_ARCHETYPES`), filtrado de materiales permitidos por arquetipo, tamaños/lotes de tablero por material (`boardSizes` con `listBoardSizes` y respaldo `boardWidthMm`/`boardHeightMm` o `2400 × 3050 mm` global), cantos, herrajes, margen y moneda. |
| `geometry.ts` | Solver de Bajo escalera y Banco (cubierta inclinada/recta, maletero, divisiones, cajones, puertas, respaldo) y despacho a `layoutGeometry.ts` para los tipos modulares; expone `hardwarePlacements[]`, `accessories[]`, `Opening` drawer/door/slide y roles de panel ampliados. |
| `layoutGeometry.ts` | Solver determinista de Organizador, Velador, Cómoda, Zapatera, Escritorio, Peinadora, Closet por bahías y Esquinero: paneles, cajones, puertas, barras, patas, fijaciones, pasacables, topes y consumos de herrajes. |
| `validation.ts` | Reglas de dominio: rangos dinámicos del arquetipo, holgura mínima entre frentes `>= 3 mm`, gálibo bajo inclinación, colisiones, arquetipo desconocido y materiales no permitidos por tipo/color. Errores bloqueantes vs advertencias. |
| `wizard.ts` | Motor del asistente sobre el menú del tipo (Odoo o semilla), cambio de arquetipo, normalización con `viewport.stepId`, mapeo de incidencias por `field_key` y clamp de estados de todos los tipos. |
| `pricing.ts` | Motor de pricing versionado: `CostBreakdown` interno y `PublicQuote`; costeo `used_area` (m² usados por tablero, por defecto), `sheet_usage`/`net_area` legados, retazos, merma de canto, tipos de cajón, reglas de puertas, operaciones internas, fee fijo, margen, redondeo y `sanitizePublicCatalog`. |
| `bom.ts` | Fachada de BOM/pricing y peso + despiece: piezas de corte (`CutPiece`), hardware, totales, `breakdown` interno, operaciones y compatibilidad; consume `computePricing` de `pricing.ts`. |
| `nesting.ts` | Optimizador guillotina 2D: agrupación estricta por `(materialId, thicknessMm)`, `kerfMm`, veta, varias variantes/lotes de tablero por material (modo fijo + dinámico), coste por tablero explícito o derivado de `pricePerM2Cents`, reutilización de retazos y registro de remanentes; cartera determinista de 112 estrategias (orden × heurística × regla de corte) + búsqueda local determinista sobre el orden; objetivo por coste/desperdicio y desempate por `id`. |
| `index.ts` | API pública del core. |

Contratos clave (orientativos, se ajustan con tests):

```ts
interface FurnitureModel {
  archetype: ArchetypeId;        // string: código de infiniti.archetype (p. ej. "under_stairs_cabinet")
  boundsMm: { widthMm: number; depthMm: number; heightLeftMm: number; heightRightMm: number; heightMaxMm: number };
  panels: PanelBox[];            // tamaño, posición, rotación, material, veta, cantos
  openings: Opening[];           // cajones para animación y cotas
  warnings: ValidationIssue[];
}

interface QuoteTotals {
  currency: string;
  materialCostCents: number;
  edgeBandingCostCents: number;
  hardwareCostCents: number;
  marginCents: number;
  subtotalCents: number;         // sin impuestos; Odoo aplica impuestos
  weightKg: number;
}
```

## Determinismo

El mismo estado JSON + misma `catalogVersion` debe producir siempre el mismo modelo, precio, peso y plan de corte:

- Sin `Math.random()`, `Date.now()` ni orden dependiente de claves de objeto en `src/core/`.
- IDs estables derivados de `instanceId` y rol de pieza.
- Unidades enteras: milímetros (`mm`) en geometría y despiece; centavos en importes. Redondeo solo en la frontera de presentación.
- Orden total en el optimizador: dimensiones y, como desempate, `id`.
- Formato de números/idioma solo en UI (`Intl`), nunca para construir IDs o decisiones del core.
- Tests de repetibilidad: ejecutar dos veces con el mismo estado y comparar serialización canónica (`canonicalJson` también se usa para el snapshot de fabricación y su SHA-256).

## Render 3D (`src/scene/`)

- Iluminación y materiales según [`04-lookdev-spec.md`](./04-lookdev-spec.md): HDRI/IBL de estudio neutro, luz direccional con sombras suaves, contact shadows; PBR con `albedo`/`roughness`/`normal` y UV orientadas a la veta.
- La escena consume `FurnitureModel`. Los cambios de parámetros recalculan el modelo en el core y la escena actualiza mallas en `< 16 ms` para cambios típicos.
- **Gestión de memoria WebGL obligatoria:** liberar en desmontaje y al reemplazar recursos todo `BufferGeometry`, `Material`, `Texture` y `WebGLRenderTarget` creados manualmente. Reutilizar materiales/texturas compartidas y usar geometría instanciada para herrajes y piezas repetidas.
- Rendimiento: `dpr` limitado, sombras acotadas, texturas KTX2 comprimidas, carga diferida de la escena, y `frameloop="demand"` cuando no haya animación para no consumir GPU en reposo.
- Cotas 3D legibles con fondo de alto contraste, silueta humana realista configurable (`175 cm` por defecto, textura `humanSilhouette.ts` apoyada en el piso con sombra de contacto) y animación abrir/cerrar de cajones y puertas.
- Exportación `GLB` aislada en `scene/glbExport.ts` (Fase 2: `USDZ`/AR).

## UI (`src/ui/`)

- Estado serializable en Zustand (`src/ui/store.ts`) con persistencia validada en `localStorage`; el estado persistido/importado se normaliza con `normalizeStateForCatalog` (arquetipo activo, límites, materiales, vista y paso) antes de validarlo y nunca restaura configuraciones inválidas.
- Wizard de 6 pasos + toggle a modo experto: arquetipo, dimensiones, maletero, interior, materiales/herrajes, resumen. En modo experto todas las secciones y la vista están visibles.
- Wizard mejorado (FIX-007): tarjetas de arquetipo dinámicas desde Odoo (icono, descripción, medidas recomendadas y geometría) con **Cargar valores recomendados**; límites de dimensión, maletero e interior tomados de `archetype.limits`; cambio de arquetipo conservando medidas e interior actuales ajustados a los nuevos límites; problemas inline por paso; puntos de paso con estado (`ok`/`warning`/`error`); **Siguiente** bloqueado solo por errores del paso actual; y Resumen con materiales, estado por paso y accesos **Ir al paso**.
- Selectores de material con muestra de color PBR, código, tipo y color dinámicos desde Odoo (`materialTypeLabel`/`materialColorLabel`), espesor, precio/m², tamaños/lotes disponibles (`listBoardSizes`) y filtrado por tipos/colores permitidos por el arquetipo (`listMaterialsForArchetype`).
- Tema visual (`src/ui/theme.ts`): `applyTheme` escribe las variables CSS derivadas del tema de Odoo en `<html>` antes de renderizar; `styles.css` solo contiene el fallback de Odoo 19 en `:root` y usa variables para superficies, texto, acento, estados, despiece y barra de carrito.
- Barra inferior fija con precio orientativo sin impuestos y peso, y botón **Añadir al carrito** con `Idempotency-Key`, estados de carga/error/reintento y enlace `cartUrl`. Al añadir al carrito se captura la imagen de referencia del mueble (`src/ui/referenceImage.ts`): render 3D del canvas (WebGL) normalizado a JPEG o, como fallback, dibujo 2D axonométrico con los paneles de `solveGeometry`; se envía como `referenceImage` al BFF.
- El despiece 2D (piezas, cortes y componentes) ya **no se muestra al cliente** (FIX-019); el cálculo sigue en core/BFF para costos y el fabricante lo consulta en Odoo (`infiniti.despiece.document`/PDF y MO). El código de `CutPlan2D` permanece en el repositorio como base para futuras vistas internas de fabricante, fuera del bundle público.
- Escena 3D cargada de forma diferida (`React.lazy`): paneles PBR, cotas 3D, silueta humana realista de pie apoyada en el piso (`src/scene/humanSilhouette.ts`), apertura de cajones, cámara que encuadra el mueble y liberación de materiales/texturas/geometrías.
- Accesibilidad: controles etiquetados, foco visible, contraste, `aria-live` en errores y navegación por teclado.

## Web Worker

- **Pendiente.** El cálculo de despiece se hace de forma síncrona y memoizada en la UI con `optimizeFurnitureCuts`; para lotes grandes (> ~150 piezas) se trasladará a `src/workers/nesting.worker.ts` con `{ pieces, remnantPool, options }`.
- El worker se reiniciará/terminará al desmontar y no accederá a React ni a la escena.

## BFF (`server/`)

Hono sobre Node >= 22, con la misma origen pública que la SPA:

- `GET /api/health`: liveness.
- `GET /api/v1/theme`: tema visual del Website activo de Odoo, validado con Zod, cacheado (`CATALOG_CACHE_TTL_MS`) y con fallback `DEFAULT_THEME` si Odoo falla o el payload es inválido (cabecera `Cache-Control: no-store`).
- `GET /api/v1/catalog`: snapshot del catálogo desde el addon Odoo, validado con Zod y cacheado (`CATALOG_CACHE_TTL_MS`).
- `POST /api/v1/cart`: valida con Zod + `src/core`, recalcula totales, exige `Idempotency-Key`, construye el snapshot de fabricación (`buildManufacturingSnapshot` + `canonicalJson` + SHA-256), valida `referenceImage` opcional (`data:image/(png|jpeg|webp);base64`, máx. 1,4 M) y llama a `POST /infiniti/api/v1/cart` del addon reenviando cookie/host/proto junto con `referenceImage` y `manufacturingSnapshot`; devuelve `cartUrl` y totales autoritativos.
- Cotizaciones (`/api/v1/quotes`) y retazos (`/api/v1/offcuts`): no incluidos en esta fase; el addon ya modela `infiniti.offcut` y el catálogo los expone.
- Cliente Odoo aislado en `server/odoo/client.ts` (timeout, errores tipados, token interno).
- Pendiente de endurecimiento para producción: rate limit y límite de body en el BFF/proxy, CSP y TLS en el borde.
- Detalle de contrato, seguridad, variables y despliegue en [`06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md), [`09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md) y [`07-despliegue-docker.md`](./07-despliegue-docker.md).

## Fabricación bajo demanda (`infiniti_manufacturing`)

Addon Odoo 19 Community v1.2.0 dependiente de `infiniti_configurator`, `sale_management`, `sale_stock`, `sale_mrp`, `stock`, `mrp` y `hr`:

- **Inventario:** `infiniti.material`, `infiniti.edgeband` e `infiniti.hardware` enlazan `product_id` almacenable (`INF-MAT-*` en `m²`, `INF-EDGE-*` en `m`, `INF-HW-*` en `ud`) con coste sincronizado.
- **Variante y BOM:** `infiniti.manufacturing.service` valida el hash del snapshot, crea/reutiliza la variante `INF-CFG-<hash12>` en la plantilla **Mueble configurado (fabricación)** (ruta MTO + Manufactura) y el BOM `BOM-<hash12>` con líneas de materiales/cantos/herrajes y operaciones por tipo de material + Ensamblaje + Acabados. `mrp.bom.infiniti_snapshot_hash` vincula el BOM al snapshot.
- **Despiece histórico:** `infiniti.despiece.document` (snapshot JSON, SHA-256, versión, PDF QWeb, unicidad configuración+versión) es inmutable; `ir.attachment` con `infiniti_despiece_locked` no permite modificar contenido/identidad (solo actualizaciones técnicas como la miniatura). Incluye imagen de referencia (`reference_image`, MIME, origen `scene`/`fallback`/`placeholder`, hash y nombre) embebida en el PDF y adjuntada a la MO (`Referencia - <MO>.<ext>`, botón **Referencia** y vista previa).
- **Orden de fabricación:** ruta estándar MTO + Manufactura al confirmar el pedido; `mrp.production` enlaza `infiniti_configuration_id`, `infiniti_despiece_document_id`, `infiniti_despiece_attachment_id`, hash/versión, estado de negocio (`infiniti_business_state`) y avance (`infiniti_progress_pct`). El cierre exige workorders finalizadas y consume el BOM; al cerrar crea retazos en `infiniti.offcut` (`production_id`).
- **Centros y empleados:** 6 centros semilla (`WC-MELAMINA`, `WC-MDF`, `WC-MADERA`, `WC-METAL`, `WC-ENSAMBLAJE`, `WC-ACABADOS`); mapeo en `infiniti.material.type` (`workcenter_id`, `operation_name`, `operation_duration_minutes`); `mrp.workorder.infiniti_employee_id` persistente, fecha/usuario de asignación, estados de negocio y filtros/menús **Mis órdenes de trabajo** y **Trabajos por centro**.
- **Despiece exclusivo del fabricante (FIX-019):** el configurador del cliente no muestra piezas, cortes ni componentes; el despiece sigue calculándose en core/BFF para costos/snapshot y se consulta en Odoo (`infiniti.despiece.document`, PDF histórico y componentes de la MO).
- **Arquitectura visual de arquetipos (FIX-018/FIX-022):** el formulario de `infiniti.archetype` permite subir `reference_image`; el catálogo expone `referenceImageDataUrl` y la tarjeta del cliente lo muestra (icono como fallback). El formulario y la lista incorporan **Guardar arquetipo** / **Guardar y abrir configurador visual** hacia `/configurador/?arquetipo=<code>` (FIX-021/FIX-022).
- **Costos con fee de fabricación (FIX-020):** `src/core/bom.ts` calcula operaciones por tipo de material + ensamblaje + acabados y fee fijo del arquetipo antes del margen; `schema.ts`/`manufacturing.ts` propagan duraciones/tarifas y congelan `costs.operations[]` en el snapshot. `/infiniti/api/v1/catalog` expone `materialTypes[].operationDurationMinutes/costPerHourCents`, `pricing.assembly*`/`finishing*` y `archetypes[].fabricationFeeFixedCents` desde `mrp.workcenter.costs_hour`, tipos de material y ajustes; el PDF histórico añade el bloque interno de costos. Semilla local: fee fijo 10 USD y tarifas de centros 12/14/16/18/15/13 USD/h.
- **Sitio web Odoo (FIX-021):** `website_content.py` (hook + migraciones `19.0.1.7.0`, `19.0.1.9.0` y `19.0.1.10.0`) publica páginas, menú, 5 categorías, 8 productos de ejemplo y un producto configurable por arquetipo activo usando los componentes/snippets del theme de Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc o_cc1..5`, `bg-o-color-*`, `btn-primary`, formularios `s_website_form`) en lugar de estilos hexadecimales fijos; `views/website_templates.xml` enlaza cada ficha de producto con `/configurador/` y los configuradores por arquetipo (`/configurador/?arquetipo=<code>`) y añade pie de página con legales usando las mismas clases del theme. El configurador interpreta `?arquetipo=<code>`/`?archetype=` al iniciar, preselecciona el arquetipo activo y limpia el parámetro; la barra superior enlaza Inicio, Muebles a medida y Tienda.
- **Guardado visual de arquetipos (FIX-022):** el formulario de `infiniti.archetype` incluye **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** (abre `/configurador/?arquetipo=<code>&modo=arquetipo`). En modo arquetipo la SPA muestra **Modo arquetipo** y sustituye **Añadir al carrito** por **Guardar arquetipo**; `POST /api/v1/archetype` valida con Zod/core, reenvía cookie/host/proto al addon (`POST /infiniti/api/v1/archetype`), exige administrador y actualiza los valores recomendados (dimensiones, maletero, interior, materiales/herraje) y `reference_image` con la captura 3D/fallback actual.
- **Divisiones verticales por división horizontal (FIX-023):** `interior.verticalDivisionsPerShelf` (default 1; límites 0–6 en el arquetipo) genera paneles `vertical_divider` en `geometry.ts` en cada división horizontal: nivel inferior (aunque haya cajones; sin repisas/cajones sigue siendo el nivel 1), vanos entre repisas, último vano y maletero superior; etiquetas `División vertical nivel i - j` y `División vertical maletero - j`. La altura de cada división llega exactamente a la cara inferior de la cubierta (en inclinados, a la pendiente en la x del panel), corrigiendo el hueco superior. Se propagan a BOM, plan de corte, piezas/componentes del snapshot, PDF histórico, peso y costos; el paso 4 permite ajustar el número y la validación avisa si los compartimentos quedan demasiado estrechos (<80 mm).
- **Respaldo trasero y arquetipos como productos (FIX-024):** `ConfiguratorState.backPanel` (`enabled`, `materialId`, `thicknessMode`, `thicknessMm`) añade un panel `back_panel` en `geometry.ts` y lo incluye en BOM/peso/costos; el arquetipo expone `backPanelRequired`, `defaultBackPanelMaterialId`, `defaults.backPanelThicknessMode` y `defaults.backPanelThicknessMm` (semilla 3 mm), con validación `BACK_PANEL_REQUIRED` y rango 0,5–50 mm. `website_content.py` sincroniza un `product.template` por arquetipo (`INF-ARCH-<CODE>`) en la categoría **Muebles a medida**, con precio de referencia `website_price` y ficha que sustituye el carrito directo por el CTA al configurador; alta/edición/baja del arquetipo mantiene publicado/oculto su producto.
- **Cajones en columnas, puertas, precio de referencia y listado total de piezas (FIX-025):** `computeInteriorBounds` calcula columnas de cajón = `verticalDivisionsPerShelf + 1` y `geometry.ts` genera frentes por fila/columna (un kit de herraje por celda). `ConfiguratorState.doors` (`mode`: `none`/`horizontal`/`vertical`; `opening`: `left`/`right`/`up`/`down`; con `ArchetypeSpec.defaults.defaultDoorMode`/`defaultDoorOpening`) añade paneles `door` de tablero secundario por cada división horizontal libre de cajones o por cada columna vertical desde encima de los cajones, sin solaparse nunca con `drawer_front`; `FurnitureScene.tsx` anima cada puerta girándola sobre su bisagra según `opening` y `viewport.openDoorsFactor` (igual que `openFactor` para cajones). `POST /api/v1/archetype` calcula `referencePriceCents` con `buildBom(solveGeometry(state,catalog))` (coste según uso de cada tablero) y Odoo actualiza `website_price` y el precio del producto. `infiniti_manufacturing` v1.2.0 añade `infiniti.parts.list.wizard` / `infiniti.parts.list.line` para consolidar el listado total de piezas de una selección de órdenes de fabricación.
- **Seguridad:** catálogo/configuración siguen solo `base.group_system`; grupos `Responsable de producción` y `Operario de taller`; ACL de lectura sobre despiece/configuración/empleados; una sola empresa/almacén.
- **BFF/core:** `src/core/manufacturing.ts` construye el snapshot determinista; `server/app.ts` añade `manufacturingSnapshot: { json, hash }` al payload del carrito y rechaza configuraciones sin encaje de corte (`ManufacturingSnapshotError`).
- **Guía:** [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) y 9 capturas reales regenerables con `npm run docs:screenshots:fabricacion`.

## Pruebas y calidad

- Vitest en `src/core/__tests__/` (92 tests) y `server/app.test.ts` (21 tests; 113 en total, 8 archivos):
  - catálogo/estado por defecto y rechazo de catálogos inválidos, incluida la validación de `boardSizes` y `listBoardSizes`; arquetipos incoherentes, etiquetas dinámicas de tipo/color con respaldo, derivación de colores en catálogos antiguos, filtrado por tipo/color, arquetipos inactivos, estados por arquetipo con restricciones y fallbacks sin arquetipos/tipos/colores;
  - validación de rangos dinámicos del arquetipo, holguras (`>= 3 mm`), materiales desconocidos o no permitidos por tipo/color, arquetipo desconocido, cajones bajo la inclinación, banco plano y respaldo requerido/espesor;
  - cajones divididos en columnas, puertas horizontales/verticales sin solaparse con cajones, BOM de puertas y kit de herraje por celda;
  - geometría inclinada, maletero, gálibo de frentes, arquetipos dinámicos rectos, determinismo, divisiones verticales por cada división horizontal (nivel inferior con/sin cajones, vanos entre repisas, último vano, maletero, ausencia con 0 divisiones y encuentro con la cara inferior de la cubierta) y respaldo (material, color, espesor propio/igual al mueble);
  - asistente (`wizard.test.ts`): 6 pasos, cambio de arquetipo conservando medidas/interior, ajuste a límites/restricciones, valores recomendados conservando unidades/vista, normalización de estados obsoletos/válidos/arquetipo inactivo, clasificación de incidencias/estados por paso y bloqueo solo por errores;
  - peso/precio con casos conocidos y redondeo en centavos; fee de fabricación con fee fijo, operaciones por tipo de material, ensamblaje/acabados y desglose multi-tipo; normalización de divisiones verticales en el asistente y validación de límites/compartimentos estrechos;
  - nesting: agrupación, kerf, veta bloqueada vs `allowGrainRotation`, retazos, piezas demasiado grandes, orden estable, elección/combinación de variantes de tablero por coste y desperdicio, coste explícito/derivado, búsqueda local que reduce tableros y ausencia de solapes/piezas duplicadas;
  - tema: normalización/mezcla de color, luminancia y ratio de contraste WCAG, `ensureContrast`, validación Zod de hex y pilas de fuentes, tokens AA para Odoo por defecto, tema personalizado, primario oscuro y primario claro, y determinismo;
  - BFF: catálogo validado (incluidos `materialTypes`, `colors`, `archetypes` y catálogos legados vacíos), `Idempotency-Key`, `Origin`, recálculo servidor + reenvío de cookie, configuración inválida sin llamar a Odoo, rechazo de materiales no permitidos por arquetipo, etiqueta de arquetipo del catálogo/dinámico en el nombre del pedido y Odoo caído → 503; tema validado, fallback por caída y por payload inválido, y caché por TTL; snapshot de fabricación determinista, componentes por UoM, tipos de material, piezas y rechazo de piezas que no caben (`manufacturing.test.ts`), fee de fabricación configurable en precio/snapshot, reenvío de `manufacturingSnapshot.json/hash` y de `referenceImage` en el carrito, rechazo de imágenes con formato inválido, propagación de `referenceImageDataUrl` del arquetipo en el catálogo, guardado visual del arquetipo con reenvío de payload/cookie/referencia, rechazo de configuración inválida/código incoherente y 403 para no administradores.
- Criterios funcionales en [`05-acceptance-criteria.md`](./05-acceptance-criteria.md).
- Puerta de CI: `npm run typecheck && npm run test && npm run build && npm run server:build`.
- Verificación de integración real (Docker Compose + Odoo 19): **completada y verificada** (catálogo, carrito, impuestos, `/shop/cart`, idempotencia, fabricación bajo demanda FIX-008 a FIX-020 y sitio web FIX-021); evidencia en [`07-despliegue-docker.md`](./07-despliegue-docker.md#3-estado-de-verificación-en-este-entorno), [`guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md) y [`11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).

## Hoja de ruta

- [x] **0. Scaffold y base:** `package.json`, tsconfig, Vitest, skills de agentes, CI local.
- [x] **1. Core determinista:** esquemas Zod, catálogo, solver geométrico, validación, costes/BOM y nesting con tests.
- [x] **2. Configurador 2D/UI:** store Zustand persistido, wizard + modo experto, barra de precio/peso, visor de despiece 2D, import/export JSON.
- [x] **3. 3D y lookdev base:** escena R3F diferida, materiales PBR, cotas, silueta humana, apertura de cajones, liberación de recursos, cámara de encuadre. (Pendiente: texturas KTX2, HDRI y worker de nesting.)
- [x] **4. Comercio:** BFF de catálogo y carrito + addon Odoo `infiniti_configurator` + integración Docker.
- [x] **5. Verificación en vivo:** `docker compose up` ejecutado contra Odoo 19 real, addon instalado/actualizado, pedido `S00001` creado con impuestos, `/shop/cart` e idempotencia comprobados. Ajustes aplicados para Odoo 19 (manifiesto, `models.Constraint`, API de carrito).
- [ ] **6. Fase 2:** inventario de retazos en UI, GLB/USDZ, comparativa de dos muebles, rate limit/CSP de producción.
- [x] **7. Fabricación bajo demanda (FIX-008 a FIX-016):** variantes/BOM, productos de inventario, despiece histórico en PDF, centros/operaciones por material, empleados, estados, consumos, retazos y entrega en Odoo 19 Community; verificado con Docker, E2E y guía con capturas. Listado en [`08-next-steps.md`](./08-next-steps.md) y decisiones aplicadas en [`09-decisiones-fabricacion-odoo.md`](./09-decisiones-fabricacion-odoo.md).
- [x] **8. FIX-017 (imagen de referencia del mueble):** captura del render 3D/fallback 2D en el configurador, almacenamiento inmutable en documento/MO, PDF con imagen y verificación E2E (ver [`08-next-steps.md`](./08-next-steps.md#fix-017--imagen-de-referencia-del-mueble-a-fabricar) y [`manual-tecnico.md`](./manual-tecnico.md)).
- [x] **9. FIX-018 (imagen de referencia en arquetipos):** `infiniti.archetype.reference_image`, `referenceImageDataUrl` en catálogo y tarjeta del cliente; verificado con alta visual de arquetipo temporal y limpieza.
- [x] **10. FIX-019 (despiece exclusivo del fabricante):** despiece oculto en el configurador del cliente; sigue calculándose para costos y consultándose en Odoo.
- [x] **11. FIX-020 (costos con fee de fabricación):** implementado en core/BFF/Odoo con tarifas de centros + fee fijo, snapshot/PDF de costos y ejemplos A–E; ver [`10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md).
- [x] **12. FIX-021 (sitio web Odoo y enlaces al configurador):** páginas, tienda de 8 productos, pie de página legal y enlaces cruzados productos/arquetipos → configurador; ver [`11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md).
- [x] **13. FIX-022/FIX-023 (guardado visual de arquetipos y divisiones verticales por división horizontal):** botones **Guardar arquetipo** / **Guardar y abrir configurador visual**, modo arquetipo en la SPA que guarda valores recomendados y referencia visual vía `/api/v1/archetype`, campos de divisiones en arquetipo/catálogo y paneles `vertical_divider` en todos los niveles (inferior/cajones, repisas y maletero) dentro de despiece/componentes/costos, con altura hasta la cara inferior de la cubierta; verificado con `S00031` y `S00032`/`WH/MO/00013`.
- [x] **14. FIX-024 (respaldo trasero configurable y arquetipos como productos en Odoo):** `backPanel` en estado/esquema/catálogo, validación y panel `back_panel` en 3D/BOM/PDF; campos de respaldo en `infiniti.archetype` (requerido, material recomendado, espesor 3 mm o igual al mueble); sincronización automática de un producto de tienda por arquetipo (`INF-ARCH-<CODE>`) con CTA al configurador y carrito directo oculto; migración `19.0.1.10.0`, capturas y verificación real.
- [x] **15. FIX-028 (notificaciones WhatsApp con Evolution API):** addon `infiniti_notifications` v1.1.1 con plantillas editables (WhatsApp/correo), cola/cron con reintentos, hooks en pedido confirmado y órdenes de fabricación, historial, resumen diario, solicitud de ubicación por WhatsApp con webhook LID, agenda de entregas y asistente de prueba; validación de Evolution API v2.3.7 en el VPS e integración verificada; ver [`13-notificaciones-whatsapp.md`](./13-notificaciones-whatsapp.md).
- [x] **16. FIX-029 (tema de marca Infiniti Furniti):** `brand_theme.py` aplica la paleta de `DESIGN.md`, tipografías Manrope/Inter, logo `docs/logo/logo.png`, combinaciones `o_cc1..5`, colores semánticos y SCSS de marca al Website activo; migración `19.0.1.22.0`, botón en **Configurador → Ajustes**, parser de fuentes de `/infiniti/api/v1/theme` corregido para comillas simples; plantilla de datos de empresa en [`14-datos-configuracion-empresa-infiniti.md`](./14-datos-configuracion-empresa-infiniti.md).

## Estado actual del repositorio

- `src/core/`: esquemas Zod (arquetipos, tipos/colores de material, divisiones verticales, respaldo y variantes de tablero), catálogo dinámico con fallbacks, geometría, validación por límites/restricciones del arquetipo, asistente (`wizard.ts`), BOM/costes con cantos por tipo y fee de fabricación (`bom.ts`), nesting guillotina con cartera de 112 estrategias + búsqueda local determinista y selección por coste/desperdicio entre variantes/lotes de tablero, snapshot de fabricación (`manufacturing.ts`) con desglose de costos y tests (126 core + 21 BFF = 150).
- `src/scene/FurnitureScene.tsx`: render R3F con paneles PBR, cotas, silueta humana realista (`humanSilhouette.ts`, sprite con pies en el piso y sombra de contacto) y liberación de recursos.
- `src/ui/`: store Zustand con normalización frente al catálogo y modo arquetipo, App, workspace, controles wizard/experto mejorados con imagen de referencia de arquetipo y divisiones verticales por división horizontal, inspector (sin despiece visible al cliente), barra de carrito/guardado de arquetipo y `theme.ts` (variables CSS del tema Odoo).
- `src/integration/api.ts`: cliente HTTP tipado del BFF con validación Zod y errores uniformes (catálogo, tema y carrito).
- `server/`: BFF Hono (`config.ts`, `app.ts`, `index.ts`, `odoo/client.ts`) con 21 tests; `server:build` genera un bundle ESM autocontenido.
- `odoo/addons/infiniti_configurator/` (v1.12.0): addon Odoo 19 con modelos `infiniti.material`, `infiniti.material.type`, `infiniti.material.color`, `infiniti.archetype` (incluye `reference_image`, `fabrication_fee_fixed`, `website_price`, `website_product_id`, configuración de respaldo y límites/recomendados de divisiones verticales), `infiniti.board.size`, `infiniti.edgeband`, `infiniti.hardware`, `infiniti.settings`, `infiniti.offcut`, `infiniti.configuration`; hooks de semilla/catálogo y de contenido web (`website_content.py`) con componentes del theme Odoo, migraciones hasta `19.0.1.12.0`, API interna con token que expone costos/tarifas, divisiones y respaldo, guarda el arquetipo desde la SPA y sincroniza productos de arquetipo en tienda, vistas de administración con guardado explícito y acción al modo arquetipo, plantillas de producto/pie (`views/website_templates.xml`), accesos y menús **Configurador** solo para `base.group_system`.
- `odoo/addons/infiniti_manufacturing/` (v1.2.0): addon Odoo 19 con `infiniti.despiece.document`, `infiniti.parts.list.wizard`/`infiniti.parts.list.line` (listado total de piezas por selección de órdenes), servicio de fabricación (productos, variante/BOM, snapshot, PDF con costos, adjunto), extensiones de `mrp.production`, `mrp.workorder`, `mrp.bom`, `sale.order`, `ir.attachment` y catálogo, centros con tarifas/hora (`migración 19.0.1.1.0`), mapping semilla, grupos de seguridad, vistas/menús y guía.
- `odoo/addons/infiniti_notifications/` (v1.1.0): addon Odoo 19 que envía notificaciones WhatsApp/correo mediante Evolution API (instancia `Infiniti` en el VPS); modelos `infiniti.notification.template` (canal WhatsApp/correo y asunto), `infiniti.notification` (historial y cola) y `infiniti.notification.test.wizard`; extensión de `infiniti.settings` (`notifications_enabled`, `evolution_api_url`, `evolution_instance`, `evolution_api_key`, webhooks, `notification_country_code`, `admin_notification_phone`, resumen diario); hooks en `sale.order._action_confirm`, `mrp.production.create` y `button_mark_done`; cron cada minuto con reintentos (máx. 3) y cron diario de resumen de pedidos; webhook `POST /evolution/webhook/<token>` con reenvío a n8n; campos y vistas de entrega en `sale.order` (solicitud de ubicación, coordenadas, dirección, fecha agendada, calendario **Configurador → Entregas**); menús **Configurador → Notificaciones** (Historial/Plantillas) solo `base.group_system`; variables `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `EVOLUTION_NOTIFICATIONS_ENABLED`, `EVOLUTION_WEBHOOK_BASE_URL`, `EVOLUTION_FORWARD_WEBHOOK_URL`, `EVOLUTION_WEBHOOK_TOKEN`.
- Docker: `Dockerfile.web`, `Dockerfile.server`, `docker/nginx.conf`, `docker-compose.yml`, `.env.example` y `docs/07-despliegue-docker.md`.
- **Integración verificada:** despliegue local activo en `http://localhost:8080/configurador/` con Odoo 19 real; catálogo `odoo-20261224235447355222` (200, USD) con 7 materiales, 5 tipos de material con tarifas/duraciones, 7 colores, 2 arquetipos semilla con fee fijo 1000 ¢ y divisiones verticales por división horizontal (default 1, límites 0–6), 15 variantes de tablero, 3 cantos y 2 herrajes; carrito con pedidos `S00001`…`S00032` e idempotencia comprobada. La BD usa USD e impuesto del 15 % por defecto (configurable en Odoo). **Tema (FIX-004):** `/api/v1/theme` sirve la paleta y fuentes del Website activo (`odoo-theme-1a80d3758f79`), con fallback al tema Odoo 19; cambiar el color primario en Odoo se refleja en `/configurador/` al recargar sin rebuild y mantiene contraste AA. **Tableros (FIX-005):** el addon expone `boardSizes[]` por material; el optimizador elige o combina variantes/lotes por coste y desperdicio. **Catálogo administrable (FIX-006):** arquetipos, tipos de material y colores se parametrizan en Odoo solo para administradores; el catálogo dinámico, la validación y el pedido usan esos datos, con fallbacks integrados para catálogos antiguos. **Asistente (FIX-007):** wizard de 6 pasos con estados por paso, bloqueo de **Siguiente** ante errores, límites dinámicos, filtrado de materiales, valores recomendados, resumen con accesos directos y capturas regeneradas. **Costos (FIX-020):** fee de fabricación en el precio/snapshot/PDF; **sitio web (FIX-021):** páginas, tienda de 8 productos de ejemplo + producto por arquetipo con enlaces cruzados verificados con deep link `?arquetipo=`; **respaldo (FIX-024):** panel trasero con material, color y espesor configurable en 3D/despiece/costos y productos de arquetipo en `/shop`.
