import { describe, expect, it } from "vitest";
import { computeInteriorBounds, solveGeometry } from "../geometry";
import { getStepIssues, getWizardSteps } from "../wizard";
import { validateConfig } from "../validation";
import { makeState, testCatalog } from "./fixtures";

describe("geometría paramétrica", () => {
  it("es determinista para el mismo estado", () => {
    const state = makeState();
    expect(JSON.stringify(solveGeometry(state, testCatalog))).toBe(
      JSON.stringify(solveGeometry(state, testCatalog))
    );
  });

  it("genera paneles de armario inclinado con cubierta rotada", () => {
    const model = solveGeometry(makeState(), testCatalog);
    const roles = model.panels.map((p) => p.role);
    expect(roles.filter((r) => r === "side")).toHaveLength(2);
    expect(roles.filter((r) => r === "shelf")).toHaveLength(2);
    expect(roles.filter((r) => r === "drawer_front")).toHaveLength(2);
    expect(model.panels).toHaveLength(8);
    const top = model.panels.find((p) => p.role === "top");
    expect(Math.abs(top?.rotationZRad ?? 0)).toBeGreaterThan(0);
    expect(top?.flat.widthMm).toBeGreaterThan(1200);
  });

  it("añade la base del maletero superior cuando está activo", () => {
    const base = solveGeometry(makeState(), testCatalog);
    const withTop = solveGeometry(
      makeState({ topCompartment: { enabled: true, heightCm: 30 } }),
      testCatalog
    );
    expect(withTop.panels).toHaveLength(base.panels.length + 1);
    expect(withTop.panels.some((p) => p.role === "top_compartment_base")).toBe(true);
    const bounds = computeInteriorBounds(
      makeState({ topCompartment: { enabled: true, heightCm: 30 } }),
      testCatalog
    );
    expect(bounds.topCompartmentBaseTopYmm).not.toBeNull();
    expect(bounds.availableHeightMm).toBeLessThan(
      computeInteriorBounds(makeState(), testCatalog).availableHeightMm
    );
  });

  it("banco: cubierta plana y sin rotación", () => {
    const state = makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      interior: { shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    });
    const model = solveGeometry(state, testCatalog);
    const top = model.panels.find((p) => p.role === "top");
    expect(top?.rotationZRad).toBe(0);
    expect(top?.sizeMm.x).toBe(1400);
  });

  it("genera divisiones verticales en cada división horizontal (niveles y maletero)", () => {
    const state = makeState({
      dimensions: { widthCm: 120, depthCm: 45, heightLeftCm: 180, heightRightCm: 120 },
      topCompartment: { enabled: true, heightCm: 30 },
      interior: { shelvesCount: 2, verticalDivisionsPerShelf: 1, drawersCount: 2, drawerGapMm: 4 },
    });
    const model = solveGeometry(state, testCatalog);
    const dividers = model.panels.filter((panel) => panel.role === "vertical_divider");
    expect(dividers).toHaveLength(4);
    expect(dividers.map((panel) => panel.label)).toEqual([
      "División vertical nivel 1 - 1",
      "División vertical nivel 2 - 1",
      "División vertical nivel 3 - 1",
      "División vertical maletero - 1",
    ]);
    const shelves = model.panels.filter((panel) => panel.role === "shelf");
    expect(shelves).toHaveLength(2);
    const [level1, level2, level3, maletero] = dividers;
    expect(level1!.materialId).toBe("mel-white-18");
    expect(level1!.positionMm.x).toBe(600);
    expect(level1!.flat.heightMm).toBeGreaterThan(0);
    expect(level1!.positionMm.y - level1!.sizeMm.y / 2).toBeCloseTo(18, 6);
    expect(level1!.positionMm.y + level1!.sizeMm.y / 2).toBeLessThanOrEqual(
      shelves[0]!.positionMm.y - shelves[0]!.sizeMm.y / 2 + 0.001
    );
    expect(level2!.positionMm.y - level2!.sizeMm.y / 2).toBeGreaterThan(
      shelves[0]!.positionMm.y
    );
    expect(level2!.positionMm.y + level2!.sizeMm.y / 2).toBeLessThanOrEqual(
      shelves[1]!.positionMm.y - shelves[1]!.sizeMm.y / 2 + 0.001
    );
    expect(level3!.positionMm.y).toBeGreaterThan(shelves[1]!.positionMm.y);
    expect(maletero!.positionMm.y).toBeGreaterThan(level3!.positionMm.y);
    const coverUnderY = 1800 + ((1200 - 1800) * maletero!.positionMm.x) / 1200;
    expect(maletero!.positionMm.y + maletero!.sizeMm.y / 2).toBeCloseTo(coverUnderY, 6);
    expect(maletero!.flat.heightMm).toBeGreaterThan(300);
  });

  it("las divisiones superiores llegan hasta la cara inferior de la cubierta", () => {
    const flat = solveGeometry(
      makeState({
        archetype: "custom_bench",
        dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
        interior: { shelvesCount: 1, verticalDivisionsPerShelf: 1, drawersCount: 0, drawerGapMm: 4 },
      }),
      testCatalog
    );
    const flatDivider = flat.panels.find((panel) => panel.id === "m1-level-2-divider-1");
    expect(flatDivider?.positionMm.y).toBeDefined();
    expect(flatDivider!.positionMm.y + flatDivider!.sizeMm.y / 2).toBeCloseTo(450, 6);

    const sloped = solveGeometry(
      makeState({
        interior: { shelvesCount: 1, verticalDivisionsPerShelf: 1, drawersCount: 0, drawerGapMm: 4 },
      }),
      testCatalog
    );
    const topDivider = sloped.panels.find((panel) => panel.id === "m1-level-2-divider-1");
    const x = topDivider!.positionMm.x;
    const coverY = 1800 + ((1000 - 1800) * x) / 1200;
    expect(topDivider!.positionMm.y + topDivider!.sizeMm.y / 2).toBeCloseTo(coverY, 6);
  });

  it("divide los cajones en columnas cuando hay divisiones verticales", () => {
    const state = makeState({
      interior: {
        shelvesCount: 1,
        verticalDivisionsPerShelf: 2,
        drawersCount: 2,
        drawerGapMm: 4,
      },
    });
    const model = solveGeometry(state, testCatalog);
    const fronts = model.panels.filter((panel) => panel.role === "drawer_front");
    expect(fronts).toHaveLength(6);
    expect(fronts.map((panel) => panel.label)).toEqual([
      "Frente cajón 1 - 1",
      "Frente cajón 1 - 2",
      "Frente cajón 1 - 3",
      "Frente cajón 2 - 1",
      "Frente cajón 2 - 2",
      "Frente cajón 2 - 3",
    ]);
    const row1 = fronts.slice(0, 3);
    expect(row1[0]!.positionMm.x).toBeLessThan(row1[1]!.positionMm.x);
    expect(row1[1]!.positionMm.x).toBeLessThan(row1[2]!.positionMm.x);
    expect(row1[0]!.positionMm.x - row1[0]!.sizeMm.x / 2).toBeCloseTo(18 + 4, 4);
    expect(row1[2]!.positionMm.x + row1[2]!.sizeMm.x / 2).toBeCloseTo(1200 - 18 - 4, 4);
    expect(fronts[3]!.positionMm.y).toBeGreaterThan(fronts[0]!.positionMm.y);
    expect(model.openings.filter((opening) => opening.type === "drawer")).toHaveLength(6);
    const bounds = computeInteriorBounds(state, testCatalog);
    expect(bounds.drawer.columns).toBe(3);
    expect(bounds.drawer.totalCount).toBe(6);
    expect(bounds.drawer.widthMm).toBeLessThan((bounds.innerWidthMm - 8) / 2);
  });

  it("coloca puertas por división horizontal sin superponerse a cajones", () => {
    const state = makeState({
      doors: { mode: "horizontal", opening: "left" },
      interior: {
        shelvesCount: 2,
        verticalDivisionsPerShelf: 1,
        drawersCount: 2,
        drawerGapMm: 4,
      },
    });
    const model = solveGeometry(state, testCatalog);
    const doors = model.panels.filter((panel) => panel.role === "door");
    const drawers = model.panels.filter((panel) => panel.role === "drawer_front");
    expect(doors).toHaveLength(2);
    expect(doors.map((panel) => panel.label)).toEqual(["Puerta nivel 2", "Puerta nivel 3"]);
    expect(doors.every((door) => door.materialId === "mel-oak-18")).toBe(true);
    const maxDrawerTop = Math.max(
      ...drawers.map((drawer) => drawer.positionMm.y + drawer.sizeMm.y / 2)
    );
    for (const door of doors) {
      expect(door.positionMm.y - door.sizeMm.y / 2).toBeGreaterThan(maxDrawerTop);
    }
    const noDrawers = solveGeometry(
      makeState({
        doors: { mode: "horizontal", opening: "left" },
        interior: {
          shelvesCount: 1,
          verticalDivisionsPerShelf: 0,
          drawersCount: 0,
          drawerGapMm: 4,
        },
      }),
      testCatalog
    );
    expect(noDrawers.panels.filter((panel) => panel.role === "door").map((d) => d.label)).toEqual([
      "Puerta nivel 1",
      "Puerta nivel 2",
    ]);
  });

  it("coloca puertas por división vertical encima de los cajones y por columna", () => {
    const state = makeState({
      doors: { mode: "vertical", opening: "left" },
      interior: {
        shelvesCount: 2,
        verticalDivisionsPerShelf: 2,
        drawersCount: 2,
        drawerGapMm: 4,
      },
    });
    const model = solveGeometry(state, testCatalog);
    const doors = model.panels.filter((panel) => panel.role === "door");
    const drawers = model.panels.filter((panel) => panel.role === "drawer_front");
    expect(doors).toHaveLength(3);
    expect(model.doors).toEqual({ mode: "vertical", opening: "left" });
    expect(doors.map((panel) => panel.label)).toEqual([
      "Puerta columna 1",
      "Puerta columna 2",
      "Puerta columna 3",
    ]);
    const maxDrawerTop = Math.max(
      ...drawers.map((drawer) => drawer.positionMm.y + drawer.sizeMm.y / 2)
    );
    for (const door of doors) {
      expect(door.positionMm.y - door.sizeMm.y / 2).toBeGreaterThan(maxDrawerTop);
    }
    expect(doors[0]!.positionMm.x).toBeLessThan(doors[1]!.positionMm.x);
    expect(doors[1]!.positionMm.x).toBeLessThan(doors[2]!.positionMm.x);

    const withoutDrawers = solveGeometry(
      makeState({
        doors: { mode: "vertical", opening: "left" },
        interior: {
          shelvesCount: 1,
          verticalDivisionsPerShelf: 1,
          drawersCount: 0,
          drawerGapMm: 4,
        },
      }),
      testCatalog
    );
    const noDrawerDoors = withoutDrawers.panels.filter((panel) => panel.role === "door");
    expect(noDrawerDoors).toHaveLength(2);
    expect(noDrawerDoors[0]!.positionMm.y - noDrawerDoors[0]!.sizeMm.y / 2).toBeCloseTo(22, 3);
  });

  it("dibuja el respaldo con material, color y espesor propios", () => {
    const model = solveGeometry(
      makeState({
        backPanel: {
          enabled: true,
          materialId: "mel-oak-18",
          thicknessMode: "custom",
          thicknessMm: 3,
        },
      }),
      testCatalog
    );
    const back = model.panels.find((panel) => panel.role === "back_panel");
    expect(back).toBeDefined();
    expect(back!.label).toBe("Respaldo");
    expect(back!.materialId).toBe("mel-oak-18");
    expect(back!.thicknessMm).toBe(3);
    expect(back!.sizeMm.z).toBe(3);
    expect(back!.sizeMm.x).toBe(1164);
    expect(back!.positionMm.z).toBe(1.5);

    const sameThickness = solveGeometry(
      makeState({
        backPanel: {
          enabled: true,
          materialId: "mel-white-18",
          thicknessMode: "same",
          thicknessMm: 3,
        },
      }),
      testCatalog
    );
    const backSame = sameThickness.panels.find((panel) => panel.role === "back_panel");
    expect(backSame!.thicknessMm).toBe(18);
    expect(backSame!.sizeMm.z).toBe(18);
  });

  it("genera varias divisiones verticales por nivel en el banco recto", () => {
    const state = makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      interior: { shelvesCount: 1, verticalDivisionsPerShelf: 2, drawersCount: 0, drawerGapMm: 4 },
    });
    const model = solveGeometry(state, testCatalog);
    const dividers = model.panels.filter((panel) => panel.role === "vertical_divider");
    expect(dividers).toHaveLength(4);
    expect(dividers.map((panel) => panel.id)).toEqual([
      "m1-level-1-divider-1",
      "m1-level-1-divider-2",
      "m1-level-2-divider-1",
      "m1-level-2-divider-2",
    ]);
    const xs = dividers
      .filter((panel) => panel.id.startsWith("m1-level-1"))
      .map((panel) => panel.positionMm.x)
      .sort((a, b) => a - b);
    expect(xs[0]).toBeGreaterThan(18);
    expect(xs[1]).toBeLessThan(1400 - 18);
    expect(xs[1]! - xs[0]!).toBeGreaterThan(300);
  });

  it("exige respaldo cuando el arquetipo lo requiere y valida material y espesor", () => {
    const requiredCatalog = {
      ...testCatalog,
      archetypes: [{ ...testCatalog.archetypes[0]!, backPanelRequired: true }, testCatalog.archetypes[1]!],
    };
    const disabled = validateConfig(makeState(), requiredCatalog);
    expect(disabled.valid).toBe(false);
    expect(disabled.errors.some((e) => e.code === "BACK_PANEL_REQUIRED")).toBe(true);
    expect(getStepIssues(disabled, "materiales", getWizardSteps(makeState())).some((e) => e.code === "BACK_PANEL_REQUIRED")).toBe(true);

    const invalidThickness = validateConfig(
      makeState({
        backPanel: {
          enabled: true,
          materialId: "mel-white-18",
          thicknessMode: "custom",
          thicknessMm: 60,
        },
      }),
      testCatalog
    );
    expect(invalidThickness.errors.some((e) => e.field === "params.backPanel.thicknessMm")).toBe(true);

    const valid = validateConfig(
      makeState({
        backPanel: {
          enabled: true,
          materialId: "mel-oak-18",
          thicknessMode: "custom",
          thicknessMm: 3,
        },
      }),
      requiredCatalog
    );
    expect(valid.valid).toBe(true);
  });

  it("considera el espacio inferior como división horizontal si no hay repisas ni cajones", () => {
    const withoutShelves = makeState({
      interior: { shelvesCount: 0, verticalDivisionsPerShelf: 2, drawersCount: 0, drawerGapMm: 4 },
    });
    const model = solveGeometry(withoutShelves, testCatalog);
    const dividers = model.panels.filter((panel) => panel.role === "vertical_divider");
    expect(dividers).toHaveLength(2);
    expect(dividers.map((panel) => panel.label)).toEqual([
      "División vertical nivel 1 - 1",
      "División vertical nivel 1 - 2",
    ]);
    expect(model.panels.some((panel) => panel.role === "vertical_divider")).toBe(true);

    const withDrawers = solveGeometry(
      makeState({
        interior: { shelvesCount: 0, verticalDivisionsPerShelf: 1, drawersCount: 2, drawerGapMm: 4 },
      }),
      testCatalog
    );
    expect(withDrawers.panels.filter((panel) => panel.role === "vertical_divider")).toHaveLength(1);
  });

  it("los frentes de cajón quedan dentro del gálibo inferior", () => {
    const state = makeState();
    const model = solveGeometry(state, testCatalog);
    const bounds = computeInteriorBounds(state, testCatalog);
    const fronts = model.panels.filter((p) => p.role === "drawer_front");
    expect(fronts).toHaveLength(2);
    for (const front of fronts) {
      const topY = front.positionMm.y + front.sizeMm.y / 2;
      expect(topY).toBeLessThanOrEqual(bounds.ceilingYmm + 0.001);
    }
  });
});

describe("validación", () => {
  it("acepta el estado por defecto", () => {
    expect(validateConfig(makeState(), testCatalog).valid).toBe(true);
  });

  it("bloquea holgura entre frentes menor de 3 mm", () => {
    const result = validateConfig(
      makeState({
        interior: {
          shelvesCount: 2,
          verticalDivisionsPerShelf: 0,
          drawersCount: 2,
          drawerGapMm: 2,
        },
      }),
      testCatalog
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === "params.interior.drawerGapMm")).toBe(true);
  });

  it("bloquea materiales desconocidos", () => {
    const state = makeState({
      materials: { primaryId: "nope", secondaryId: "mel-oak-18", hardwareId: "kit-drawer" },
    });
    const result = validateConfig(state, testCatalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "UNKNOWN_MATERIAL")).toBe(true);
  });

  it("detecta cajones que exceden la inclinación", () => {
    const state = makeState({
      dimensions: { widthCm: 80, depthCm: 40, heightLeftCm: 60, heightRightCm: 50 },
      interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount: 6, drawerGapMm: 4 },
    });
    const result = validateConfig(state, testCatalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "DRAWER_EXCEEDS_SLOPE")).toBe(true);
  });

  it("el banco exige alturas iguales", () => {
    const state = makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 120, depthCm: 40, heightLeftCm: 50, heightRightCm: 60 },
    });
    const result = validateConfig(state, testCatalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "BENCH_MUST_BE_FLAT")).toBe(true);
  });

  it("valida divisiones verticales por división horizontal dentro de límites y avisa si son estrechas", () => {
    const outside = validateConfig(
      makeState({
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 7, drawersCount: 2, drawerGapMm: 4 },
      }),
      testCatalog
    );
    expect(outside.valid).toBe(false);
    expect(outside.errors.some((e) => e.field === "params.interior.verticalDivisionsPerShelf")).toBe(true);

    const narrow = validateConfig(
      makeState({
        dimensions: { widthCm: 40, depthCm: 40, heightLeftCm: 120, heightRightCm: 120 },
        interior: { shelvesCount: 1, verticalDivisionsPerShelf: 6, drawersCount: 0, drawerGapMm: 4 },
      }),
      testCatalog
    );
    expect(narrow.valid).toBe(true);
    expect(narrow.warnings.some((w) => w.code === "VERTICAL_DIVISIONS_TOO_TIGHT")).toBe(true);
  });

  it("rechaza arquetipos desconocidos", () => {
    const result = validateConfig(makeState({ archetype: "arquetipo_fantasma" }), testCatalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "UNKNOWN_ARCHETYPE" && e.field === "archetype")).toBe(
      true
    );
  });

  it("aplica los límites dinámicos definidos en el arquetipo", () => {
    const catalog = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[0]!,
          limits: {
            ...testCatalog.archetypes[0]!.limits,
            maxWidthCm: 150,
            maxHeightCm: 160,
            maxShelves: 1,
          },
        },
      ],
    };
    const result = validateConfig(makeState(), catalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === "dimensions.widthCm")).toBe(false);
    expect(result.errors.some((e) => e.field === "dimensions.heightLeftCm")).toBe(true);
    expect(result.errors.some((e) => e.field === "params.interior.shelvesCount")).toBe(true);
    expect(result.errors.some((e) => e.field === "dimensions.heightRightCm")).toBe(false);
  });

  it("soporta arquetipos dinámicos con geometría recta", () => {
    const catalog = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[1]!,
          id: "vanity_bench",
          code: "vanity_bench",
          label: "Mueble tocador",
          limits: { ...testCatalog.archetypes[1]!.limits, maxWidthCm: 120 },
        },
      ],
    };
    const state = makeState({
      archetype: "vanity_bench",
      dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      interior: { shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 1, drawerGapMm: 4 },
    });
    expect(validateConfig(state, catalog).valid).toBe(true);

    const unequal = validateConfig(
      { ...state, dimensions: { ...state.dimensions, heightRightCm: 60 } },
      catalog
    );
    expect(unequal.errors.some((e) => e.code === "BENCH_MUST_BE_FLAT")).toBe(true);

    const tooWide = validateConfig(
      { ...state, dimensions: { ...state.dimensions, widthCm: 130 } },
      catalog
    );
    expect(tooWide.errors.some((e) => e.field === "dimensions.widthCm")).toBe(true);
  });

  it("rechaza materiales no permitidos por tipo o color en el arquetipo", () => {
    const typeRestricted = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[0]!,
          allowedMaterialTypeIds: ["textured_melamine"],
        },
      ],
    };
    const typeResult = validateConfig(makeState(), typeRestricted);
    expect(typeResult.valid).toBe(false);
    expect(typeResult.errors.filter((e) => e.code === "MATERIAL_TYPE_NOT_ALLOWED")).toHaveLength(2);

    const colorRestricted = {
      ...testCatalog,
      archetypes: [{ ...testCatalog.archetypes[0]!, allowedColorIds: ["oak"] }],
    };
    const colorResult = validateConfig(makeState(), colorRestricted);
    expect(colorResult.valid).toBe(false);
    expect(
      colorResult.errors.some(
        (e) => e.code === "MATERIAL_COLOR_NOT_ALLOWED" && e.field === "materials.primaryId"
      )
    ).toBe(true);
    expect(
      colorResult.errors.some(
        (e) => e.code === "MATERIAL_COLOR_NOT_ALLOWED" && e.field === "materials.secondaryId"
      )
    ).toBe(false);
  });

  it("rechaza material sin color normalizado cuando el arquetipo restringe colores", () => {
    const legacyCatalog = {
      ...testCatalog,
      materials: [
        {
          ...testCatalog.materials[0]!,
          colorId: undefined,
          colorLabel: undefined,
        },
        testCatalog.materials[1]!,
      ],
      archetypes: [{ ...testCatalog.archetypes[0]!, allowedColorIds: ["oak"] }],
    };
    const result = validateConfig(makeState(), legacyCatalog);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "MATERIAL_COLOR_NOT_ALLOWED")).toBe(true);
  });
});
