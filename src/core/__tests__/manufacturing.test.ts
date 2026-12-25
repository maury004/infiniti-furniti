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

  it("incluye las divisiones verticales por nivel en piezas y componentes del snapshot", () => {
    const withoutDivisions = buildManufacturingSnapshot(
      makeState({
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
      }),
      testCatalog
    );
    const withDivisions = buildManufacturingSnapshot(
      makeState({
        interior: { shelvesCount: 2, verticalDivisionsPerShelf: 2, drawersCount: 0, drawerGapMm: 4 },
      }),
      testCatalog
    );
    expect(withDivisions.interior.verticalDivisionsPerShelf).toBe(2);
    expect(withDivisions.pieces.length).toBe(withoutDivisions.pieces.length + 6);
    const dividerPieces = withDivisions.pieces.filter((piece) =>
      piece.label.startsWith("División vertical")
    );
    expect(dividerPieces.map((piece) => piece.label)).toEqual([
      "División vertical nivel 1 - 1",
      "División vertical nivel 1 - 2",
      "División vertical nivel 2 - 1",
      "División vertical nivel 2 - 2",
      "División vertical nivel 3 - 1",
      "División vertical nivel 3 - 2",
    ]);
    expect(withDivisions.costs.materialCostCents).toBeGreaterThan(
      withoutDivisions.costs.materialCostCents
    );
    expect(withDivisions.costs.edgeBandingCostCents).toBeGreaterThan(
      withoutDivisions.costs.edgeBandingCostCents
    );
    const materialWithout = withoutDivisions.components.find(
      (component) => component.kind === "material" && component.code === "mel-white-18"
    );
    const materialWith = withDivisions.components.find(
      (component) => component.kind === "material" && component.code === "mel-white-18"
    );
    expect(materialWith!.code).toBe(materialWithout!.code);
    const edgeWithout = withoutDivisions.components.find(
      (component) => component.kind === "edgeBand" && component.code === "pvc-white-22"
    );
    const edgeWith = withDivisions.components.find(
      (component) => component.kind === "edgeBand" && component.code === "pvc-white-22"
    );
    expect(edgeWith!.quantity).toBeGreaterThan(edgeWithout!.quantity);
  });

  it("incluye el respaldo en piezas, componentes y costos del snapshot", () => {
    const withoutBack = buildManufacturingSnapshot(makeState(), testCatalog);
    const withBack = buildManufacturingSnapshot(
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
    expect(withBack.pieces.length).toBe(withoutBack.pieces.length + 1);
    const backPiece = withBack.pieces.find((piece) => piece.label === "Respaldo");
    expect(backPiece).toMatchObject({
      materialId: "mel-oak-18",
      materialCode: "mel-oak-18",
      thicknessMm: 3,
      widthMm: 1164,
    });
    expect(backPiece!.edgeLengthMm).toBe(0);
    expect(withBack.costs.materialCostCents).toBeGreaterThan(withoutBack.costs.materialCostCents);
    expect(withBack.totals.weightKg).toBeGreaterThan(withoutBack.totals.weightKg);
  });

  it("normaliza las claves y omite propiedades indefinidas al canonicalizar", () => {
    const value = { b: 1, a: { d: undefined, c: [2, { z: true, y: "ok" }] } };
    expect(canonicalJson(value)).toBe('{"a":{"c":[2,{"y":"ok","z":true}]},"b":1}');
  });
});
