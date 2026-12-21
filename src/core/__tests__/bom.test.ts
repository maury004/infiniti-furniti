import { describe, expect, it } from "vitest";
import { buildBom } from "../bom";
import { solveGeometry } from "../geometry";
import { makeState, testCatalog } from "./fixtures";

describe("BOM, peso y precio", () => {
  const flatState = () =>
    makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 100, heightRightCm: 100 },
      interior: { shelvesCount: 0, drawersCount: 0, drawerGapMm: 4 },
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

  it("añade herrajes por cajón y su peso", () => {
    const state = makeState();
    const bom = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    expect(bom.hardware).toHaveLength(1);
    expect(bom.hardware[0]?.qty).toBe(2);
    expect(bom.totals.hardwareCostCents).toBe(5000);
    expect(bom.weightKg).toBeGreaterThan(19.55);
  });

  it("es determinista", () => {
    const state = makeState();
    const a = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    const b = buildBom(solveGeometry(state, testCatalog), testCatalog, state);
    expect(a).toEqual(b);
  });
});
