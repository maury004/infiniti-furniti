import { DEFAULT_THEME, ThemeSchema, type Theme } from "./schema";

export class ThemeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ThemeError";
  }
}

export function parseTheme(input: unknown): Theme {
  return ThemeSchema.parse(input);
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX3 = /^#([0-9a-fA-F]{3})$/;
const HEX6 = /^#([0-9a-fA-F]{6})$/;

export function normalizeHex(color: string): string | null {
  const value = color.trim();
  const short = HEX3.exec(value);
  if (short?.[1]) {
    const [r, g, b] = short[1];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const long = HEX6.exec(value);
  if (long?.[1]) return `#${long[1]}`.toUpperCase();
  return null;
}

export function hexToRgb(color: string): Rgb {
  const hex = normalizeHex(color) ?? "#000000";
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const channelToHex = (value: number): string =>
  Math.round(clamp(value, 0, 255)).toString(16).padStart(2, "0").toUpperCase();

export function rgbToHex(rgb: Rgb): string {
  return `#${channelToHex(rgb.r)}${channelToHex(rgb.g)}${channelToHex(rgb.b)}`;
}

export function rgbChannels(rgb: Rgb): string {
  return `${Math.round(clamp(rgb.r, 0, 255))}, ${Math.round(clamp(rgb.g, 0, 255))}, ${Math.round(clamp(rgb.b, 0, 255))}`;
}

/** Mezcla lineal en sRGB: weightB = 0 devuelve `a`; weightB = 1 devuelve `b`. */
export function mixHex(a: string, b: string, weightB: number): string {
  const t = clamp(weightB, 0, 1);
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

export function withAlpha(color: string, alpha: number): string {
  const channels = rgbChannels(hexToRgb(color));
  return `rgba(${channels}, ${Math.round(clamp(alpha, 0, 1) * 1000) / 1000})`;
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa WCAG 2.x (0 = negro, 1 = blanco). */
export function relativeLuminance(color: string): number {
  const { r, g, b } = hexToRgb(color);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** Ratio de contraste WCAG (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickContrastText(
  background: string,
  light = "#FFFFFF",
  dark = "#111111"
): string {
  const normalizedLight = normalizeHex(light) ?? "#FFFFFF";
  const normalizedDark = normalizeHex(dark) ?? "#111111";
  return contrastRatio(background, normalizedLight) >= contrastRatio(background, normalizedDark)
    ? normalizedLight
    : normalizedDark;
}

/**
 * Oscurece o aclara `color` hacia el extremo con más contraste con `background`
 * hasta alcanzar `minRatio` (si es posible). Determinista y sin estado.
 */
export function ensureContrast(color: string, background: string, minRatio = 4.5): string {
  const base = normalizeHex(color) ?? "#000000";
  if (contrastRatio(base, background) >= minRatio) return base;
  const black = "#000000";
  const white = "#FFFFFF";
  const target =
    contrastRatio(background, black) >= contrastRatio(background, white) ? black : white;
  if (contrastRatio(target, background) < minRatio) return target;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(mixHex(base, target, mid), background) >= minRatio) hi = mid;
    else lo = mid;
  }
  let ratio = hi;
  let candidate = mixHex(base, target, ratio);
  for (let step = 0; step < 32 && contrastRatio(candidate, background) < minRatio; step++) {
    ratio = Math.min(1, ratio + 0.01);
    candidate = mixHex(base, target, ratio);
  }
  return candidate;
}

export interface ThemeTokens {
  bg: string;
  bgDeep: string;
  surface: string;
  surface2: string;
  menu: string;
  menuInk: string;
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  lineStrong: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentInk: string;
  accentHover: string;
  secondary: string;
  terracotta: string;
  danger: string;
  dangerSoft: string;
  dangerInk: string;
  warn: string;
  warnSoft: string;
  warnInk: string;
  success: string;
  info: string;
  sheetBoard: string;
  sheetPiece: string;
  pieceInk: string;
  stage1: string;
  stage2: string;
  stage3: string;
  sceneLine: string;
  sceneFloor: string;
  sceneHuman: string;
  sceneLabelBg: string;
  sceneLabelInk: string;
  sceneLabelMutedBg: string;
  sceneLabelMutedInk: string;
  sceneLabelMutedBorder: string;
  fontSans: string;
  fontHeadings: string;
  fontMono: string;
}

function hexOr(color: string, fallback: string): string {
  return normalizeHex(color) ?? fallback;
}

function ensureOn(color: string, backgrounds: string[], minRatio: number): string {
  let current = normalizeHex(color) ?? "#000000";
  for (const background of backgrounds) {
    current = ensureContrast(current, background, minRatio);
  }
  return current;
}

/**
 * Deriva todos los tokens visuales del configurador a partir del tema de Odoo.
 * Garantiza contraste WCAG AA en textos, botones, alertas y etiquetas del despiece.
 */
export function buildThemeTokens(theme: Theme): ThemeTokens {
  const fallback = DEFAULT_THEME.colors;
  const primary = hexOr(theme.colors.primary, fallback.primary);
  const secondary = hexOr(theme.colors.secondary, fallback.secondary);
  const light = hexOr(theme.colors.light, fallback.light);
  const surface = hexOr(theme.colors.bodyBg, fallback.bodyBg);
  const bodyColor = hexOr(theme.colors.bodyColor, fallback.bodyColor);
  const dangerBase = hexOr(theme.colors.danger, fallback.danger);
  const warningBase = hexOr(theme.colors.warning, fallback.warning);
  const successBase = hexOr(theme.colors.success, fallback.success);
  const infoBase = hexOr(theme.colors.info, fallback.info);

  const bg = light;
  const bgDeep = mixHex(light, bodyColor, 0.08);
  const surface2 = mixHex(surface, light, 0.55);
  const menu = hexOr(theme.colors.menu, fallback.menu);
  const menuInk = ensureOn(bodyColor, [menu], 4.5);
  const surfaces = [surface, bg, surface2, bgDeep, menu];

  const ink = ensureOn(bodyColor, surfaces, 7);
  const inkSoft = ensureOn(mixHex(bodyColor, bg, 0.28), surfaces, 4.5);
  const muted = ensureOn(mixHex(bodyColor, bg, 0.45), surfaces, 4.5);

  const line = mixHex(light, bodyColor, 0.14);
  const lineStrong = ensureOn(mixHex(light, bodyColor, 0.45), [surface, surface2, bg], 3);

  const accent = primary;
  const accentSoft = mixHex(primary, surface, 0.88);
  const accentStrong = ensureContrast(
    ensureContrast(ensureContrast(primary, surface, 4.5), bg, 4.5),
    accentSoft,
    4.5
  );
  const accentInk = pickContrastText(accent);
  const accentHoverBase =
    relativeLuminance(accent) > 0.35
      ? mixHex(accent, "#FFFFFF", 0.14)
      : mixHex(accent, "#000000", 0.16);
  const accentHover = ensureContrast(accentHoverBase, accentInk, 4.5);

  const terracotta = ensureOn(secondary, [surface, bg, surface2, bgDeep], 4.5);

  const danger = ensureOn(dangerBase, [surface, bg, surface2], 4.5);
  const dangerSoft = mixHex(danger, surface, 0.88);
  const dangerInk = ensureContrast(danger, dangerSoft, 4.5);

  const warn = ensureOn(warningBase, [surface, bg, surface2], 4.5);
  const warnSoft = mixHex(warn, surface, 0.85);
  const warnInk = ensureContrast(warn, warnSoft, 4.5);

  const success = ensureOn(successBase, [surface, bg], 4.5);
  const info = ensureOn(infoBase, [surface, bg], 4.5);

  const sheetBoard = mixHex(light, bodyColor, 0.08);
  const sheetPiece = accentStrong;
  const pieceInk = pickContrastText(sheetPiece);

  const stage1 = mixHex(surface, light, 0.35);
  const stage2 = mixHex(light, bodyColor, 0.06);
  const stage3 = mixHex(light, bodyColor, 0.13);
  const sceneFloor = mixHex(light, bodyColor, 0.16);
  const sceneHuman = mixHex(inkSoft, surface, 0.32);
  const sceneLine = inkSoft;

  return {
    bg,
    bgDeep,
    surface,
    surface2,
    menu,
    menuInk,
    ink,
    inkSoft,
    muted,
    line,
    lineStrong,
    accent,
    accentStrong,
    accentSoft,
    accentInk,
    accentHover,
    secondary,
    terracotta,
    danger,
    dangerSoft,
    dangerInk,
    warn,
    warnSoft,
    warnInk,
    success,
    info,
    sheetBoard,
    sheetPiece,
    pieceInk,
    stage1,
    stage2,
    stage3,
    sceneLine,
    sceneFloor,
    sceneHuman,
    sceneLabelBg: withAlpha(ink, 0.86),
    sceneLabelInk: pickContrastText(ink),
    sceneLabelMutedBg: withAlpha(surface, 0.92),
    sceneLabelMutedInk: ink,
    sceneLabelMutedBorder: lineStrong,
    fontSans: theme.fonts.sans.trim(),
    fontHeadings: theme.fonts.headings.trim(),
    fontMono: theme.fonts.monospace.trim(),
  };
}
