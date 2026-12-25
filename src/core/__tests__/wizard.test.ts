import { describe, expect, it } from "vitest";
import {
  WIZARD_STEPS,
  applyArchetypeDefaults,
  getStepIssues,
  getStepStatuses,
  issueStep,
  normalizeStateForCatalog,
  stepHasBlockingErrors,
  switchArchetype,
} from "../wizard";
import { createDefaultState } from "../catalog";
import { validateConfig } from "../validation";
import type { Catalog } from "../schema";
import { makeState, testCatalog } from "./fixtures";

describe("asistente de parametrización", () => {
  it("define los seis pasos del asistente con sus títulos", () => {
    expect(WIZARD_STEPS.map((step) => step.title)).toEqual([
      "Arquetipo",
      "Dimensiones",
      "Maletero",
      "Interior",
      "Materiales",
      "Resumen",
    ]);
  });

  it("cambiar de arquetipo conserva medidas e interior y no resetea repisas ni cajones", () => {
    const state = makeState({
      dimensions: { widthCm: 180, depthCm: 50, heightLeftCm: 190, heightRightCm: 110 },
      interior: { shelvesCount: 3, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
    });

    const bench = switchArchetype(state, testCatalog, "custom_bench");
    expect(bench.archetype).toBe("custom_bench");
    expect(bench.dimensions).toEqual({
      widthCm: 180,
      depthCm: 50,
      heightLeftCm: 190,
      heightRightCm: 190,
    });
    expect(bench.interior).toEqual({ shelvesCount: 3, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 });
    expect(bench.materials.primaryId).toBe("mel-white-18");
    expect(bench.materials.secondaryId).toBe("mel-oak-18");

    const back = switchArchetype(bench, testCatalog, "under_stairs_cabinet");
    expect(back.archetype).toBe("under_stairs_cabinet");
    expect(back.interior).toEqual({ shelvesCount: 3, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 });
    expect(back.dimensions.heightLeftCm).toBe(190);
    expect(back.dimensions.heightRightCm).toBe(190);
  });

  it("ignora un arquetipo desconocido sin modificar el estado", () => {
    const state = makeState();
    expect(switchArchetype(state, testCatalog, "no_existe")).toBe(state);
  });

  it("ajusta a los límites del nuevo arquetipo y reasigna materiales no permitidos", () => {
    const bench = testCatalog.archetypes[1]!;
    const restricted: Catalog = {
      ...testCatalog,
      archetypes: [
        {
          ...bench,
          id: "compact_bench",
          code: "compact_bench",
          label: "Banco compacto",
          limits: {
            ...bench.limits,
            maxWidthCm: 100,
            maxHeightCm: 60,
            maxShelves: 1,
            maxVerticalDivisionsPerShelf: 1,
            maxDrawers: 0,
            maxDrawerGapMm: 6,
          },
          allowedMaterialTypeIds: ["melamine"],
          allowedColorIds: ["oak"],
          defaultPrimaryMaterialId: "mel-oak-18",
          defaultSecondaryMaterialId: "mel-oak-18",
        },
      ],
    };
    const state = makeState({
      dimensions: { widthCm: 180, depthCm: 50, heightLeftCm: 190, heightRightCm: 110 },
      interior: { shelvesCount: 2, verticalDivisionsPerShelf: 4, drawersCount: 2, drawerGapMm: 18 },
    });

    const next = switchArchetype(state, restricted, "compact_bench");
    expect(next.archetype).toBe("compact_bench");
    expect(next.dimensions).toEqual({
      widthCm: 100,
      depthCm: 50,
      heightLeftCm: 60,
      heightRightCm: 60,
    });
    expect(next.interior).toEqual({ shelvesCount: 1, verticalDivisionsPerShelf: 1, drawersCount: 0, drawerGapMm: 6 });
    expect(next.materials.primaryId).toBe("mel-oak-18");
    expect(next.materials.secondaryId).toBe("mel-oak-18");
    expect(validateConfig(next, restricted).valid).toBe(true);
  });

  it("carga los valores recomendados del arquetipo conservando unidades y vista", () => {
    const state = makeState({
      units: "mm",
      viewport: {
        mode: "expert",
        stepIndex: 3,
        showDimensions: false,
        showHumanScale: true,
        humanHeightCm: 180,
        openFactor: 0.5,
        openDoorsFactor: 0,
      },
    });

    const next = applyArchetypeDefaults(state, testCatalog, "custom_bench");
    expect(next.archetype).toBe("custom_bench");
    expect(next.dimensions).toEqual({
      widthCm: 140,
      depthCm: 40,
      heightLeftCm: 45,
      heightRightCm: 45,
    });
    expect(next.interior).toEqual({ shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 1, drawerGapMm: 4 });
    expect(next.materials).toEqual({
      primaryId: "mel-oak-18",
      secondaryId: "mel-white-18",
      hardwareId: "kit-drawer",
    });
    expect(next.units).toBe("mm");
    expect(next.viewport).toEqual(state.viewport);
    expect(validateConfig(next, testCatalog).valid).toBe(true);
  });

  it("normaliza un estado persistido obsoleto frente al catálogo actual", () => {
    const legacy = makeState({
      archetype: "arquetipo_eliminado",
      dimensions: { widthCm: 10, depthCm: 5, heightLeftCm: 999, heightRightCm: 1 },
      interior: { shelvesCount: 99, verticalDivisionsPerShelf: 99, drawersCount: 99, drawerGapMm: 99 },
      materials: {
        primaryId: "material_eliminado",
        secondaryId: "mel-oak-18",
        hardwareId: "herraje_eliminado",
      },
      viewport: {
        ...makeState().viewport,
        humanHeightCm: 999,
        openFactor: 5,
        stepIndex: 99,
      },
    });

    const normalized = normalizeStateForCatalog(legacy, testCatalog);
    expect(normalized.archetype).toBe("under_stairs_cabinet");
    expect(normalized.dimensions).toEqual({
      widthCm: 40,
      depthCm: 20,
      heightLeftCm: 300,
      heightRightCm: 30,
    });
    expect(normalized.interior).toEqual({ shelvesCount: 12, verticalDivisionsPerShelf: 6, drawersCount: 8, drawerGapMm: 20 });
    expect(normalized.materials).toEqual({
      primaryId: "mel-white-18",
      secondaryId: "mel-oak-18",
      hardwareId: "kit-drawer",
    });
    expect(normalized.viewport.humanHeightCm).toBe(230);
    expect(normalized.viewport.openFactor).toBe(1);
    expect(normalized.viewport.stepIndex).toBe(WIZARD_STEPS.length - 1);
  });

  it("normaliza estados válidos sin alterar sus valores", () => {
    const state = makeState();
    const normalized = normalizeStateForCatalog(state, testCatalog);
    expect(normalized).toEqual(state);
  });

  it("clasifica incidencias por paso y bloquea solo con errores", () => {
    const badGap = validateConfig(
      makeState({ interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 1 } }),
      testCatalog
    );
    expect(getStepIssues(badGap, "interior").some((issue) => issue.code === "OUT_OF_RANGE")).toBe(true);
    expect(stepHasBlockingErrors(badGap, "interior")).toBe(true);
    expect(stepHasBlockingErrors(badGap, "dimensiones")).toBe(false);
    expect(
      issueStep({ code: "X", message: "x", field: "topCompartment.heightCm", severity: "error" })
    ).toBe("maletero");
    expect(issueStep({ code: "UNKNOWN_ARCHETYPE", message: "x", severity: "error" })).toBe(
      "arquetipo"
    );
    expect(
      issueStep({ code: "X", message: "x", field: "materials.primaryId", severity: "error" })
    ).toBe("materiales");

    const warning = validateConfig(
      makeState({ dimensions: { widthCm: 120, depthCm: 45, heightLeftCm: 120, heightRightCm: 120 } }),
      testCatalog
    );
    expect(warning.valid).toBe(true);
    expect(getStepStatuses(warning).dimensiones).toBe("warning");
    expect(stepHasBlockingErrors(warning, "dimensiones")).toBe(false);
  });

  it("marca todos los pasos como correctos en una configuración válida", () => {
    const statuses = getStepStatuses(validateConfig(makeState(), testCatalog));
    for (const step of WIZARD_STEPS) {
      expect(statuses[step.id]).toBe("ok");
    }
  });

  it("usa el primer arquetipo activo al normalizar si el persistido está inactivo", () => {
    const inactiveCatalog: Catalog = {
      ...testCatalog,
      archetypes: [
        { ...testCatalog.archetypes[0]!, active: false },
        testCatalog.archetypes[1]!,
      ],
    };
    const normalized = normalizeStateForCatalog(makeState(), inactiveCatalog);
    expect(normalized.archetype).toBe("custom_bench");
    expect(createDefaultState(inactiveCatalog).archetype).toBe("custom_bench");
  });
});
