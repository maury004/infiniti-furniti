import { describe, expect, it } from "vitest";
import { optimizeCutList, type BoardStock, type CutPiece, type NestingOptions } from "../nesting";

const baseOpts: NestingOptions = {
  kerfMm: 4,
  minRemnantWidthMm: 150,
  minRemnantHeightMm: 150,
  defaultBoardWidthMm: 2400,
  defaultBoardHeightMm: 3050,
};

function piece(overrides: Partial<CutPiece> = {}): CutPiece {
  return {
    id: "p1",
    label: "Pieza",
    materialId: "mel-white-18",
    thicknessMm: 18,
    widthMm: 400,
    heightMm: 300,
    grain: "vertical",
    ...overrides,
  };
}

describe("optimización de cortes", () => {
  it("agrupa por material y espesor en tableros separados", () => {
    const result = optimizeCutList(
      [
        piece({ id: "a", widthMm: 500, heightMm: 300 }),
        piece({ id: "b", materialId: "mel-oak-18", widthMm: 400, heightMm: 300 }),
      ],
      [],
      baseOpts
    );
    expect(result.sheets).toHaveLength(2);
    expect(new Set(result.sheets.map((s) => s.materialId))).toEqual(new Set(["mel-white-18", "mel-oak-18"]));
  });

  it("respeta la veta bloqueada y permite rotar con allowGrainRotation", () => {
    const narrowBoard: NestingOptions = { ...baseOpts, defaultBoardWidthMm: 1000, defaultBoardHeightMm: 2000 };
    const blocked = optimizeCutList(
      [piece({ widthMm: 1800, heightMm: 900, grain: "vertical" })],
      [],
      narrowBoard
    );
    expect(blocked.unplaced).toHaveLength(1);

    const allowed = optimizeCutList(
      [piece({ widthMm: 1800, heightMm: 900, grain: "vertical", allowGrainRotation: true })],
      [],
      narrowBoard
    );
    expect(allowed.unplaced).toHaveLength(0);
    expect(allowed.sheets[0]?.placements[0]?.rotated).toBe(true);

    const noGrain = optimizeCutList(
      [piece({ widthMm: 1800, heightMm: 900, grain: "none" })],
      [],
      narrowBoard
    );
    expect(noGrain.unplaced).toHaveLength(0);
  });

  it("aplica kerf entre cortes", () => {
    const tightBoard: NestingOptions = { ...baseOpts, defaultBoardWidthMm: 1000, defaultBoardHeightMm: 1000 };
    const pieces = [
      piece({ id: "a", widthMm: 500, heightMm: 500 }),
      piece({ id: "b", widthMm: 500, heightMm: 500 }),
    ];
    const withKerf = optimizeCutList(pieces, [], { ...tightBoard, kerfMm: 10 });
    expect(withKerf.sheets).toHaveLength(2);
    const withoutKerf = optimizeCutList(pieces, [], { ...tightBoard, kerfMm: 0 });
    expect(withoutKerf.sheets).toHaveLength(1);
  });

  it("reutiliza retazos del mismo material antes de abrir tablero", () => {
    const remnants: BoardStock[] = [
      {
        id: "rem-1",
        materialId: "mel-white-18",
        thicknessMm: 18,
        widthMm: 500,
        heightMm: 500,
        isRemnant: true,
      },
    ];
    const result = optimizeCutList([piece({ widthMm: 400, heightMm: 400 })], remnants, baseOpts);
    expect(result.sheets).toHaveLength(1);
    expect(result.sheets[0]?.isRemnant).toBe(true);
    expect(result.sheets[0]?.boardId).toBe("rem-1");
  });

  it("rechaza piezas mayores que el tablero", () => {
    const result = optimizeCutList([piece({ widthMm: 3000, heightMm: 4000, grain: "none", allowGrainRotation: true })], [], baseOpts);
    expect(result.sheets).toHaveLength(0);
    expect(result.unplaced).toHaveLength(1);
  });

  it("es determinista con el mismo lote", () => {
    const pieces = [piece({ id: "b", widthMm: 600 }), piece({ id: "a", widthMm: 600 })];
    expect(JSON.stringify(optimizeCutList(pieces, [], baseOpts))).toBe(
      JSON.stringify(optimizeCutList(pieces, [], baseOpts))
    );
  });
});
