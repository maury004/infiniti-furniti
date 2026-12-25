import { describe, expect, it } from "vitest";
import { buildBom } from "../bom";
import { solveGeometry } from "../geometry";
import { makeState, testCatalog } from "./fixtures";

describe("BOM, peso y precio", () => {
  const flatState = () =>
    makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 100, heightRightCm: 100 },
      interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    });

  it("calcula costos y peso con casos conocidos", () => {
    const state = flatState();
    const bom = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    expect(bom.panelCount).toBe(4);
    expect(bom.totals.materialCostCents).toBe(4880);
    expect(bom.totals.edgeBandingCostCents).toBe(2341);
    expect(bom.totals.hardwareCostCents).toBe(0);
    expect(bom.totals.subtotalCents).toBe(7221);
    expect(bom.totals.marginCents).toBe(1444);
    expect(bom.totals.totalCents).toBe(8665);
    expect(bom.totals.currency).toBe("EUR");
    expect(bom.totals.weightKg).toBe(19.55);
    expect(bom.totalAreaM2).toBe(1.586);
  });

  it("añade un kit de herraje por cada cajón dividido en columnas", () => {
    const state = makeState();
    const bom = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    expect(bom.hardware).toHaveLength(1);
    expect(bom.hardware[0]?.qty).toBe(2);
    expect(bom.totals.hardwareCostCents).toBe(5000);
    expect(bom.weightKg).toBeGreaterThan(19.55);

    const dividedState = makeState({
      interior: {
        shelvesCount: 2,
        verticalDivisionsPerShelf: 2,
        drawersCount: 2,
        drawerGapMm: 4,
      },
    });
    const divided = buildBom(solveGeometry(dividedState, testCatalog), testCatalog, dividedState);
    expect(divided.hardware[0]?.qty).toBe(6);
    expect(divided.totals.hardwareCostCents).toBe(15000);
  });

  it("incluye las puertas en el BOM con el tablero secundario", () => {
    const baseState = makeState({
      interior: { shelvesCount: 2, verticalDivisionsPerShelf: 1, drawersCount: 2, drawerGapMm: 4 },
    });
    const base = buildBom(solveGeometry(baseState, testCatalog), testCatalog, baseState);
    const withDoorsState = makeState({
      doors: { mode: "horizontal", opening: "left" },
      interior: { shelvesCount: 2, verticalDivisionsPerShelf: 1, drawersCount: 2, drawerGapMm: 4 },
    });
    const withDoors = buildBom(
      solveGeometry(withDoorsState, testCatalog),
      testCatalog,
      withDoorsState
    );
    expect(withDoors.panelCount).toBe(base.panelCount + 2);
    const doorPieces = withDoors.pieces.filter((piece) => piece.label.startsWith("Puerta"));
    expect(doorPieces).toHaveLength(2);
    expect(doorPieces.every((piece) => piece.materialId === "mel-oak-18")).toBe(true);
    expect(withDoors.totals.materialCostCents).toBeGreaterThan(base.totals.materialCostCents);
  });

  it("es determinista", () => {
    const state = makeState();
    const a = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    const b = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    expect(a).toEqual(b);
  });

  it("aplica el precio del canto por tipo y propaga el canto por defecto a las piezas", () => {
    const state = flatState();
    const model = solveGeometry(state, testCatalog);
    const catalog = {
      ...testCatalog,
      materials: [
        { ...testCatalog.materials[0]!, defaultEdgeBandId: "pvc-white-22" },
        { ...testCatalog.materials[1]!, defaultEdgeBandId: "abs-graphite-22" },
      ],
    };
    const bom = buildBom(model, catalog, state);
    // Primario: 6,564 m a 250 ¢/m = 1641; secundario (cubierta): 2,800 m a 500 ¢/m = 1400.
    expect(bom.totals.edgeBandingCostCents).toBe(1641 + 1400);
    expect(bom.pieces.find((p) => p.id.endsWith("-side-l"))?.edgeBandId).toBe("pvc-white-22");
    expect(bom.pieces.find((p) => p.id.endsWith("-top"))?.edgeBandId).toBe("abs-graphite-22");
  });

  it("usa el precio global de canto si el material no tiene tipo asignado", () => {
    const state = flatState();
    const model = solveGeometry(state, testCatalog);
    const catalog = { ...testCatalog, edgeBands: [] };
    const bom = buildBom(model, catalog, state);
    expect(bom.totals.edgeBandingCostCents).toBe(2341);
  });

  it("suma fee de fabricación (operaciones + fee fijo) antes del margen", () => {
    const state = flatState();
    const catalog = {
      ...testCatalog,
      materialTypes: [
        {
          id: "melamine",
          code: "melamine",
          label: "Melamina",
          operationDurationMinutes: 30,
          costPerHourCents: 1200,
        },
      ],
      pricing: {
        ...testCatalog.pricing,
        assemblyDurationMinutes: 45,
        assemblyCostPerHourCents: 1500,
        finishingDurationMinutes: 30,
        finishingCostPerHourCents: 1300,
      },
      archetypes: testCatalog.archetypes.map((archetype) =>
        archetype.code === "custom_bench"
          ? { ...archetype, fabricationFeeFixedCents: 1000 }
          : archetype
      ),
    };
    const bom = buildBom(solveGeometry(state, catalog), catalog, state);
    expect(bom.totals.subtotalCents).toBe(7221);
    expect(bom.totals.fabricationOperationsCents).toBe(600 + 1125 + 650);
    expect(bom.totals.fabricationFeeFixedCents).toBe(1000);
    expect(bom.totals.fabricationFeeCents).toBe(3375);
    expect(bom.totals.costTotalCents).toBe(10596);
    expect(bom.totals.marginCents).toBe(2119);
    expect(bom.totals.totalCents).toBe(12715);
    expect(bom.fabricationOperations.map((op) => op.code)).toEqual([
      "material_type:melamine",
      "assembly",
      "finishing",
    ]);
    expect(bom.fabricationOperations.map((op) => op.costCents)).toEqual([600, 1125, 650]);
  });

  it("desglosa operaciones por tipo de material con tarifas y duraciones distintas", () => {
    const state = flatState();
    const catalog = {
      ...testCatalog,
      materials: [
        {
          ...testCatalog.materials[0]!,
          type: "mdf_lacquered",
          typeLabel: "MDF lacado",
        },
        {
          ...testCatalog.materials[1]!,
          type: "plywood",
          typeLabel: "Contrachapado",
        },
      ],
      materialTypes: [
        {
          id: "mdf_lacquered",
          code: "mdf_lacquered",
          label: "MDF lacado",
          operationDurationMinutes: 35,
          costPerHourCents: 1400,
        },
        {
          id: "plywood",
          code: "plywood",
          label: "Contrachapado",
          operationDurationMinutes: 40,
          costPerHourCents: 1600,
        },
      ],
      pricing: {
        ...testCatalog.pricing,
        assemblyDurationMinutes: 45,
        assemblyCostPerHourCents: 1500,
        finishingDurationMinutes: 30,
        finishingCostPerHourCents: 1300,
      },
      archetypes: testCatalog.archetypes.map((archetype) =>
        archetype.code === "custom_bench"
          ? { ...archetype, fabricationFeeFixedCents: 1000 }
          : archetype
      ),
    };
    const bom = buildBom(solveGeometry(state, catalog), catalog, state);
    expect(bom.fabricationOperations.map((op) => op.code)).toEqual([
      "material_type:mdf_lacquered",
      "material_type:plywood",
      "assembly",
      "finishing",
    ]);
    expect(bom.fabricationOperations.map((op) => op.costCents)).toEqual([
      817, 1067, 1125, 650,
    ]);
    expect(bom.totals.fabricationOperationsCents).toBe(3659);
    expect(bom.totals.fabricationFeeFixedCents).toBe(1000);
    expect(bom.totals.fabricationFeeCents).toBe(4659);
  });
});
