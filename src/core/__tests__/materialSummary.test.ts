import { describe, expect, it } from "vitest";
import {
  buildBom,
  solveGeometry,
  summarizeMaterials,
  type ConfiguratorState,
} from "../index";
import { makeState, testCatalog } from "./fixtures";

function stateWithDrawers(drawersCount: number): ConfiguratorState {
  return makeState({
    archetype: "custom_bench",
    dimensions: { widthCm: 100, depthCm: 40, heightLeftCm: 100, heightRightCm: 100 },
    interior: { shelvesCount: 0, verticalDivisionsPerShelf: 0, drawersCount, drawerGapMm: 4 },
    params: {
      topCompartment: { enabled: false, heightCm: 35 },
      interior: {
        shelvesCount: 0,
        verticalDivisionsPerShelf: 0,
        drawersCount,
        drawerGapMm: 4,
        drawerTypeId: "standard",
      },
    } as ConfiguratorState["params"],
  });
}

describe("resumen de materiales agrupado", () => {
  it("agrupa piezas idénticas sumando cantidad y conserva el total del BOM", () => {
    const state = stateWithDrawers(2);
    const model = solveGeometry(state, testCatalog);
    const bom = buildBom(model, testCatalog, state);
    const summary = summarizeMaterials(model, testCatalog, state);

    expect(summary.totalPieces).toBe(bom.pieces.length);
    expect(summary.pieces.reduce((sum, piece) => sum + piece.quantity, 0)).toBe(
      summary.totalPieces
    );
    expect(summary.pieces.length).toBeLessThan(summary.totalPieces);
    expect(summary.pieces.every((piece) => piece.quantity >= 1)).toBe(true);
    expect(summary.materials.reduce((sum, row) => sum + row.pieceCount, 0)).toBe(
      summary.totalPieces
    );
    // Los dos frentes de cajón son idénticos y quedan resumidos en una línea ×2.
    const identicalFronts = summary.pieces.find(
      (piece) => piece.quantity === 2 && piece.label.toLowerCase().includes("frente")
    );
    expect(identicalFronts).toBeDefined();
    expect(identicalFronts?.materialCode).toBeTruthy();
    expect(summary.totalAreaM2).toBeGreaterThan(0);
  });
});
