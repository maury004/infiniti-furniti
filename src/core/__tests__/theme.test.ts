import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME,
  ThemeSchema,
  buildThemeTokens,
  contrastRatio,
  ensureContrast,
  hexToRgb,
  mixHex,
  normalizeHex,
  parseTheme,
  pickContrastText,
  relativeLuminance,
  rgbToHex,
  withAlpha,
  type Theme,
  type ThemeTokens,
} from "../index";
import { testTheme } from "./fixtures";

function assertAccessibleTokens(tokens: ThemeTokens, label: string) {
  const cases: Array<[string, string, string, number]> = [
    ["ink sobre surface", tokens.ink, tokens.surface, 7],
    ["ink sobre bg", tokens.ink, tokens.bg, 7],
    ["ink sobre surface-2", tokens.ink, tokens.surface2, 7],
    ["ink sobre bg-deep", tokens.ink, tokens.bgDeep, 7],
    ["inkSoft sobre surface", tokens.inkSoft, tokens.surface, 4.5],
    ["inkSoft sobre bg", tokens.inkSoft, tokens.bg, 4.5],
    ["inkSoft sobre surface-2", tokens.inkSoft, tokens.surface2, 4.5],
    ["inkSoft sobre bg-deep", tokens.inkSoft, tokens.bgDeep, 4.5],
    ["muted sobre surface", tokens.muted, tokens.surface, 4.5],
    ["muted sobre bg", tokens.muted, tokens.bg, 4.5],
    ["muted sobre surface-2", tokens.muted, tokens.surface2, 4.5],
    ["muted sobre bg-deep", tokens.muted, tokens.bgDeep, 4.5],
    ["accentStrong sobre surface", tokens.accentStrong, tokens.surface, 4.5],
    ["accentStrong sobre bg", tokens.accentStrong, tokens.bg, 4.5],
    ["accentStrong sobre accentSoft", tokens.accentStrong, tokens.accentSoft, 4.5],
    ["accentInk sobre accent", tokens.accentInk, tokens.accent, 4.5],
    ["accentInk sobre accentHover", tokens.accentInk, tokens.accentHover, 4.5],
    ["terracotta sobre surface", tokens.terracotta, tokens.surface, 4.5],
    ["terracotta sobre bg", tokens.terracotta, tokens.bg, 4.5],
    ["terracotta sobre surface-2", tokens.terracotta, tokens.surface2, 4.5],
    ["terracotta sobre bg-deep", tokens.terracotta, tokens.bgDeep, 4.5],
    ["danger sobre surface", tokens.danger, tokens.surface, 4.5],
    ["dangerInk sobre dangerSoft", tokens.dangerInk, tokens.dangerSoft, 4.5],
    ["warn sobre surface", tokens.warn, tokens.surface, 4.5],
    ["warnInk sobre warnSoft", tokens.warnInk, tokens.warnSoft, 4.5],
    ["success sobre surface", tokens.success, tokens.surface, 4.5],
    ["info sobre surface", tokens.info, tokens.surface, 4.5],
    ["pieceInk sobre sheetPiece", tokens.pieceInk, tokens.sheetPiece, 4.5],
    ["sheetPiece sobre sheetBoard", tokens.sheetPiece, tokens.sheetBoard, 3],
    ["lineStrong sobre surface (no texto)", tokens.lineStrong, tokens.surface, 3],
    ["lineStrong sobre surface-2 (no texto)", tokens.lineStrong, tokens.surface2, 3],
    ["lineStrong sobre bg (no texto)", tokens.lineStrong, tokens.bg, 3],
    ["sceneLine sobre stage2 (no texto)", tokens.sceneLine, tokens.stage2, 3],
    ["sceneLabelInk sobre ink", tokens.sceneLabelInk, tokens.ink, 4.5],
    ["sceneLabelMutedInk sobre surface", tokens.sceneLabelMutedInk, tokens.surface, 4.5],
    ["sceneLabelMutedInk sobre stage2", tokens.sceneLabelMutedInk, tokens.stage2, 4.5],
    ["sceneLabelMutedBorder sobre surface", tokens.sceneLabelMutedBorder, tokens.surface, 3],
  ];
  for (const [name, fg, bg, min] of cases) {
    const ratio = contrastRatio(fg, bg);
    expect(ratio, `${label}: ${name} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  }
}

describe("tema y contraste", () => {
  it("normaliza, mezcla y serializa colores hexadecimales", () => {
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex(" #714b67 ")).toBe("#714B67");
    expect(normalizeHex("rojo")).toBeNull();
    expect(normalizeHex("#12345")).toBeNull();

    const rgb = hexToRgb("#714B67");
    expect(rgb).toEqual({ r: 113, g: 75, b: 103 });
    expect(rgbToHex(rgb)).toBe("#714B67");
    expect(rgbToHex({ r: -10, g: 300, b: 127.6 })).toBe("#00FF80");

    expect(mixHex("#000000", "#FFFFFF", 0)).toBe("#000000");
    expect(mixHex("#000000", "#FFFFFF", 1)).toBe("#FFFFFF");
    expect(mixHex("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(mixHex("#000000", "#FFFFFF", 2)).toBe("#FFFFFF");
    expect(withAlpha("#714B67", 0.5)).toBe("rgba(113, 75, 103, 0.5)");
  });

  it("calcula luminancia y ratio de contraste WCAG", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(contrastRatio("#714B67", "#FFFFFF")).toBeGreaterThan(4.5);
    expect(contrastRatio("#F0CDA8", "#FFFFFF")).toBeLessThan(1.5);
  });

  it("elige texto legible y corrige contraste con ensureContrast", () => {
    expect(pickContrastText("#714B67")).toBe("#FFFFFF");
    expect(pickContrastText("#F0CDA8")).toBe("#111111");
    expect(pickContrastText("#0B0B0B", "#EEEEEE", "#222222")).toBe("#EEEEEE");

    const fixed = ensureContrast("#F0CDA8", "#FFFFFF", 4.5);
    expect(contrastRatio(fixed, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(fixed).not.toBe("#F0CDA8");

    const untouched = ensureContrast("#714B67", "#FFFFFF", 4.5);
    expect(untouched).toBe("#714B67");
  });

  it("valida el tema con Zod y rechaza valores inseguros", () => {
    expect(parseTheme(DEFAULT_THEME)).toEqual(DEFAULT_THEME);
    expect(parseTheme(testTheme)).toEqual(testTheme);
    expect(ThemeSchema.safeParse({ ...testTheme, version: "" }).success).toBe(false);
    expect(
      ThemeSchema.safeParse({
        ...testTheme,
        colors: { ...testTheme.colors, primary: "rojo" },
      }).success
    ).toBe(false);
    expect(
      ThemeSchema.safeParse({
        ...testTheme,
        fonts: { ...testTheme.fonts, sans: "Inter; } body { display:none" },
      }).success
    ).toBe(false);
    expect(
      ThemeSchema.safeParse({
        ...testTheme,
        fonts: { ...testTheme.fonts, headings: "A".repeat(301) },
      }).success
    ).toBe(false);
  });

  it("genera tokens accesibles para el tema por defecto de Odoo", () => {
    const tokens = buildThemeTokens(DEFAULT_THEME);
    expect(tokens.accent).toBe("#714B67");
    expect(tokens.accentInk).toBe("#FFFFFF");
    expect(tokens.bg).toBe("#F6F5F4");
    expect(tokens.surface).toBe("#FFFFFF");
    expect(tokens.fontSans).toBe(DEFAULT_THEME.fonts.sans);
    expect(tokens.fontHeadings).toBe(DEFAULT_THEME.fonts.headings);
    expect(tokens.fontMono).toBe(DEFAULT_THEME.fonts.monospace);
    assertAccessibleTokens(tokens, "Odoo por defecto");
  });

  it("genera tokens accesibles con un tema personalizado", () => {
    const tokens = buildThemeTokens(testTheme);
    expect(tokens.accent).toBe(testTheme.colors.primary);
    expect(tokens.bg).toBe(testTheme.colors.light);
    expect(tokens.fontHeadings).toBe(testTheme.fonts.headings);
    assertAccessibleTokens(tokens, "Tema de prueba");
  });

  it("mantiene contraste AA con primario oscuro y primario claro", () => {
    const dark: Theme = {
      ...DEFAULT_THEME,
      version: "dark-primary",
      colors: { ...DEFAULT_THEME.colors, primary: "#0B1F3A", secondary: "#1D4ED8" },
    };
    const light: Theme = {
      ...DEFAULT_THEME,
      version: "light-primary",
      colors: { ...DEFAULT_THEME.colors, primary: "#FFD84D", secondary: "#FFE066" },
    };
    const darkTokens = buildThemeTokens(dark);
    const lightTokens = buildThemeTokens(light);

    expect(darkTokens.accentInk).toBe("#FFFFFF");
    expect(lightTokens.accentInk).toBe("#111111");
    assertAccessibleTokens(darkTokens, "Primario oscuro");
    assertAccessibleTokens(lightTokens, "Primario claro");
  });

  it("es determinista: mismo tema produce los mismos tokens", () => {
    const first = JSON.stringify(buildThemeTokens(testTheme));
    const second = JSON.stringify(buildThemeTokens(structuredClone(testTheme)));
    expect(second).toBe(first);
  });
});
