import { describe, expect, it } from "vitest";
import { createDefaultState, parseCatalog } from "../catalog";
import { validateConfig } from "../validation";
import { testCatalog } from "./fixtures";

describe("catálogo y estado por defecto", () => {
  it("parsea un catálogo válido y aplica defaults", () => {
    const parsed = parseCatalog({ ...testCatalog, offcuts: undefined, product: { id: 1 } });
    expect(parsed.offcuts).toEqual([]);
    expect(parsed.product.taxIds).toEqual([]);
  });

  it("rechaza catálogos sin materiales", () => {
    expect(() => parseCatalog({ ...testCatalog, materials: [] })).toThrow();
  });

  it("propaga la etiqueta de tipo y la marca de textura desde Odoo", () => {
    const withTexture = {
      ...testCatalog.materials[1]!,
      id: "tex-antracite-18",
      code: "tex-antracite-18",
      type: "textured_melamine" as const,
      typeLabel: "Melamina texturizada",
      textureUrl: "https://example.com/antracita.jpg",
      hasTexture: true,
    };
    const parsed = parseCatalog({
      ...testCatalog,
      materials: [testCatalog.materials[0]!, withTexture],
    });
    expect(parsed.materials[0]!.typeLabel).toBe("Melamina");
    expect(parsed.materials[0]!.hasTexture).toBe(false);
    expect(parsed.materials[1]!.typeLabel).toBe("Melamina texturizada");
    expect(parsed.materials[1]!.hasTexture).toBe(true);
    expect(parsed.materials[1]!.textureUrl).toBe("https://example.com/antracita.jpg");
  });

  it("acepta catálogos antiguos sin typeLabel ni hasTexture", () => {
    const parsed = parseCatalog({
      ...testCatalog,
      materials: [{ ...testCatalog.materials[0]!, typeLabel: undefined, hasTexture: undefined }],
    });
    expect(parsed.materials[0]!.typeLabel).toBeUndefined();
    expect(parsed.materials[0]!.hasTexture).toBeUndefined();
  });

  it("rechaza materiales con color hexadecimal inválido", () => {
    for (const badColor of ["#FFF", "rojo", "#12345G", "123456", "#1234567"]) {
      expect(() =>
        parseCatalog({
          ...testCatalog,
          materials: [{ ...testCatalog.materials[0]!, colorHex: badColor }],
        })
      ).toThrow();
    }
  });

  it("crea un estado inicial válido con materiales del catálogo", () => {
    const state = createDefaultState(testCatalog);
    expect(state.materials.primaryId).toBe("mel-white-18");
    expect(state.materials.secondaryId).toBe("mel-oak-18");
    expect(state.materials.hardwareId).toBe("kit-drawer");
    expect(validateConfig(state, testCatalog).valid).toBe(true);
  });
});
