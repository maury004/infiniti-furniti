# 08 — Next Steps (backlog de fixes)

- **Fecha:** 2026-12-21
- **Contexto:** despliegue Docker Compose activo y verificado contra Odoo 19 (`docs/07-despliegue-docker.md`). Estas tareas son la siguiente iteración; cada una tiene un **código de fix** estable para referenciarla en commits, PRs e incidencias.

## Tablero de tareas

| Código | Fix | Área | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| [FIX-001](#fix-001--instructivo-con-capturas-de-pantalla-de-la-parametrización) | Instructivo con capturas de pantalla de cada paso de parametrización | Docs / UI / E2E | Alta | Pendiente |
| [FIX-002](#fix-002--colores-y-tipos-de-tablero-integrados-desde-odoo) | Colores y tipos de tablero integrados con Odoo | Odoo / Catálogo / UI / 3D | Alta | Hecho |
| [FIX-003](#fix-003--optimización-de-cortes-y-tamaños-de-tablero-por-material-en-odoo) | Optimizar cortes y parametrizar tamaños de tablero por material en Odoo | Odoo / Core / UI | Alta | Pendiente |
| [FIX-004](#fix-004--tema-del-configurador-acorde-a-los-colores-de-odoo) | Tema del configurador acorde a los colores de Odoo | UI / Odoo / Nginx | Media | Pendiente |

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

- [ ] Cada paso del asistente tiene captura y explicación de qué se configura.
- [ ] La guía se puede regenerar con un solo comando con el stack Docker levantado.
- [ ] Las capturas corresponden a la UI y datos reales de Odoo 19 (colores, materiales, precios en la moneda configurada).
- [ ] Guía enlazada en `README.md`.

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

- [ ] Se puede editar el tamaño de tablero por material desde el listado de materiales de Odoo y el catálogo lo devuelve.
- [ ] Dos materiales con tamaños distintos generan planos de corte acordes a su tablero.
- [ ] La nueva heurística iguala o mejora (menos tableros o menos desperdicio) el fixture de referencia, con tests verdes.
- [ ] El mismo estado JSON produce siempre el mismo plan de corte.
- [ ] Documentado en `docs/02-domain-rules.md` / `docs/07-despliegue-docker.md`.

**Archivos previstos:** `odoo/addons/infiniti_configurator/models/infiniti_material.py`, `infiniti_settings.py`, `controllers/api.py`, `hooks.py`, `views/views.xml`, `src/core/schema.ts`, `src/core/nesting.ts`, `src/core/bom.ts`, `src/core/__tests__/nesting.test.ts`, `src/ui/CutPlan2D.tsx`.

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

- [ ] Cambiar los colores del tema en Odoo se refleja en `/configurador/` al recargar, sin recompilar.
- [ ] Contraste WCAG AA en texto, botones y mensajes de error/warning.
- [ ] Aspecto coherente con Odoo Website en escritorio y móvil.
- [ ] Sin errores de consola ni regresiones en 3D/despiece.

**Archivos previstos:** `odoo/addons/infiniti_configurator/controllers/api.py`, `server/app.ts`, `server/odoo/client.ts`, `src/integration/api.ts`, `src/core/schema.ts`, `src/ui/styles.css`, `src/ui/App.tsx`, `src/ui/CutPlan2D.tsx`, `src/scene/FurnitureScene.tsx`, `docs/04-lookdev-spec.md`.

---

## Orden recomendado

1. **FIX-002** y **FIX-003** primero: consolidan el catálogo de Odoo (materiales, colores, tableros) y el motor de corte.
2. **FIX-004** después: cuando catálogo y tamaños estén estables, aplicar el tema de Odoo.
3. **FIX-001** al final (o en paralelo tras FIX-002/004): las capturas deben reflejar la UI definitiva.
