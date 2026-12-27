import { describe, expect, it } from "vitest";
import {
  buildBom,
  createDefaultState,
  solveGeometry,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

const organizerArchetype: ArchetypeSpec = {
  ...testCatalog.archetypes[0]!,
  id: "organizer_3x3",
  code: "organizer_3x3",
  label: "Organizador 3x3",
  description: "",
  icon: "▦",
  typeCode: "organizer",
  geometry: "box_layout",
  backPanelRequired: false,
  defaults: {
    ...testCatalog.archetypes[0]!.defaults,
    widthCm: 90,
    depthCm: 35,
    heightLeftCm: 90,
    heightRightCm: 90,
    shelvesCount: 2,
    verticalDivisionsPerShelf: 1,
    drawersCount: 0,
    drawerGapMm: 4,
    defaultDoorMode: "none",
    defaultDoorOpening: "left",
  },
};

const lightingCatalog: Catalog = {
  ...testCatalog,
  archetypes: [...testCatalog.archetypes, organizerArchetype],
  hardware: [
    ...testCatalog.hardware,
    {
      id: "led-light-kit",
      label: "Kit de luz LED interior",
      colorHex: "#FFD166",
      unitPriceCents: 450,
      weightKg: 0.15,
      category: "lighting",
      uom: "unit",
    },
  ],
};

describe("luces LED como insumo adicional", () => {
  it("añade el kit de luz al BOM y al costo solo cuando está activado", () => {
    const state = createDefaultState(lightingCatalog, "organizer_3x3");
    const offModel = solveGeometry(state, lightingCatalog);
    const offBom = buildBom(offModel, lightingCatalog, state);
    expect(
      offModel.hardwarePlacements.some((p) => p.hardwareId === "led-light-kit")
    ).toBe(false);
    expect(offBom.hardware.some((line) => line.hardwareId === "led-light-kit")).toBe(false);

    const onState = {
      ...state,
      params: {
        ...state.params,
        interior: { ...state.params.interior, lightEnabled: true },
      },
    } as ConfiguratorState;
    const onModel = solveGeometry(onState, lightingCatalog);
    const onBom = buildBom(onModel, lightingCatalog, onState);
    const placement = onModel.hardwarePlacements.find(
      (p) => p.hardwareId === "led-light-kit"
    );
    expect(placement?.quantity).toBe(1);
    const line = onBom.hardware.find((item) => item.hardwareId === "led-light-kit");
    expect(line?.qty).toBe(1);
    expect(line?.totalCents).toBe(450);
    expect(onBom.weightKg).toBeGreaterThan(offBom.weightKg);
    expect(onBom.totals.costTotalCents).toBeGreaterThan(offBom.totals.costTotalCents);
  });

  it("el fee fijo global ignora el fee legado del arquetipo y se puede activar en pricing", () => {
    const base = makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 100, heightRightCm: 100 },
      interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    });
    const archetypeFeeCatalog: Catalog = {
      ...testCatalog,
      pricing: { ...testCatalog.pricing, fabricationFeeFixedCents: 0 },
      archetypes: testCatalog.archetypes.map((item) =>
        item.code === "custom_bench" ? { ...item, fabricationFeeFixedCents: 1000 } : item
      ),
    };
    const ignored = buildBom(
      solveGeometry(base, archetypeFeeCatalog),
      archetypeFeeCatalog,
      base
    );
    expect(ignored.breakdown.fabricationFeeFixedCents).toBe(0);

    const globalFeeCatalog: Catalog = {
      ...archetypeFeeCatalog,
      pricing: { ...archetypeFeeCatalog.pricing, fabricationFeeFixedCents: 500 },
    };
    const applied = buildBom(
      solveGeometry(base, globalFeeCatalog),
      globalFeeCatalog,
      base
    );
    expect(applied.breakdown.fabricationFeeFixedCents).toBe(500);
    expect(applied.breakdown.fabricationFeeCents).toBe(
      applied.breakdown.fabricationOperationsCents + 500
    );
  });
});
