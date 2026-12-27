import { describe, expect, it } from "vitest";
import {
  buildBom,
  buildManufacturingSnapshot,
  canonicalJson,
  createDefaultState,
  getDeclaredMenuSteps,
  getWizardSteps,
  solveGeometry,
  validateConfig,
  validateMenuSteps,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

const baseArchetype = testCatalog.archetypes[0]!;

function archetype(
  code: string,
  typeCode: ArchetypeSpec["typeCode"],
  geometry: ArchetypeSpec["geometry"],
  widthCm: number,
  depthCm: number,
  heightCm: number,
  overrides: Partial<ArchetypeSpec> = {}
): ArchetypeSpec {
  return {
    ...baseArchetype,
    id: code,
    code,
    label: code,
    typeCode,
    geometry,
    backPanelRequired: false,
    defaults: {
      ...baseArchetype.defaults,
      widthCm,
      depthCm,
      heightLeftCm: heightCm,
      heightRightCm: heightCm,
      shelvesCount: 2,
      verticalDivisionsPerShelf: 1,
      drawersCount: 1,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
    limits: {
      ...baseArchetype.limits,
      minWidthCm: typeCode === "desk" || typeCode === "corner_cabinet" ? 60 : 30,
      maxWidthCm: 400,
      minDepthCm: 15,
      maxDepthCm: 100,
      minHeightCm: typeCode === "desk" || typeCode === "vanity" ? 60 : 30,
      maxHeightCm: 300,
    },
    allowedMaterialTypeIds: [],
    allowedColorIds: [],
    ...overrides,
  };
}

const layoutArchetypes: ArchetypeSpec[] = [
  archetype("organizer_3x3", "organizer", "box_layout", 90, 35, 90),
  archetype("organizer_4x2", "organizer", "box_layout", 120, 40, 80, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 120,
      depthCm: 40,
      heightLeftCm: 80,
      heightRightCm: 80,
      shelvesCount: 1,
      verticalDivisionsPerShelf: 3,
      drawersCount: 0,
      drawerGapMm: 4,
      defaultDoorMode: "vertical",
      defaultDoorOpening: "left",
    },
  }),
  archetype("nightstand_1", "nightstand", "box_layout", 45, 40, 55, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 45,
      depthCm: 40,
      heightLeftCm: 55,
      heightRightCm: 55,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 1,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("nightstand_2", "nightstand", "box_layout", 50, 42, 58, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 50,
      depthCm: 42,
      heightLeftCm: 58,
      heightRightCm: 58,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 2,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("nightstand_float", "nightstand", "box_layout", 45, 38, 40, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 45,
      depthCm: 38,
      heightLeftCm: 40,
      heightRightCm: 40,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 1,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("dresser_3", "dresser", "box_layout", 100, 45, 80, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 100,
      depthCm: 45,
      heightLeftCm: 80,
      heightRightCm: 80,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 3,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("dresser_5", "dresser", "box_layout", 120, 45, 95, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 120,
      depthCm: 45,
      heightLeftCm: 95,
      heightRightCm: 95,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 5,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("dresser_mirror", "dresser", "box_layout", 100, 45, 95, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 100,
      depthCm: 45,
      heightLeftCm: 95,
      heightRightCm: 95,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 3,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("shoe_bench", "shoe_rack", "box_layout", 90, 38, 95, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 90,
      depthCm: 38,
      heightLeftCm: 95,
      heightRightCm: 95,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 0,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("desk_straight", "desk", "desk", 120, 60, 75, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 120,
      depthCm: 60,
      heightLeftCm: 75,
      heightRightCm: 75,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 0,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("desk_pedestal", "desk", "desk", 140, 70, 75, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 140,
      depthCm: 70,
      heightLeftCm: 75,
      heightRightCm: 75,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 3,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("vanity_mirror", "vanity", "desk", 100, 45, 78, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 100,
      depthCm: 45,
      heightLeftCm: 78,
      heightRightCm: 78,
      shelvesCount: 0,
      verticalDivisionsPerShelf: 0,
      drawersCount: 2,
      drawerGapMm: 4,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
  }),
  archetype("closet_3", "closet", "modular_closet", 240, 60, 240, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 240,
      depthCm: 60,
      heightLeftCm: 240,
      heightRightCm: 240,
      shelvesCount: 3,
      verticalDivisionsPerShelf: 1,
      drawersCount: 3,
      drawerGapMm: 4,
      defaultDoorMode: "vertical",
      defaultDoorOpening: "left",
    },
  }),
  archetype("corner_l", "corner_cabinet", "corner_cabinet", 160, 60, 85, {
    defaults: {
      ...baseArchetype.defaults,
      widthCm: 160,
      depthCm: 60,
      heightLeftCm: 85,
      heightRightCm: 85,
      shelvesCount: 2,
      verticalDivisionsPerShelf: 1,
      drawersCount: 0,
      drawerGapMm: 4,
      defaultDoorMode: "horizontal",
      defaultDoorOpening: "left",
    },
  }),
];

const layoutCatalog: Catalog = {
  ...testCatalog,
  archetypes: [...testCatalog.archetypes, ...layoutArchetypes],
  hardware: [
    ...testCatalog.hardware,
    {
      id: "hinge-standard",
      label: "Bisagra",
      colorHex: "#8E8E8F",
      unitPriceCents: 240,
      weightKg: 0.08,
      category: "hinge",
      uom: "unit",
    },
    {
      id: "handle-bar-128",
      label: "Tirador",
      colorHex: "#3A3D42",
      unitPriceCents: 480,
      weightKg: 0.09,
      category: "handle",
      uom: "unit",
    },
    {
      id: "rod-chrome",
      label: "Barra",
      colorHex: "#BFC3C8",
      unitPriceCents: 850,
      weightKg: 0.6,
      category: "rod",
      uom: "m",
    },
    {
      id: "rod-support",
      label: "Soporte barra",
      colorHex: "#8E8E8F",
      unitPriceCents: 320,
      weightKg: 0.11,
      category: "rod_support",
      uom: "unit",
    },
    {
      id: "leg-15",
      label: "Pata",
      colorHex: "#6C5B4B",
      unitPriceCents: 390,
      weightKg: 0.18,
      category: "leg",
      uom: "unit",
    },
    {
      id: "grommet-60",
      label: "Pasacables",
      colorHex: "#3A3D42",
      unitPriceCents: 180,
      weightKg: 0.03,
      category: "grommet",
      uom: "unit",
    },
    {
      id: "slide-door-kit",
      label: "Kit corredera",
      colorHex: "#8E8E8F",
      unitPriceCents: 1800,
      weightKg: 0.75,
      category: "slide",
      uom: "unit",
    },
    {
      id: "wall-fixing-kit",
      label: "Fijación pared",
      colorHex: "#8E8E8F",
      unitPriceCents: 220,
      weightKg: 0.07,
      category: "wall_fixing",
      uom: "unit",
    },
  ],
};

function stateFor(code: string): ConfiguratorState {
  return createDefaultState(layoutCatalog, code);
}

describe("tipos modulares, accesorios y fabricación (FIX-033 a FIX-038)", () => {
  it("valida todos los tipos nuevos y produce geometría, BOM y snapshot deterministas", () => {
    for (const code of [
      "organizer_3x3",
      "nightstand_1",
      "dresser_3",
      "shoe_bench",
      "desk_straight",
      "vanity_mirror",
      "closet_3",
      "corner_l",
    ]) {
      const state = stateFor(code);
      const validation = validateConfig(state, layoutCatalog);
      expect(validation.valid, `${code}: ${JSON.stringify(validation.errors)}`).toBe(true);
      const modelA = solveGeometry(state, layoutCatalog);
      const modelB = solveGeometry(state, layoutCatalog);
      expect(canonicalJson(modelA)).toBe(canonicalJson(modelB));
      expect(modelA.panels.length).toBeGreaterThan(0);
      const bom = buildBom(modelA, layoutCatalog, state);
      expect(bom.totals.totalCents).toBeGreaterThan(0);
      const snapshotA = buildManufacturingSnapshot(state, layoutCatalog);
      const snapshotB = buildManufacturingSnapshot(state, layoutCatalog);
      expect(canonicalJson(snapshotA)).toBe(canonicalJson(snapshotB));
      expect(snapshotA.pieces.length).toBe(modelA.panels.length);
    }
  });

  it("los menús semilla de los tipos nuevos respetan el contrato de campos", () => {
    for (const typeCode of [
      "organizer",
      "nightstand",
      "dresser",
      "shoe_rack",
      "desk",
      "vanity",
      "closet",
      "corner_cabinet",
    ] as const) {
      const steps = getDeclaredMenuSteps(typeCode);
      expect(steps.length).toBeGreaterThanOrEqual(5);
      expect(validateMenuSteps(typeCode, steps)).toEqual([]);
    }
  });

  it("incluye barras, soportes, correderas y accesorios en BOM y snapshot", () => {
    const closet = stateFor("closet_3");
    const closetModel = solveGeometry(closet, layoutCatalog);
    expect(closetModel.hardwarePlacements.some((p) => p.role === "rod" && p.unit === "m")).toBe(true);
    expect(closetModel.accessories.some((p) => p.role === "rod")).toBe(true);
    const closetBom = buildBom(closetModel, layoutCatalog, closet);
    expect(closetBom.hardware.some((line) => line.hardwareId === "rod-chrome" && line.uom === "m")).toBe(true);
    expect(closetBom.totals.hardwareCostCents).toBeGreaterThan(0);
    const closetSnapshot = buildManufacturingSnapshot(closet, layoutCatalog);
    expect(closetSnapshot.accessories.some((item) => item.hardwareCode === "rod-chrome")).toBe(true);
    expect(
      closetSnapshot.components.some(
        (component) => component.kind === "hardware" && component.code === "rod-chrome" && component.uom === "m"
      )
    ).toBe(true);

    const desk = stateFor("desk_pedestal");
    const deskModel = solveGeometry(desk, layoutCatalog);
    expect(deskModel.panels.some((panel) => panel.role === "pedestal_side")).toBe(true);
    expect(deskModel.panels.some((panel) => panel.role === "modesty_panel")).toBe(true);
    expect(deskModel.panels.some((panel) => panel.label === "Repisa superior")).toBe(false);
    expect(deskModel.hardwarePlacements.some((p) => p.role === "grommet")).toBe(true);
    expect(deskModel.hardwarePlacements.some((p) => p.role === "drawer_slide")).toBe(true);
    const deskSnapshot = buildManufacturingSnapshot(desk, layoutCatalog);
    expect(deskSnapshot.components.some((c) => c.kind === "hardware" && c.code === "grommet-60")).toBe(true);
    expect(deskSnapshot.costs.hardwareCostCents).toBeGreaterThan(0);

    const deskShelfOption = {
      ...stateFor("desk_straight"),
      params: {
        ...stateFor("desk_straight").params,
        interior: {
          ...(stateFor("desk_straight").params as { interior: Record<string, unknown> }).interior,
          shelvesCount: 1,
          modestyPanelEnabled: true,
        },
      },
    } as unknown as ConfiguratorState;
    const deskShelfModel = solveGeometry(deskShelfOption, layoutCatalog);
    expect(deskShelfModel.panels.some((panel) => panel.label === "Repisa superior")).toBe(false);
    expect(deskShelfModel.panels.some((panel) => panel.role === "modesty_panel")).toBe(true);

    const vanityState = stateFor("vanity_mirror");
    const vanityModel = solveGeometry(vanityState, layoutCatalog);
    expect(vanityModel.panels.some((panel) => panel.role === "modesty_panel")).toBe(true);
    expect(vanityModel.panels.some((panel) => panel.role === "pedestal_side")).toBe(true);
  });

  it("añade legs, wall fixings y herrajes de puertas corredizas o batientes", () => {
    const legState = makeState({
      archetype: "dresser_3",
      type: "dresser",
    });
    void legState;
    const dresser = stateFor("dresser_mirror");
    const dresserModel = solveGeometry(dresser, layoutCatalog);
    expect(dresserModel.panels.some((panel) => panel.role === "mirror")).toBe(true);
    expect(dresserModel.hardwarePlacements.some((p) => p.role === "leg")).toBe(true);
    expect(dresserModel.hardwarePlacements.some((p) => p.role === "drawer_slide")).toBe(true);
    expect(dresserModel.hardwarePlacements.some((p) => p.role === "handle")).toBe(true);

    const floatState = stateFor("nightstand_float");
    const floatModel = solveGeometry(floatState, layoutCatalog);
    expect(floatModel.hardwarePlacements.some((p) => p.role === "wall_fixing")).toBe(true);
    expect(floatModel.hardwarePlacements.some((p) => p.role === "leg")).toBe(false);

    const slidingState = stateFor("organizer_4x2");
    const slidingModel = solveGeometry(slidingState, layoutCatalog);
    expect(slidingModel.hardwarePlacements.some((p) => p.role === "door_hinge")).toBe(true);
    expect(slidingModel.hardwarePlacements.some((p) => p.role === "handle")).toBe(true);
  });

  it("valida bahías de closet, hueco de piernas/cajonera y rangos de esquinero", () => {
    const closet = stateFor("closet_3");
    const oversized = {
      ...closet,
      params: {
        ...closet.params,
        bays: (closet.params as { bays: Array<{ id: string; widthCm: number; modules: string[] }> }).bays.map(
          (bay) => ({ ...bay, widthCm: 130 })
        ),
      },
    } as ConfiguratorState;
    const closetIssues = validateConfig(oversized, layoutCatalog);
    expect(closetIssues.errors.some((issue) => issue.code === "CLOSET_BAYS_SUM_EXCEEDS_WIDTH")).toBe(true);

    const desk = stateFor("desk_pedestal");
    const narrowDesk = {
      ...desk,
      dimensions: { ...desk.dimensions, widthCm: 70 },
    } as ConfiguratorState;
    const deskIssues = validateConfig(narrowDesk, layoutCatalog);
    expect(deskIssues.errors.some((issue) => issue.code === "DESK_TOO_NARROW_FOR_PEDESTAL")).toBe(true);

    const lowKnee = {
      ...desk,
      params: {
        ...desk.params,
        interior: {
          ...(desk.params as { interior: Record<string, unknown> }).interior,
          kneeSpaceHeightCm: 40,
        },
      },
    } as unknown as ConfiguratorState;
    expect(validateConfig(lowKnee, layoutCatalog).errors.some((issue) => issue.code === "KNEE_SPACE_TOO_LOW")).toBe(true);

    const corner = stateFor("corner_l");
    const badCorner = {
      ...corner,
      dimensions: {
        ...corner.dimensions,
        runACm: 160,
        runBCm: 160,
        depthACm: 60,
        depthBCm: 60,
        angleDeg: 20,
      },
    } as ConfiguratorState;
    const cornerIssues = validateConfig(badCorner, layoutCatalog);
    expect(cornerIssues.errors.some((issue) => issue.code === "CORNER_ANGLE_INVALID")).toBe(true);
  });

  it("valida el respaldo en todos los tipos, con patas y en escritorios/peinadoras", () => {
    for (const item of layoutArchetypes) {
      const base = createDefaultState(layoutCatalog, item.id);
      const withBack = {
        ...base,
        params: {
          ...base.params,
          backPanel: {
            enabled: true,
            materialId: item.defaultBackPanelMaterialId ?? base.materials.primaryId,
            thicknessMode: "custom" as const,
            thicknessMm: 3,
          },
        },
      } as ConfiguratorState;
      const validation = validateConfig(withBack, layoutCatalog);
      expect(validation.valid, `${item.code}: ${JSON.stringify(validation.errors)}`).toBe(true);
      const model = solveGeometry(withBack, layoutCatalog);
      const backs = model.panels.filter((panel) => panel.role === "back_panel");
      expect(backs.length, item.code).toBe(item.typeCode === "corner_cabinet" ? 2 : 1);
      for (const back of backs) {
        expect(back.flat.widthMm).toBeGreaterThan(0);
        expect(back.flat.heightMm).toBeGreaterThan(0);
        expect(back.positionMm.y - back.sizeMm.y / 2).toBeGreaterThanOrEqual(0);
      }
      const bom = buildBom(model, layoutCatalog, withBack);
      for (const back of backs) {
        expect(bom.pieces.some((piece) => piece.id === back.id)).toBe(true);
      }
      const snapshot = buildManufacturingSnapshot(withBack, layoutCatalog);
      expect(snapshot.pieces.some((piece) => piece.label === "Respaldo")).toBe(true);
    }

    const dresserBack = solveGeometry(
      {
        ...createDefaultState(layoutCatalog, "dresser_3"),
        params: {
          ...createDefaultState(layoutCatalog, "dresser_3").params,
          backPanel: {
            enabled: true,
            materialId: "mel-white-18",
            thicknessMode: "same",
            thicknessMm: 3,
          },
        },
      } as ConfiguratorState,
      layoutCatalog
    ).panels.find((panel) => panel.role === "back_panel")!;
    // Cómoda con patas: el respaldo arranca por encima del zócalo de patas.
    expect(dresserBack.positionMm.y).toBeGreaterThan(200);

    const desk = createDefaultState(layoutCatalog, "desk_straight");
    const deskModel = solveGeometry(
      {
        ...desk,
        params: {
          ...desk.params,
          backPanel: {
            enabled: true,
            materialId: "mel-white-18",
            thicknessMode: "custom",
            thicknessMm: 3,
          },
        },
      } as ConfiguratorState,
      layoutCatalog
    );
    const deskBack = deskModel.panels.find((panel) => panel.role === "back_panel")!;
    expect(deskBack.label).toBe("Respaldo");
    expect(deskBack.positionMm.y).toBeGreaterThan(300);

    const vanity = createDefaultState(layoutCatalog, "vanity_mirror");
    const vanityModel = solveGeometry(
      {
        ...vanity,
        params: {
          ...vanity.params,
          backPanel: {
            enabled: true,
            materialId: "mel-white-18",
            thicknessMode: "custom",
            thicknessMm: 3,
          },
        },
      } as ConfiguratorState,
      layoutCatalog
    );
    expect(vanityModel.panels.some((panel) => panel.role === "back_panel")).toBe(true);
  });

  it("deriva correctamente parámetros del modelo según el código del arquetipo", () => {
    const organizer4x2 = createDefaultState(layoutCatalog, "organizer_4x2");
    const organizerInterior = organizer4x2.params.interior as {
      columnsCount: number;
      rowsCount: number;
      cubbiesCount: number;
    };
    expect(organizerInterior.columnsCount).toBe(4);
    expect(organizerInterior.rowsCount).toBe(2);
    expect(organizerInterior.cubbiesCount).toBe(8);

    const nightstand2 = createDefaultState(layoutCatalog, "nightstand_2");
    expect((nightstand2.params.interior as { nicheEnabled: boolean }).nicheEnabled).toBe(true);
    expect(nightstand2.params.doors.mode).toBe("none");

    const dresser5 = createDefaultState(layoutCatalog, "dresser_5");
    const dresserInterior = dresser5.params.interior as {
      columnsCount: number;
      drawersPerColumn: number;
    };
    expect(dresserInterior.columnsCount).toBe(2);
    expect(dresserInterior.drawersPerColumn).toBe(3);
  });

  it("expone el menú dinámico de los nuevos tipos con wizard y pasos condicionales", () => {
    const desk = stateFor("desk_straight");
    const steps = getWizardSteps(desk, { catalog: layoutCatalog });
    expect(steps.map((step) => step.id)).toContain("dimensiones");
    expect(steps.map((step) => step.id)).toContain("resumen");
    const interior = steps.find((step) => step.id === "interior")!;
    expect(interior.fields.some((field) => field.key === "params.interior.supportType")).toBe(true);
  });
});
