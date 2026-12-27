import { describe, expect, it } from "vitest";
import {
  BUILT_IN_ARCHETYPES,
  createDefaultState,
  findArchetype,
  findMaterialType,
  isMaterialAllowedForArchetype,
  listArchetypes,
  listBoardSizes,
  listDrawerTypes,
  listMaterialColors,
  listMaterialsForArchetype,
  materialColorLabel,
  materialTypeLabel,
  parseCatalog,
} from "../catalog";
import { validateConfig } from "../validation";
import type { Catalog } from "../schema";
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

  it("aplica valores por defecto a catálogos antiguos sin arquetipos, tipos ni colores", () => {
    const parsed = parseCatalog({
      ...testCatalog,
      materialTypes: undefined,
      colors: undefined,
      archetypes: undefined,
    });
    expect(parsed.materialTypes).toEqual([]);
    expect(parsed.colors).toEqual([]);
    expect(parsed.archetypes).toEqual([]);
    expect(listArchetypes(parsed)).toEqual(BUILT_IN_ARCHETYPES);
    expect(listArchetypes(parsed).map((archetype) => archetype.id)).toEqual([
      "under_stairs_cabinet",
      "custom_bench",
    ]);
    const state = createDefaultState(parsed);
    expect(state.archetype).toBe("under_stairs_cabinet");
    expect(state.materials.primaryId).toBe("mel-white-18");
    expect(validateConfig(state, parsed).valid).toBe(true);
  });

  it("rechaza arquetipos con límites incoherentes o recomendados fuera de rango", () => {
    const sloped = testCatalog.archetypes[0]!;
    const bench = testCatalog.archetypes[1]!;
    const invalidArchetypes = [
      { ...sloped, limits: { ...sloped.limits, minWidthCm: 500, maxWidthCm: 100 } },
      { ...sloped, limits: { ...sloped.limits, maxShelves: 0, minShelves: 2 } },
      { ...sloped, defaults: { ...sloped.defaults, widthCm: 500 } },
      { ...sloped, defaults: { ...sloped.defaults, heightRightCm: 10 } },
      { ...sloped, defaults: { ...sloped.defaults, drawerGapMm: 1 } },
      { ...sloped, defaults: { ...sloped.defaults, shelvesCount: 13 } },
      { ...sloped, defaults: { ...sloped.defaults, verticalDivisionsPerShelf: 7 } },
      { ...bench, defaults: { ...bench.defaults, heightRightCm: 50 } },
    ];
    for (const archetype of invalidArchetypes) {
      expect(() =>
        parseCatalog({ ...testCatalog, archetypes: [archetype] })
      ).toThrow();
    }
  });

  it("resuelve etiquetas dinámicas de tipo y color con respaldo", () => {
    expect(findMaterialType(testCatalog, "melamine")?.label).toBe("Melamina");
    expect(findMaterialType(testCatalog, "textured_melamine")?.label).toBe("Melamina texturizada");
    expect(findMaterialType(testCatalog, "desconocido")).toBeUndefined();

    expect(materialTypeLabel(testCatalog, testCatalog.materials[0]!)).toBe("Melamina");
    expect(materialTypeLabel(testCatalog, testCatalog.materials[1]!)).toBe("Melamina");
    expect(
      materialTypeLabel(testCatalog, {
        ...testCatalog.materials[0]!,
        type: "nuevo_tipo",
        typeLabel: undefined,
      })
    ).toBe("nuevo_tipo");
    expect(
      materialTypeLabel(testCatalog, {
        ...testCatalog.materials[0]!,
        type: "nuevo_tipo",
        typeLabel: "Nuevo tipo",
      })
    ).toBe("Nuevo tipo");

    expect(materialColorLabel(testCatalog, testCatalog.materials[0]!)).toBe("Blanco");
    expect(
      materialColorLabel(testCatalog, {
        ...testCatalog.materials[0]!,
        colorLabel: undefined,
        colorId: "oak",
      })
    ).toBe("Roble natural");
    expect(
      materialColorLabel(testCatalog, {
        ...testCatalog.materials[0]!,
        colorLabel: undefined,
        colorId: undefined,
      })
    ).toBeUndefined();
  });

  it("deriva colores de los materiales cuando el catálogo antiguo no los define", () => {
    const legacy = parseCatalog({ ...testCatalog, colors: undefined });
    expect(listMaterialColors(legacy).map((color) => color.id)).toEqual(["white", "oak"]);

    const withoutColorMetadata = parseCatalog({
      ...testCatalog,
      colors: undefined,
      materials: [
        {
          ...testCatalog.materials[0]!,
          colorId: undefined,
          colorLabel: undefined,
        },
      ],
    });
    expect(listMaterialColors(withoutColorMetadata)).toEqual([
      {
        id: "f2efe8",
        code: "f2efe8",
        label: "#F2EFE8",
        colorHex: "#F2EFE8",
      },
    ]);
  });

  it("filtra materiales según el tipo y el color permitidos por el arquetipo", () => {
    const sloped = testCatalog.archetypes[0]!;
    const restrictedByType = { ...sloped, allowedMaterialTypeIds: ["textured_melamine"] };
    expect(listMaterialsForArchetype(testCatalog, restrictedByType)).toEqual([]);

    const restrictedByColor = { ...sloped, allowedColorIds: ["oak"] };
    expect(listMaterialsForArchetype(testCatalog, restrictedByColor).map((m) => m.id)).toEqual([
      "mel-oak-18",
    ]);
    expect(isMaterialAllowedForArchetype(testCatalog.materials[0]!, restrictedByColor)).toBe(false);
    expect(isMaterialAllowedForArchetype(testCatalog.materials[1]!, restrictedByColor)).toBe(true);
    expect(isMaterialAllowedForArchetype(testCatalog.materials[0]!, sloped)).toBe(true);
  });

  it("lista tipos de cajón activos y permite incluir los inactivos", () => {
    const catalog: Catalog = {
      ...testCatalog,
      drawerTypes: [
        {
          id: "standard",
          code: "standard",
          label: "Cajón estándar",
          slideQty: 1,
          handleQty: 1,
          assemblyDurationMinutes: 0,
          active: true,
        },
        {
          id: "legacy",
          code: "legacy",
          label: "Cajón antiguo",
          slideQty: 1,
          handleQty: 1,
          assemblyDurationMinutes: 0,
          active: false,
        },
      ],
    };
    expect(listDrawerTypes(catalog).map((item) => item.id)).toEqual(["standard"]);
    expect(listDrawerTypes(catalog, { includeInactive: true }).map((item) => item.id)).toEqual([
      "standard",
      "legacy",
    ]);
  });

  it("respeta arquetipos inactivos al listar y buscar", () => {
    const catalog: Catalog = {
      ...testCatalog,
      archetypes: [
        { ...testCatalog.archetypes[0]!, active: false },
        testCatalog.archetypes[1]!,
      ],
    };
    expect(listArchetypes(catalog).map((archetype) => archetype.id)).toEqual(["custom_bench"]);
    expect(findArchetype(catalog, "under_stairs_cabinet")).toBeDefined();
    expect(
      findArchetype(catalog, "under_stairs_cabinet", { includeInactive: false })
    ).toBeUndefined();
  });

  it("crea estados por defecto para un arquetipo concreto", () => {
    const bench = createDefaultState(testCatalog, "custom_bench");
    expect(bench.archetype).toBe("custom_bench");
    expect(bench.dimensions).toEqual({
      widthCm: 140,
      depthCm: 40,
      heightLeftCm: 45,
      heightRightCm: 45,
    });
    expect(bench.params.interior).toEqual({ shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 1, drawerGapMm: 4 });
    expect(bench.materials).toEqual({
      primaryId: "mel-oak-18",
      secondaryId: "mel-white-18",
      hardwareId: "kit-drawer",
    });
    expect(validateConfig(bench, testCatalog).valid).toBe(true);
    expect(createDefaultState(testCatalog, "no_existe").archetype).toBe("under_stairs_cabinet");
  });

  it("respeta las restricciones del arquetipo al crear el estado inicial", () => {
    const restricted: Catalog = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[0]!,
          allowedColorIds: ["oak"],
          defaultPrimaryMaterialId: "mel-white-18",
          defaultSecondaryMaterialId: "mel-oak-18",
        },
      ],
    };
    const state = createDefaultState(restricted);
    expect(state.materials.primaryId).toBe("mel-oak-18");
    expect(state.materials.secondaryId).toBe("mel-oak-18");
    expect(validateConfig(state, restricted).valid).toBe(true);
  });
});
