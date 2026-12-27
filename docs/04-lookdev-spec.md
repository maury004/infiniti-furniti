# 04 — Especificación de Lookdev y 3D


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

## Escena 3D

- **Iluminación:** HDRI/IBL de estudio neutro + luz direccional principal con sombras suaves + contact shadows en el piso.
- **Materiales PBR:** mapas `albedo`, `roughness`, `normal` (KTX2/Basis o PNG comprimidos); orientar UV según dirección de veta.
- **Acabado:** micro-biseles en cantos, separación real entre tableros, tiradores/herrajes diferenciados.
- **Escala y cotas:** silueta humana realista configurable (`175 cm` por defecto) con proporciones anatómicas, pies apoyados en el plano del suelo (`FLOOR_Y = -0,004`) y sombra de contacto sutil; etiquetas 3D legibles con fondo de alto contraste.

## Tema visual alineado con Odoo (FIX-004)

El configurador no define una paleta propia: deriva todos sus colores y fuentes del **Website activo de Odoo** (`GET /api/v1/theme` en el BFF ← `GET /infiniti/api/v1/theme` en el addon `infiniti_configurator`).

### Origen en Odoo

- El addon lee el bundle compilado `web.assets_frontend` del Website activo (`website_id`, `unique=1`, `lang`) y extrae `--o-color-1..5`, `--body-color`, `--body-bg`, `--menu`, `--footer`, `--danger`, `--warning`, `--success`, `--info`, `--font-sans-serif`, `--headings-font` y `--font-monospace`.
- Si falta un valor, se usa el tema por defecto de Odoo 19 (`DEFAULT_THEME` en `src/core/schema.ts`): primario `#714B67`, secundario `#F0CDA8`, light `#F6F5F4`, surface `#FFFFFF`, dark `#1B1319`, texto `#212529`, fuentes `Inter` / `Inter Tight` / mono.
- La respuesta incluye `version: "odoo-theme-<sha1 12>"` calculada sobre colores y fuentes, para que la UI sepa cuándo reconstruir sprites de etiquetas.
- El BFF valida con Zod, cachea con `CATALOG_CACHE_TTL_MS` y sirve `GET /api/v1/theme` (`Cache-Control: no-store`) con fallback seguro a `DEFAULT_THEME` si Odoo falla o el payload es inválido.

### Tokens derivados y contraste (`src/core/theme.ts`)

`buildThemeTokens(theme)` es determinista y garantiza **WCAG AA**:

- `ink` ≥ 7:1 sobre `surface`, `bg`, `surface-2` y `bg-deep`; `inkSoft` y `muted` ≥ 4.5:1 sobre todas las superficies.
- `accent` = primario de Odoo; `accentInk` se elige por contraste (≥ 4.5:1) y `accentHover` mantiene ≥ 4.5:1 con `accentInk`; `accentStrong` ≥ 4.5:1 sobre fondos y `accentSoft`.
- `terracotta` se deriva del secundario de Odoo y mantiene ≥ 4.5:1 sobre las superficies donde se usa.
- `danger`, `warn`, `success` e `info` ≥ 4.5:1 sobre superficies; `dangerInk`/`warnInk` ≥ 4.5:1 sobre sus fondos suaves para alertas.
- `lineStrong` ≥ 3:1 sobre superficies (bordes de controles y foco); `sheetPiece`/`pieceInk` ≥ 4.5:1 para el visor de despiece y `sheetPiece` sobre el tablero ≥ 3:1.
- Tokens de escena: `sceneLine`, `sceneFloor`, `sceneHuman`, `sceneLabel*` con contraste suficiente para cotas y etiquetas 3D.

### Aplicación en UI y 3D

- `src/ui/theme.ts` expone `buildThemeCssVariables(theme)` y `applyTheme(theme)`: escribe las variables CSS en `document.documentElement` y `data-theme-version` **antes** de marcar el store como `ready`. `styles.css` contiene en `:root` el fallback exacto de Odoo 19 y ningún color fijo fuera de `:root`.
- Tipografía: `--font-display` = `--headings-font` de Odoo, `--font-sans` = `--font-sans-serif`, `--font-mono` = `--font-monospace`. Radios: paneles `12px`, controles/botones/inputs `6.4px`; barra superior, barra inferior de carrito y paneles usan superficies, bordes y sombras derivados del tema.
- Estados: hover de botón primario con `--accent-hover`, `focus-visible` con `2px solid var(--accent-strong)`, disabled con `surface-2` + `ink-soft` y opacidad completa; alertas de error/warning con `--danger-soft`/`--warn-soft` y sus tintas.
- `CutPlan2D` pinta tablero, retazos, piezas y etiquetas con clases SVG (`sheet__board`, `sheet__remnant`, `sheet__piece`, `sheet__piece-label`) que consumen variables CSS; sin colores hexadecimales en el componente.
- `FurnitureScene` lee `--scene-line`, `--scene-floor`, `--scene-human`, `--scene-label-*` y `--font-sans` para cotas, suelo, figura humana y sprites de etiquetas; al cambiar `themeVersion` se regeneran los sprites.
- **Regla de mantenimiento:** si se cambia la fórmula de `buildThemeTokens`, hay que sincronizar los valores de fallback de `:root` en `src/ui/styles.css` (hay una comprobación de que ambos coinciden).
