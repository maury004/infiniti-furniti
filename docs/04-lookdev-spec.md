# 04 — Especificación de Lookdev y 3D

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
