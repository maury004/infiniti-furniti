import { describe, expect, it } from "vitest";
import {
  ConfiguratorStateSchema,
  createDefaultState,
  getFurnitureTypeDefinition,
  FURNITURE_TYPE_DEFINITIONS,
  FURNITURE_TYPE_BLUEPRINT,
  parseCatalog,
  validateConfig,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

describe("tipos de mueble y estado v3 (FIX-028)", () => {
  it("registra los tipos implementados con su blueprint y claves de campo", () => {
    expect(FURNITURE_TYPE_DEFINITIONS.map((definition) => definition.code)).toEqual([
      "under_stairs_cabinet",
      "bench",
      "organizer",
      "closet",
      "nightstand",
      "corner_cabinet",
      "desk",
      "dresser",
      "shoe_rack",
      "vanity",
    ]);
    const cabinet = getFurnitureTypeDefinition("under_stairs_cabinet");
    const bench = getFurnitureTypeDefinition("bench");
    expect(cabinet?.blueprint).toBe(FURNITURE_TYPE_BLUEPRINT.under_stairs_cabinet);
    expect(cabinet?.blueprint).toBe("sloped_cabinet");
    expect(bench?.blueprint).toBe(FURNITURE_TYPE_BLUEPRINT.bench);
    expect(bench?.blueprint).toBe("flat_bench");
    expect(cabinet?.contractVersion).toBe("1.0.0");
    expect(cabinet?.allowedFieldKeys).toContain("dimensions.widthCm");
    expect(cabinet?.allowedFieldKeys).toContain("params.interior.drawersCount");
    expect(cabinet?.allowedFieldKeys).toContain("params.doors.opening");
    expect(new Set(cabinet?.allowedFieldKeys).size).toBe(cabinet?.allowedFieldKeys.length);
    expect(getFurnitureTypeDefinition("inexistente")).toBeUndefined();
  });

  it("crea estados v3 con type y params para ambos tipos implementados", () => {
    const cabinet = createDefaultState(testCatalog);
    expect(cabinet.schemaVersion).toBe("3.0.0");
    expect(cabinet.type).toBe("under_stairs_cabinet");
    expect(cabinet.params.interior).toMatchObject({
      shelvesCount: 2,
      verticalDivisionsPerShelf: 0,
      drawersCount: 2,
    });
    expect(cabinet).not.toHaveProperty("interior");
    expect(cabinet).not.toHaveProperty("topCompartment");

    const bench = createDefaultState(testCatalog, "custom_bench");
    expect(bench.schemaVersion).toBe("3.0.0");
    expect(bench.type).toBe("bench");
    expect(bench.dimensions.heightLeftCm).toBe(bench.dimensions.heightRightCm);
    expect(validateConfig(bench, testCatalog).valid).toBe(true);
  });

  it("migra un estado v2 legado a v3 sin pérdida de datos", () => {
    const base = makeState();
    const legacyV2 = {
      schemaVersion: "2.0.0" as const,
      archetype: "custom_bench",
      units: "mm" as const,
      dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      topCompartment: { enabled: true, heightCm: 30 },
      interior: {
        shelvesCount: 2,
        verticalDivisionsPerShelf: 1,
        drawersCount: 1,
        drawerGapMm: 5,
      },
      materials: {
        primaryId: "mel-oak-18",
        secondaryId: "mel-white-18",
        hardwareId: "kit-drawer",
      },
      backPanel: {
        enabled: true,
        materialId: "mel-white-18",
        thicknessMode: "same" as const,
        thicknessMm: 3,
      },
      doors: { mode: "horizontal" as const, opening: "right" as const },
      viewport: {
        mode: "expert" as const,
        stepIndex: 3,
        showDimensions: true,
        showHumanScale: false,
        humanHeightCm: 175,
        openFactor: 0,
        openDoorsFactor: 0,
      },
    };

    const parsed = ConfiguratorStateSchema.parse(legacyV2);
    expect(parsed.schemaVersion).toBe("3.0.0");
    expect(parsed.type).toBe("bench");
    expect(parsed.units).toBe("mm");
    expect(parsed.dimensions).toEqual(legacyV2.dimensions);
    expect(parsed.params.topCompartment).toEqual(legacyV2.topCompartment);
    expect(parsed.params.interior).toEqual(legacyV2.interior);
    expect(parsed.params.backPanel).toEqual(legacyV2.backPanel);
    expect(parsed.params.doors).toEqual(legacyV2.doors);
    expect(parsed.materials).toEqual(legacyV2.materials);
    const { stepIndex: _legacyStepIndex, ...legacyViewport } = legacyV2.viewport;
    expect(parsed.viewport).toEqual({ ...legacyViewport, stepId: "interior" });
    expect(parsed.viewport).not.toHaveProperty("stepIndex");
    expect(parsed).not.toHaveProperty("interior");
    expect(parsed).not.toHaveProperty("backPanel");
  });

  it("mantiene intacto un estado v3 y rechaza v3 incompleto", () => {
    const state = makeState();
    expect(ConfiguratorStateSchema.parse(state)).toEqual(state);

    const malformed = { ...state, params: undefined, interior: state.params.interior };
    expect(ConfiguratorStateSchema.safeParse(malformed).success).toBe(false);
  });

  it("deriva typeCode del geometry para catálogos legados sin el campo", () => {
    const legacyCatalog = {
      ...testCatalog,
      archetypes: testCatalog.archetypes.map((archetype) => {
        const { typeCode: _typeCode, ...legacy } = archetype;
        return legacy;
      }),
    };
    const parsed = parseCatalog(legacyCatalog);
    expect(parsed.archetypes.map((archetype) => archetype.typeCode)).toEqual([
      "under_stairs_cabinet",
      "bench",
    ]);
  });

  it("detecta un estado cuyo tipo no coincide con el arquetipo", () => {
    const mismatch = makeState({ archetype: "under_stairs_cabinet", type: "bench" });
    const validation = validateConfig(mismatch, testCatalog);
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((issue) => issue.code === "ARCHETYPE_TYPE_MISMATCH")).toBe(true);
  });
});
