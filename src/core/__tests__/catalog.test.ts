import { describe, expect, it } from "vitest";
import { createDefaultState, listBoardSizes, parseCatalog } from "../catalog";
import { validateConfig } from "../validation";
import { testCatalog } from "./fixtures";

describe("catálogo y estado por defecto", () => {
  it("parsea un catálogo válido y aplica defaults", () => {
    const parsed = parseCatalog({
      ...testCatalog,
      offcuts: undefined,
      edgeBands: undefined,
      product: { id: 1 },
    });
    expect(parsed.offcuts).toEqual([]);
    expect(parsed.edgeBands).toEqual([]);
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

  it("propaga tablero por material, cantos y canto por defecto", () => {
    const parsed = parseCatalog({
      ...testCatalog,
      materials: [
        { ...testCatalog.materials[0]!, defaultEdgeBandId: "pvc-white-22" },
        testCatalog.materials[1]!,
      ],
    });
    expect(parsed.materials[0]!.boardWidthMm).toBe(2400);
    expect(parsed.materials[0]!.boardHeightMm).toBe(3050);
    expect(parsed.materials[1]!.boardWidthMm).toBe(1220);
    expect(parsed.materials[1]!.boardHeightMm).toBe(2440);
    expect(parsed.materials[0]!.defaultEdgeBandId).toBe("pvc-white-22");
    expect(parsed.edgeBands).toHaveLength(2);
    expect(parsed.edgeBands[1]!.pricePerMeterCents).toBe(500);
  });

  it("propaga las variantes de tablero por material y aplica lista vacía por defecto", () => {
    const parsed = parseCatalog(testCatalog);
    expect(parsed.materials[0]!.boardSizes).toHaveLength(2);
    expect(parsed.materials[0]!.boardSizes[0]).toEqual({
      id: "mel-white-2400x3050",
      code: "mel-white-2400x3050",
      label: "Estándar",
      widthMm: 2400,
      heightMm: 3050,
      lot: "Habitual",
    });
    expect(parsed.materials[1]!.boardSizes.map((size) => [size.widthMm, size.heightMm])).toEqual([
      [1220, 2440],
      [2400, 3050],
    ]);

    const legacy = parseCatalog({
      ...testCatalog,
      materials: [{ ...testCatalog.materials[0]!, boardSizes: undefined }],
    });
    expect(legacy.materials[0]!.boardSizes).toEqual([]);
  });

  it("rechaza variantes de tablero inválidas", () => {
    const base = testCatalog.materials[0]!.boardSizes[0]!;
    const invalidVariants = [
      { ...base, widthMm: 99 },
      { ...base, heightMm: 99 },
      { ...base, widthMm: -1200 },
      { ...base, heightMm: 2440.5 },
      { ...base, id: "" },
      { ...base, code: "" },
      { ...base, label: "" },
      { ...base, lot: "" },
      { ...base, costPerBoardCents: -1 },
      { ...base, costPerBoardCents: 12.5 },
    ];
    for (const variant of invalidVariants) {
      expect(() =>
        parseCatalog({
          ...testCatalog,
          materials: [{ ...testCatalog.materials[0]!, boardSizes: [variant] }],
        })
      ).toThrow();
    }
  });

  it("lista tamaños de tablero con variantes o con el respaldo del material", () => {
    const white = testCatalog.materials[0]!;
    const sizes = listBoardSizes(white, testCatalog.pricing);
    expect(sizes).toHaveLength(2);
    expect(sizes[0]).toMatchObject({
      id: "mel-white-2400x3050",
      label: "Estándar",
      widthMm: 2400,
      heightMm: 3050,
      lot: "Habitual",
    });

    const withoutVariants = { ...white, boardSizes: [], boardWidthMm: 2070, boardHeightMm: 2800 };
    expect(listBoardSizes(withoutVariants, testCatalog.pricing)).toEqual([
      {
        id: "2070x2800",
        widthMm: 2070,
        heightMm: 2800,
        label: "Tablero 2070 × 2800 mm",
      },
    ]);

    const withoutMaterialBoard = { ...withoutVariants, boardWidthMm: undefined, boardHeightMm: undefined };
    expect(listBoardSizes(withoutMaterialBoard, testCatalog.pricing)[0]).toMatchObject({
      id: "2400x3050",
      widthMm: 2400,
      heightMm: 3050,
    });
  });

  it("acepta catálogos antiguos sin cantos ni tamaño de tablero por material", () => {
    const {
      boardWidthMm: _w,
      boardHeightMm: _h,
      boardSizes: _s,
      defaultEdgeBandId: _e,
      ...legacyMaterial
    } = testCatalog.materials[0]!;
    const parsed = parseCatalog({
      ...testCatalog,
      materials: [legacyMaterial],
      edgeBands: undefined,
    });
    expect(parsed.edgeBands).toEqual([]);
    expect(parsed.materials[0]!.boardWidthMm).toBeUndefined();
    expect(parsed.materials[0]!.boardHeightMm).toBeUndefined();
    expect(parsed.materials[0]!.boardSizes).toEqual([]);
  });

  it("rechaza tamaños de tablero y cantos inválidos", () => {
    for (const badSize of [99, 0, -10, 1200.5]) {
      expect(() =>
        parseCatalog({
          ...testCatalog,
          materials: [{ ...testCatalog.materials[0]!, boardWidthMm: badSize }],
        })
      ).toThrow();
      expect(() =>
        parseCatalog({
          ...testCatalog,
          materials: [{ ...testCatalog.materials[0]!, boardHeightMm: badSize }],
        })
      ).toThrow();
    }
    expect(() =>
      parseCatalog({
        ...testCatalog,
        edgeBands: [{ ...testCatalog.edgeBands[0]!, colorHex: "rojo" }],
      })
    ).toThrow();
    expect(() =>
      parseCatalog({
        ...testCatalog,
        edgeBands: [{ ...testCatalog.edgeBands[0]!, pricePerMeterCents: -1 }],
      })
    ).toThrow();
    expect(() =>
      parseCatalog({
        ...testCatalog,
        edgeBands: [{ ...testCatalog.edgeBands[0]!, thicknessMm: 0 }],
      })
    ).toThrow();
  });

  it("crea un estado inicial válido con materiales del catálogo", () => {
    const state = createDefaultState(testCatalog);
    expect(state.materials.primaryId).toBe("mel-white-18");
    expect(state.materials.secondaryId).toBe("mel-oak-18");
    expect(state.materials.hardwareId).toBe("kit-drawer");
    expect(validateConfig(state, testCatalog).valid).toBe(true);
  });
});
