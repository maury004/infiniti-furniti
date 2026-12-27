import { buildThemeTokens, hexToRgb, rgbChannels, type Theme } from "../core";

export type ThemeCssVariables = Record<string, string>;

/**
 * Traduce el tema validado de Odoo a las variables CSS que consume `styles.css`
 * y `FurnitureScene` (lectura de variables para etiquetas 3D y cotas).
 */
export function buildThemeCssVariables(theme: Theme): ThemeCssVariables {
  const tokens = buildThemeTokens(theme);
  return {
    "--bg": tokens.bg,
    "--bg-deep": tokens.bgDeep,
    "--bg-rgb": rgbChannels(hexToRgb(tokens.bg)),
    "--surface": tokens.surface,
    "--surface-rgb": rgbChannels(hexToRgb(tokens.surface)),
    "--surface-2": tokens.surface2,
    "--menu-bg": tokens.menu,
    "--menu-ink": tokens.menuInk,
    "--ink": tokens.ink,
    "--ink-rgb": rgbChannels(hexToRgb(tokens.ink)),
    "--ink-soft": tokens.inkSoft,
    "--muted": tokens.muted,
    "--line": tokens.line,
    "--line-strong": tokens.lineStrong,
    "--accent": tokens.accent,
    "--accent-rgb": rgbChannels(hexToRgb(tokens.accent)),
    "--accent-strong": tokens.accentStrong,
    "--accent-soft": tokens.accentSoft,
    "--accent-ink": tokens.accentInk,
    "--accent-hover": tokens.accentHover,
    "--secondary": tokens.secondary,
    "--terracotta": tokens.terracotta,
    "--danger": tokens.danger,
    "--danger-rgb": rgbChannels(hexToRgb(tokens.danger)),
    "--danger-soft": tokens.dangerSoft,
    "--danger-ink": tokens.dangerInk,
    "--warn": tokens.warn,
    "--warn-rgb": rgbChannels(hexToRgb(tokens.warn)),
    "--warn-soft": tokens.warnSoft,
    "--warn-ink": tokens.warnInk,
    "--success": tokens.success,
    "--info": tokens.info,
    "--sheet-board": tokens.sheetBoard,
    "--sheet-piece": tokens.sheetPiece,
    "--piece-ink": tokens.pieceInk,
    "--stage-1": tokens.stage1,
    "--stage-2": tokens.stage2,
    "--stage-3": tokens.stage3,
    "--scene-line": tokens.sceneLine,
    "--scene-floor": tokens.sceneFloor,
    "--scene-human": tokens.sceneHuman,
    "--scene-label-bg": tokens.sceneLabelBg,
    "--scene-label-ink": tokens.sceneLabelInk,
    "--scene-label-muted-bg": tokens.sceneLabelMutedBg,
    "--scene-label-muted-ink": tokens.sceneLabelMutedInk,
    "--scene-label-muted-border": tokens.sceneLabelMutedBorder,
    "--font-sans": tokens.fontSans,
    "--font-display": tokens.fontHeadings,
    "--font-mono": tokens.fontMono,
  };
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const variables = buildThemeCssVariables(theme);
  for (const [name, value] of Object.entries(variables)) {
    root.style.setProperty(name, value);
  }
  root.dataset.themeVersion = theme.version;
  root.style.colorScheme = "light";
}
