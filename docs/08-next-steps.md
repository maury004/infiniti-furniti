# 08 — Next Steps (backlog de fixes)

- **Fecha:** 2026-12-24
- **Contexto:** despliegue Docker Compose activo y verificado contra Odoo 19 (`docs/07-despliegue-docker.md`). Estas tareas son la siguiente iteración; cada una tiene un **código de fix** estable para referenciarla en commits, PRs e incidencias.

## Tablero de tareas

| Código | Fix | Área | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| [FIX-001](#fix-001--instructivo-con-capturas-de-pantalla-de-la-parametrización) | Instructivo con capturas de pantalla de cada paso de parametrización | Docs / UI / E2E | Alta | Hecho |
| [FIX-002](#fix-002--colores-y-tipos-de-tablero-integrados-desde-odoo) | Colores y tipos de tablero integrados con Odoo | Odoo / Catálogo / UI / 3D | Alta | Hecho |
| [FIX-003](#fix-003--optimización-de-cortes-y-tamaños-de-tablero-por-material-en-odoo) | Optimizar cortes y parametrizar tamaños de tablero por material en Odoo | Odoo / Core / UI | Alta | Hecho |
| [FIX-004](#fix-004--tema-del-configurador-acorde-a-los-colores-de-odoo) | Tema del configurador acorde a los colores de Odoo | UI / Odoo / Nginx | Media | Hecho |
| [FIX-005](#fix-005--varios-tamaños-de-tablero-por-material) | Varios tamaños de tablero por material | Odoo / Core / UI | Alta | Hecho |

Convención de commits: `fix(FIX-003): ...`, `docs(FIX-001): ...`. Al completar una tarea, actualizar su estado aquí a `Hecho` y enlazar el commit/PR.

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
- **Capturas (18 PNG en `docs/guias/img/`):** `01-arquetipo`, `02-dimensiones`, `03-maletero`, `04-interior`, `05-materiales`, `05b-materiales-herraje`, `06-resumen`, `07-experto`, `08-unidades-mm`, `09-despiece`, `10-componentes-cantos`, `10b-componentes-cantos-bordes`, `11-carrito`, `12-shop-cart`, `13-movil`, `14-movil-parametros`, `15-banco-resumen`, `16-banco-despiece`. Escritorio 1440×900 y móvil 390×844, sin credenciales, tokens ni datos personales.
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

## Orden recomendado

1. **FIX-001**, **FIX-002**, **FIX-003**, **FIX-004** y **FIX-005** están completados: instructivo con capturas reales, catálogo de Odoo (materiales, colores, tableros con varias variantes/lotes y cantos), motor de corte por coste/desperdicio y tema visual alineado con el Website de Odoo.
2. **No hay tareas pendientes del backlog FIX-001–FIX-005.** La tabla «Componentes y cantos» ya cubre la demanda que muestra Cutting Optimization Pro (medidas, cantidad, material, fibra, etiqueta, tipo de canto y bordes); no se requiere integración adicional.
