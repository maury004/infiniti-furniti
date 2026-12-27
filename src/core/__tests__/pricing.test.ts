import { describe, expect, it } from "vitest";
import {
  buildBom,
  buildPublicQuote,
  canonicalJson,
  PricingConfigSchema,
  sanitizePublicCatalog,
  solveGeometry,
  type Catalog,
  type ConfiguratorState,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

function stateWith(overrides: Parameters<typeof makeState>[0] = {}): ConfiguratorState {
  return makeState({
    archetype: "custom_bench",
    dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 100, heightRightCm: 100 },
    interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    ...overrides,
  });
}

function sheetCatalog(): Catalog {
  return {
    ...testCatalog,
    pricing: {
      ...testCatalog.pricing,
      materialCostMode: "sheet_usage",
      offcutValuePct: 50,
      edgeBandTrimWastePct: 10,
      pricingVersion: "pricing-test-sheet",
    },
    offcuts: [
      {
        id: "retazo-white",
        materialId: "mel-white-18",
        thicknessMm: 18,
        widthMm: 2400,
        heightMm: 3050,
        isRemnant: true,
      },
    ],
  };
}

describe("pricing determinista y separación público/interno (FIX-041 a FIX-046)", () => {
  it("es determinista y el presupuesto público no contiene campos internos", () => {
    const catalog = sheetCatalog();
    const state = stateWith();
    const model = solveGeometry(state, catalog);
    const a = buildBom(model, catalog, state);
    const b = buildBom(model, catalog, state);
    expect(canonicalJson(a.breakdown)).toBe(canonicalJson(b.breakdown));
    expect(a.breakdown.visibility).toBe("internal");
    expect(a.breakdown.pricingVersion).toBe("pricing-test-sheet");
    expect(a.breakdown.materialCostCents).toBe(
      a.breakdown.boardsCostCents + a.breakdown.offcutsCostCents
    );

    const quote = buildPublicQuote(a);
    expect(quote).toMatchObject({
      totalCents: a.breakdown.totalCents,
      currency: catalog.currency,
      taxIncluded: false,
      valid: true,
      pricingVersion: "pricing-test-sheet",
    });
    for (const internal of [
      "materialCostCents",
      "boardsCostCents",
      "edgeBandingCostCents",
      "hardwareCostCents",
      "fabricationFeeCents",
      "operations",
      "marginCents",
      "costTotalCents",
      "breakdown",
      "visibility",
    ]) {
      expect(quote).not.toHaveProperty(internal);
    }
    expect(JSON.stringify(quote)).not.toContain("margin");
    expect(JSON.stringify(quote)).not.toContain("fabrication");
  });

  it("costea tableros nuevos, retazos usados y canto con merma según el plan de corte", () => {
    const catalog = sheetCatalog();
    const state = stateWith();
    const model = solveGeometry(state, catalog);
    const sheet = buildBom(model, catalog, state);
    expect(sheet.breakdown.boards.length).toBeGreaterThan(0);
    expect(sheet.breakdown.offcuts.length).toBeGreaterThan(0);
    expect(sheet.breakdown.offcutsCostCents).toBeGreaterThan(0);
    expect(sheet.breakdown.boardsCostCents).toBeGreaterThan(0);
    expect(sheet.breakdown.edgeBands[0]?.wastePct).toBe(10);
    expect(
      sheet.breakdown.edgeBands.reduce((sum, line) => sum + line.costCents, 0)
    ).toBe(sheet.breakdown.edgeBandingCostCents);

    const netCatalog: Catalog = {
      ...testCatalog,
      pricing: { ...testCatalog.pricing, materialCostMode: "net_area" },
    };
    const net = buildBom(model, netCatalog, state);
    expect(sheet.breakdown.materialCostMode).toBe("sheet_usage");
    expect(net.breakdown.materialCostMode).toBe("net_area");
    expect(sheet.breakdown.materialCostCents).not.toBe(net.breakdown.materialCostCents);
    // Los retazos se valoran al porcentaje configurado.
    const offcutArea = sheet.breakdown.offcuts.reduce((sum, line) => sum + line.areaM2, 0);
    const expectedOffcutCost = Math.round(
      sheet.breakdown.offcuts.reduce((sum, line) => {
        const material = catalog.materials.find((item) => item.id === line.materialId)!;
        return sum + line.areaM2 * material.pricePerM2Cents * 0.5;
      }, 0)
    );
    expect(offcutArea).toBeGreaterThan(0);
    expect(Math.abs(expectedOffcutCost - sheet.breakdown.offcutsCostCents)).toBeLessThanOrEqual(2);
  });

  it("usa metros cuadrados ocupados por tablero en used_area y no cobra el tablero completo", () => {
    expect(PricingConfigSchema.parse({}).materialCostMode).toBe("used_area");
    const usedCatalog: Catalog = {
      ...testCatalog,
      pricing: {
        ...testCatalog.pricing,
        materialCostMode: "used_area",
        pricingVersion: "pricing-used-area",
      },
      offcuts: [],
    };
    const fullCatalog: Catalog = {
      ...usedCatalog,
      pricing: { ...usedCatalog.pricing, materialCostMode: "sheet_usage" },
    };
    const state = stateWith();
    const used = buildBom(solveGeometry(state, usedCatalog), usedCatalog, state);
    const full = buildBom(solveGeometry(state, fullCatalog), fullCatalog, state);
    expect(used.breakdown.materialCostMode).toBe("used_area");
    expect(used.breakdown.offcuts).toHaveLength(0);
    expect(used.breakdown.boards.length).toBeGreaterThan(0);
    expect(used.breakdown.boardsCostCents).toBe(
      used.breakdown.boards.reduce((sum, line) => sum + line.costCents, 0)
    );
    expect(used.breakdown.materialCostCents).toBe(used.breakdown.boardsCostCents);
    for (const line of used.breakdown.boards) {
      const material = usedCatalog.materials.find((item) => item.id === line.materialId)!;
      expect(line.usedAreaM2).toBeDefined();
      expect(line.boardAreaM2).toBeDefined();
      expect(line.areaM2).toBe(line.usedAreaM2);
      expect(line.usedAreaM2!).toBeLessThanOrEqual(line.boardAreaM2!);
      expect(line.costCents).toBeLessThanOrEqual(
        Math.round(line.usedAreaM2! * material.pricePerM2Cents) + 1
      );
    }
    expect(used.breakdown.boardsCostCents).toBeLessThan(full.breakdown.boardsCostCents);
  });

  it("aplica reglas de redondeo half-up y conserva la suma de componentes", () => {
    const catalog: Catalog = {
      ...testCatalog,
      pricing: {
        ...testCatalog.pricing,
        materialCostMode: "net_area",
        roundingRule: "0.90",
        marginPct: 20,
      },
    };
    const state = stateWith();
    const bom = buildBom(solveGeometry(state, catalog), catalog, state);
    expect(bom.breakdown.roundingRule).toBe("0.90");
    expect(bom.breakdown.totalCents % 100).toBe(90);
    expect(bom.breakdown.totalCents).toBe(
      bom.breakdown.costTotalCents + bom.breakdown.marginCents + bom.breakdown.roundingAdjustmentCents
    );
    expect(bom.breakdown.marginCents).toBe(
      Math.round((bom.breakdown.costTotalCents * catalog.pricing.marginPct) / 100)
    );
  });

  it("cambia costo, peso y piezas al cambiar el tipo de cajón y usa sus reglas de puerta", () => {
    const premiumCatalog: Catalog = {
      ...testCatalog,
      hardware: [
        ...testCatalog.hardware,
        {
          id: "kit-drawer-premium",
          label: "Kit premium",
          colorHex: "#2B2B2B",
          unitPriceCents: 3000,
          weightKg: 1.5,
          category: "slide",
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
          id: "hinge-standard",
          label: "Bisagra",
          colorHex: "#8E8E8F",
          unitPriceCents: 240,
          weightKg: 0.08,
          category: "hinge",
          uom: "unit",
        },
      ],
      drawerTypes: [
        {
          id: "standard",
          code: "standard",
          label: "Cajón estándar",
          slideHardwareId: "kit-drawer",
          slideQty: 1,
          handleHardwareId: "handle-bar-128",
          handleQty: 1,
          assemblyDurationMinutes: 5,
          active: true,
        },
        {
          id: "premium",
          code: "premium",
          label: "Cajón premium",
          slideHardwareId: "kit-drawer-premium",
          slideQty: 1,
          handleHardwareId: "handle-bar-128",
          handleQty: 1,
          boxMaterialId: "mel-white-18",
          boxThicknessMm: 12,
          boxHeightMm: 140,
          assemblyDurationMinutes: 15,
          maxWidthCm: 100,
          active: true,
        },
      ],
      doorHardwareRules: [
        {
          id: "hinged_2",
          code: "hinged_2",
          label: "Batiente 2 bisagras",
          style: "hinged",
          minHeightMm: 0,
          maxHeightMm: 2000,
          minWidthMm: 0,
          maxWidthMm: 100000,
          hingeHardwareId: "hinge-standard",
          hingeQty: 2,
          handleHardwareId: "handle-bar-128",
          handleQty: 1,
          railQty: 0,
          rollerQty: 0,
          liftQty: 0,
          assemblyDurationMinutes: 8,
          active: true,
        },
      ],
      pricing: {
        ...testCatalog.pricing,
        materialCostMode: "net_area",
        assemblyCostPerHourCents: 1200,
        fabricationOperations: [],
      } as Catalog["pricing"],
    };
    const stateStandard = stateWith({
      interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 4 },
      params: {
        topCompartment: { enabled: false, heightCm: 35 },
        interior: {
          shelvesCount: 0,
          verticalDivisionsPerShelf: 0,
          drawersCount: 2,
          drawerGapMm: 4,
          drawerTypeId: "standard",
        },
      } as ConfiguratorState["params"],
    });
    const statePremium = {
      ...stateStandard,
      params: {
        ...stateStandard.params,
        interior: { ...(stateStandard.params.interior as object), drawerTypeId: "premium" },
      },
    } as ConfiguratorState;
    const standard = buildBom(solveGeometry(stateStandard, premiumCatalog), premiumCatalog, stateStandard);
    const premium = buildBom(solveGeometry(statePremium, premiumCatalog), premiumCatalog, statePremium);
    expect(standard.breakdown.drawers[0]?.quantity).toBe(2);
    expect(premium.breakdown.drawers[0]?.quantity).toBe(2);
    expect(premium.breakdown.drawers[0]?.boxPieces).toBe(8);
    expect(premium.pieces.length).toBe(standard.pieces.length + 8);
    expect(premium.breakdown.costTotalCents).not.toBe(standard.breakdown.costTotalCents);
    expect(premium.weightKg).toBeGreaterThan(standard.weightKg);
    expect(premium.breakdown.operations.some((op) => op.code === "drawer_assembly")).toBe(true);

    const withDoorsState = stateWith({
      doors: { mode: "horizontal", opening: "left" },
    });
    const withDoors = buildBom(
      solveGeometry(withDoorsState, premiumCatalog),
      premiumCatalog,
      withDoorsState
    );
    expect(withDoors.breakdown.doors[0]?.style).toBe("hinged");
    expect(withDoors.breakdown.doors[0]?.quantity).toBeGreaterThan(0);
    expect(withDoors.hardware.some((line) => line.hardwareId === "hinge-standard")).toBe(true);
    expect(withDoors.breakdown.operations.some((op) => op.code === "door_assembly")).toBe(true);
    expect(withDoors.totals.totalCents).toBeGreaterThan(
      buildBom(solveGeometry(stateWith(), premiumCatalog), premiumCatalog, stateWith()).totals.totalCents
    );
  });

  it("usa plantillas de operaciones internas y las mantiene fuera del catálogo público", () => {
    const catalog: Catalog = {
      ...testCatalog,
      fabricationOperations: [
        {
          id: "cut",
          code: "cut_panels",
          label: "Corte de tableros",
          appliesTo: "per_board",
          minutes: 10,
          costPerHourCents: 1800,
          active: true,
        },
        {
          id: "edge",
          code: "edge_banding",
          label: "Canteado",
          appliesTo: "per_edge_meter",
          minutes: 1,
          costPerHourCents: 1500,
          active: true,
        },
        {
          id: "pack",
          code: "packaging",
          label: "Embalaje",
          appliesTo: "per_order",
          minutes: 5,
          costPerHourCents: 1200,
          active: true,
        },
      ],
      pricing: {
        ...testCatalog.pricing,
        materialCostMode: "sheet_usage",
        pricingVersion: "pricing-ops-1",
      },
    };
    const state = stateWith();
    const bom = buildBom(solveGeometry(state, catalog), catalog, state);
    expect(bom.breakdown.operations.map((op) => op.code)).toEqual([
      "cut_panels",
      "edge_banding",
      "packaging",
    ]);
    expect(bom.breakdown.operations.every((op) => op.costCents > 0)).toBe(true);
    expect(bom.breakdown.fabricationFeeCents).toBe(
      bom.breakdown.fabricationOperationsCents + bom.breakdown.fabricationFeeFixedCents
    );

    const publicCatalog = sanitizePublicCatalog(catalog);
    const serialized = JSON.stringify(publicCatalog);
    for (const internal of [
      "marginPct",
      "edgeBandingPricePerMeterCents",
      "pricePerM2Cents",
      "unitPriceCents",
      "pricePerMeterCents",
      "fabricationFeeFixedCents",
      "fabricationOperations",
      "doorHardwareRules",
      "costPerHourCents",
      "operationDurationMinutes",
    ]) {
      expect(serialized).not.toContain(internal);
    }
    expect(publicCatalog.pricing.pricingVersion).toBe("pricing-ops-1");
  });
});
