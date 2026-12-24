import { describe, expect, it } from "vitest";
import { makeState, testCatalog } from "./fixtures";
import {
  ManufacturingSnapshotError,
  buildManufacturingSnapshot,
  canonicalJson,
  describeManufacturingConfiguration,
} from "../manufacturing";

describe("snapshot de fabricación", () => {
  it("es determinista y produce el mismo JSON canónico con el mismo estado y catálogo", () => {
    const state = makeState();
    const first = buildManufacturingSnapshot(state, testCatalog);
    const second = buildManufacturingSnapshot(state, testCatalog);
    expect(canonicalJson(first)).toBe(canonicalJson(second));
    expect(first.schemaVersion).toBe("1.0.0");
    expect(first.catalogVersion).toBe("test-1");
    expect(first.displayName).toBe(describeManufacturingConfiguration(state, testCatalog));
  });

  it("incluye materiales, componentes por UoM, piezas y la operación de acabado", () => {
    const snapshot = buildManufacturingSnapshot(makeState(), testCatalog);
    expect(snapshot.materials.map((material) => material.code)).toEqual(["mel-oak-18", "mel-white-18"]);
    expect(snapshot.materialTypeIds).toEqual(["melamine"]);
    expect(snapshot.pieces.length).toBeGreaterThan(0);

    const materials = snapshot.components.filter((component) => component.kind === "material");
    expect(materials.map((component) => component.code)).toEqual(["mel-oak-18", "mel-white-18"]);
    for (const component of materials) {
      expect(component.uom).toBe("m2");
      expect(component.quantity).toBeGreaterThan(0);
    }

    const edgeBands = snapshot.components.filter((component) => component.kind === "edgeBand");
    expect(edgeBands.length).toBeGreaterThan(0);
    for (const component of edgeBands) {
      expect(component.uom).toBe("m");
      expect(component.quantity).toBeGreaterThan(0);
    }

    const hardware = snapshot.components.filter((component) => component.kind === "hardware");
    expect(hardware).toEqual([
      {
        kind: "hardware",
        code: "kit-drawer",
        label: "Kit de cajón premium",
        uom: "unit",
        quantity: 2,
      },
    ]);
    expect(snapshot.needsFinishing).toBe(true);
    expect(snapshot.totals.panelCount).toBe(snapshot.pieces.length);
    expect(snapshot.totals.freshBoardCount).toBeGreaterThan(0);
    expect(snapshot.cutPlan.sheets.length).toBe(snapshot.totals.boardCount);
    expect(snapshot.pieces.every((piece) => piece.edgeLengthMm >= 0)).toBe(true);
  });

  it("rechaza un estado cuyas piezas no caben en ningún tablero disponible", () => {
    const smallCatalog = {
      ...testCatalog,
      pricing: {
        ...testCatalog.pricing,
        defaultBoardWidthMm: 100,
        defaultBoardHeightMm: 100,
      },
      materials: testCatalog.materials.map((material) => ({
        ...material,
        boardWidthMm: 100,
        boardHeightMm: 100,
        boardSizes: [
          {
            id: "tiny",
            code: "tiny",
            label: "Diminuto",
            widthMm: 100,
            heightMm: 100,
          },
        ],
      })),
    };
    expect(() => buildManufacturingSnapshot(makeState(), smallCatalog)).toThrow(ManufacturingSnapshotError);
  });

  it("incluye el desglose de costos de fabricación en el snapshot determinista", () => {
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
        {
          id: "textured_melamine",
          code: "textured_melamine",
          label: "Melamina texturizada",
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
        archetype.code === "under_stairs_cabinet"
          ? { ...archetype, fabricationFeeFixedCents: 1000 }
          : archetype
      ),
    };
    const first = buildManufacturingSnapshot(makeState(), catalog);
    const second = buildManufacturingSnapshot(makeState(), catalog);
    expect(canonicalJson(first)).toBe(canonicalJson(second));
    expect(first.costs.fabricationOperationsCents).toBe(600 + 1125 + 650);
    expect(first.costs.fabricationFeeFixedCents).toBe(1000);
    expect(first.costs.fabricationFeeCents).toBe(3375);
    expect(first.costs.costTotalCents).toBe(
      first.costs.materialsSubtotalCents + first.costs.fabricationFeeCents
    );
    expect(first.costs.marginCents).toBe(
      Math.round((first.costs.costTotalCents * catalog.pricing.marginPct) / 100)
    );
    expect(first.costs.totalCents).toBe(first.costs.costTotalCents + first.costs.marginCents);
    expect(first.costs.operations.map((operation) => operation.code)).toEqual([
      "material_type:melamine",
      "assembly",
      "finishing",
    ]);
    expect(first.costs.operations.map((operation) => operation.costCents)).toEqual([
      600, 1125, 650,
    ]);
  });

  it("normaliza las claves y omite propiedades indefinidas al canonicalizar", () => {
    const value = { b: 1, a: { d: undefined, c: [2, { z: true, y: "ok" }] } };
    expect(canonicalJson(value)).toBe('{"a":{"c":[2,{"y":"ok","z":true}]},"b":1}');
  });
});
