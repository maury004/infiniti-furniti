import { describe, expect, it } from "vitest";
import {
  FIELD_KINDS,
  applyMenuFieldChange,
  evaluateCondition,
  getDeclaredMenuSteps,
  getFieldIssues,
  getFurnitureTypeDefinition,
  listFurnitureTypes,
  getMenuValue,
  getStepIssues,
  getUnassignedStepIssues,
  getWizardStepId,
  getWizardSteps,
  getValueAtPath,
  isValidCondition,
  normalizeStateForCatalog,
  resolveMenuSteps,
  setValueAtPath,
  stepHasBlockingErrors,
  validateConfig,
  validateMenuSteps,
  type MenuStepSpec,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

function cloneMenu(typeCode: "under_stairs_cabinet" | "bench"): MenuStepSpec[] {
  return getDeclaredMenuSteps(typeCode).map((step) => ({
    ...step,
    fields: step.fields.map((field) => ({ ...field })),
  }));
}

describe("motor de menú dinámico y campos (FIX-029)", () => {
  it("las semillas de ambos tipos solo usan claves permitidas y todos los tipos de campo", () => {
    for (const typeCode of ["under_stairs_cabinet", "bench"] as const) {
      const definition = getFurnitureTypeDefinition(typeCode)!;
      const steps = getDeclaredMenuSteps(typeCode);
      expect(validateMenuSteps(typeCode, steps)).toEqual([]);
      const keys = steps.flatMap((step) => step.fields.map((field) => field.key));
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(definition.allowedFieldKeys).toContain(key);
      }
    }
    const kinds = new Set(
      getDeclaredMenuSteps("under_stairs_cabinet").flatMap((step) =>
        step.fields.map((field) => field.kind)
      )
    );
    expect(kinds).toEqual(
      new Set(["number", "integer", "toggle", "segmented", "select", "material", "hardware"])
    );
    expect(FIELD_KINDS).toContain("repeatable");
  });

  it("evalúa condiciones declarativas en el core", () => {
    const state = makeState({
      params: {
        topCompartment: { enabled: true, heightCm: 35 },
        interior: {
          shelvesCount: 2,
          verticalDivisionsPerShelf: 1,
          drawersCount: 2,
          drawerGapMm: 4,
        },
      },
    });
    expect(evaluateCondition(undefined, state)).toBe(true);
    expect(
      evaluateCondition({ field: "params.topCompartment.enabled", op: "eq", value: true }, state)
    ).toBe(true);
    expect(
      evaluateCondition({ field: "params.doors.mode", op: "neq", value: "none" }, state)
    ).toBe(false);
    expect(
      evaluateCondition({ field: "params.doors.mode", op: "in", value: ["none", "horizontal"] }, state)
    ).toBe(true);
    expect(
      evaluateCondition({ field: "params.interior.drawersCount", op: "gt", value: 1 }, state)
    ).toBe(true);
    expect(
      evaluateCondition({ field: "params.interior.drawersCount", op: "lte", value: 2 }, state)
    ).toBe(true);
    expect(
      evaluateCondition({ field: "params.topCompartment.heightCm", op: "truthy" }, state)
    ).toBe(true);
    expect(
      evaluateCondition(
        {
          all: [
            { field: "params.topCompartment.enabled", op: "eq", value: true },
            {
              any: [
                { field: "params.interior.drawersCount", op: "eq", value: 0 },
                { field: "params.interior.drawersCount", op: "eq", value: 2 },
              ],
            },
            { not: { field: "params.doors.mode", op: "eq", value: "vertical" } },
          ],
        },
        state
      )
    ).toBe(true);
    expect(evaluateCondition({ all: [] }, state)).toBe(true);
    expect(evaluateCondition({ any: [] }, state)).toBe(false);
    expect(
      evaluateCondition({ field: "params.interior.drawersCount", op: "gt", value: 10 }, state)
    ).toBe(false);
    expect(evaluateCondition({ field: "", op: "eq" } as never, state)).toBe(false);

    expect(isValidCondition({ field: "params.interior.drawersCount", op: "gt", value: 1 })).toBe(true);
    expect(isValidCondition({ all: [{ field: "params.doors.mode", op: "eq", value: "none" }] })).toBe(true);
    expect(isValidCondition({ not: { field: "params.doors.mode", op: "truthy" } })).toBe(true);
    expect(isValidCondition({ field: "x", op: "in", value: "no-array" })).toBe(false);
    expect(isValidCondition({ field: "x", op: "between", value: 1 })).toBe(false);
    expect(isValidCondition({ field: "", op: "eq", value: 1 })).toBe(false);
  });

  it("reordena y oculta pasos sin cambiar React", () => {
    const state = makeState();
    const menu = cloneMenu("under_stairs_cabinet");
    const interior = menu.find((step) => step.id === "interior")!;
    const dimensions = menu.find((step) => step.id === "dimensiones")!;
    const top = menu.find((step) => step.id === "maletero")!;
    interior.sequence = 5;
    interior.title = "Distribución interior";
    dimensions.sequence = 30;
    dimensions.title = "Medidas generales";
    top.visible = false;

    const steps = getWizardSteps(state, { steps: menu });
    expect(steps.map((step) => step.id)).toEqual([
      "arquetipo",
      "interior",
      "dimensiones",
      "materiales",
      "resumen",
    ]);
    expect(steps[1]!.title).toBe("Distribución interior");
    expect(steps[2]!.title).toBe("Medidas generales");
    expect(steps.some((step) => step.id === "maletero")).toBe(false);
  });

  it("evalúa visibilidad y habilitación de campos según el estado", () => {
    const state = makeState();
    let steps = getWizardSteps(state);
    let top = steps.find((step) => step.id === "maletero")!;
    expect(top.fields.map((field) => field.key)).toEqual(["params.topCompartment.enabled"]);

    const withTop = makeState({
      params: {
        topCompartment: { enabled: true, heightCm: 35 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
      },
    });
    steps = getWizardSteps(withTop);
    top = steps.find((step) => step.id === "maletero")!;
    expect(top.fields.map((field) => field.key)).toEqual([
      "params.topCompartment.enabled",
      "params.topCompartment.heightCm",
    ]);

    let interior = steps.find((step) => step.id === "interior")!;
    expect(interior.fields.some((field) => field.key === "params.doors.opening")).toBe(false);
    const drawerView = interior.fields.find((field) => field.key === "viewport.openFactor")!;
    expect(drawerView.enabled).toBe(false);

    const withDoorsAndDrawers = makeState({
      params: {
        topCompartment: { enabled: false, heightCm: 35 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
        doors: { mode: "horizontal", opening: "right" },
      },
    });
    interior = getWizardSteps(withDoorsAndDrawers).find((step) => step.id === "interior")!;
    expect(interior.fields.some((field) => field.key === "params.doors.opening")).toBe(true);
    expect(
      interior.fields.find((field) => field.key === "viewport.openFactor")!.enabled
    ).toBe(true);
    expect(
      interior.fields.find((field) => field.key === "viewport.openDoorsFactor")
    ).toBeDefined();

    const materialsDefault = getWizardSteps(makeState()).find(
      (step) => step.id === "materiales"
    )!;
    expect(materialsDefault.fields.map((field) => field.key)).toContain(
      "params.backPanel.enabled"
    );
    expect(materialsDefault.fields.map((field) => field.key)).not.toContain(
      "params.backPanel.thicknessMm"
    );

    const withBackPanelCustom = makeState({
      params: {
        topCompartment: { enabled: false, heightCm: 35 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
        backPanel: {
          enabled: true,
          materialId: "mel-white-18",
          thicknessMode: "custom",
          thicknessMm: 3,
        },
      },
    });
    const customMaterialStep = getWizardSteps(withBackPanelCustom).find(
      (step) => step.id === "materiales"
    )!;
    expect(customMaterialStep.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining([
        "params.backPanel.materialId",
        "params.backPanel.thicknessMode",
        "params.backPanel.thicknessMm",
      ])
    );

    const withBackPanelSame = makeState({
      params: {
        topCompartment: { enabled: false, heightCm: 35 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
        backPanel: {
          enabled: true,
          materialId: "mel-white-18",
          thicknessMode: "same",
          thicknessMm: 3,
        },
      },
    });
    const sameMaterialStep = getWizardSteps(withBackPanelSame).find(
      (step) => step.id === "materiales"
    )!;
    expect(sameMaterialStep.fields.map((field) => field.key)).not.toContain(
      "params.backPanel.thicknessMm"
    );
  });

  it("oculta un paso sin campos visibles pero conserva los pasos fijos", () => {
    const conditionalStep: MenuStepSpec = {
      id: "solo-maletero",
      title: "Solo maletero",
      hint: "Se muestra solo con maletero activo.",
      fields: [
        {
          key: "params.topCompartment.heightCm",
          label: "Alto del maletero",
          kind: "number",
          unit: "cm",
          visibleWhen: { field: "params.topCompartment.enabled", op: "eq", value: true },
        },
      ],
    };
    const fixedStart: MenuStepSpec = {
      id: "inicio",
      title: "Inicio",
      hint: "Fijo.",
      fixedMode: "start",
      presentation: "archetype",
      fields: [],
      visible: false,
    };
    const fixedEnd: MenuStepSpec = {
      id: "fin",
      title: "Fin",
      hint: "Fijo.",
      fixedMode: "end",
      presentation: "summary",
      fields: [],
      visibleWhen: { field: "params.topCompartment.enabled", op: "eq", value: true },
    };

    const off = resolveMenuSteps([fixedStart, conditionalStep, fixedEnd], makeState());
    expect(off.map((step) => step.id)).toEqual(["inicio", "fin"]);

    const onState = makeState({
      params: {
        topCompartment: { enabled: true, heightCm: 35 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
      },
    });
    const on = resolveMenuSteps([fixedStart, conditionalStep, fixedEnd], onState);
    expect(on.map((step) => step.id)).toEqual(["inicio", "solo-maletero", "fin"]);
  });

  it("conserva el paso actual visible y recoloca el paso si deja de existir", () => {
    const state = makeState({
      viewport: { ...makeState().viewport, stepId: "interior" },
    });
    const steps = getWizardSteps(state);
    expect(getWizardStepId(steps, state.viewport.stepId)).toBe("interior");

    const menu = cloneMenu("under_stairs_cabinet");
    menu.find((step) => step.id === "interior")!.visible = false;
    const hiddenCurrent = getWizardSteps(state, { steps: menu });
    expect(hiddenCurrent.some((step) => step.id === "interior")).toBe(false);
    expect(getWizardStepId(hiddenCurrent, "interior")).toBe("dimensiones");

    const normalized = normalizeStateForCatalog(
      makeState({ viewport: { ...makeState().viewport, stepId: "interior" } }),
      testCatalog
    );
    expect(normalized.viewport.stepId).toBe("interior");
  });

  it("mapea errores de validación por field_key al paso y campo correspondientes", () => {
    const state = makeState({
      params: {
        topCompartment: { enabled: true, heightCm: 80 },
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 1 },
      },
    });
    const steps = getWizardSteps(state);
    const validation = validateConfig(state, testCatalog);
    expect(validation.valid).toBe(false);
    expect(
      validation.errors.some(
        (issue) => issue.code === "OUT_OF_RANGE" && issue.field === "params.interior.drawerGapMm"
      )
    ).toBe(true);

    const interior = steps.find((step) => step.id === "interior")!;
    const interiorIssues = getStepIssues(validation, "interior", steps);
    expect(interiorIssues.some((issue) => issue.field === "params.interior.drawerGapMm")).toBe(true);
    expect(
      getFieldIssues(interiorIssues, "params.interior.drawerGapMm").some(
        (issue) => issue.code === "OUT_OF_RANGE"
      )
    ).toBe(true);
    expect(getFieldIssues(interiorIssues, "params.interior.shelvesCount")).toEqual([]);
    expect(stepHasBlockingErrors(validation, "interior", steps)).toBe(true);
    expect(getUnassignedStepIssues(interior, interiorIssues)).toEqual([]);
  });

  it("asigna al paso las incidencias de campos ocultos y las muestra como incidencia del paso", () => {
    const state = makeState();
    const steps = getWizardSteps(state);
    const top = steps.find((step) => step.id === "maletero")!;
    expect(top.fields.map((field) => field.key)).toEqual(["params.topCompartment.enabled"]);
    const hiddenIssue = {
      code: "TOP_COMPARTMENT_TOO_TALL",
      severity: "error" as const,
      message: "Maletero demasiado alto.",
      field: "params.topCompartment.heightCm",
    };
    expect(getStepIssues({ valid: false, issues: [hiddenIssue], errors: [hiddenIssue], warnings: [] }, "maletero", steps)).toEqual([hiddenIssue]);
    expect(getUnassignedStepIssues(top, [hiddenIssue])).toEqual([hiddenIssue]);
  });

  it("lee y escribe campos anidados respetando rutas espejo", () => {
    const state = makeState({ archetype: "custom_bench", type: "bench" });
    const benchHeight = getWizardSteps(state)[1]!.fields.find(
      (field) => field.key === "dimensions.heightLeftCm"
    )!;
    const changed = applyMenuFieldChange(state, benchHeight, 70);
    expect(changed.dimensions.heightLeftCm).toBe(70);
    expect(changed.dimensions.heightRightCm).toBe(70);
    expect(changed.params.interior).toEqual(state.params.interior);
    expect(getMenuValue(changed, "dimensions.heightLeftCm")).toBe(70);

    const nested = applyMenuFieldChange(makeState(), { key: "params.backPanel.thicknessMm" }, 5.5);
    expect(nested.params.backPanel.thicknessMm).toBe(5.5);

    const withArray = setValueAtPath({}, "params.bays[0].widthCm", 80);
    expect(getValueAtPath(withArray, "params.bays[0].widthCm")).toBe(80);
    const second = setValueAtPath(withArray, "params.bays[1].widthCm", 60);
    expect(getValueAtPath(second, "params.bays[1].widthCm")).toBe(60);
    expect(getValueAtPath(second, "params.bays[0].widthCm")).toBe(80);
    expect(getValueAtPath(second, "params.inexistente")).toBeUndefined();
  });

  it("rechaza menús con claves desconocidas, duplicados, condiciones inválidas o pasos fijos ocultos", () => {
    const menu = cloneMenu("under_stairs_cabinet");
    menu[1]!.fields = [
      ...menu[1]!.fields,
      {
        key: "dimensions.widthCm",
        label: "Duplicado",
        kind: "number",
      },
      {
        key: "dimensions.inexistente",
        label: "Inventado",
        kind: "number",
      },
    ];
    menu[2]!.visibleWhen = { field: "x", op: "in", value: "no-array" } as never;
    menu[0]!.visible = false;

    const issues = validateMenuSteps("under_stairs_cabinet", menu);
    const codes = issues.map((issue) => issue.code);
    expect(codes).toContain("DUPLICATE_FIELD_KEY");
    expect(codes).toContain("UNKNOWN_FIELD_KEY");
    expect(codes).toContain("INVALID_CONDITION");
    expect(codes).toContain("FIXED_STEP_CANNOT_BE_HIDDEN");
    expect(validateMenuSteps("tipo_inexistente", menu)).toEqual([
      expect.objectContaining({ code: "UNKNOWN_FURNITURE_TYPE" }),
    ]);
  });
});
