import { describe, expect, it } from "vitest";
import {
  optimizeCutList,
  optimizeFurnitureCuts,
  type BoardStock,
  type CutPiece,
  type NestingOptions,
} from "../nesting";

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

  it("es determinista e independiente del orden de entrada", () => {
    const pieces = [
      piece({ id: "a", widthMm: 900, heightMm: 450, grain: "none" }),
      piece({ id: "b", widthMm: 700, heightMm: 550, grain: "none" }),
      piece({ id: "c", widthMm: 450, heightMm: 600, grain: "none" }),
      piece({ id: "d", widthMm: 350, heightMm: 450, grain: "none" }),
      piece({ id: "e", widthMm: 850, heightMm: 300, grain: "none" }),
    ];
    const forward = optimizeCutList(pieces, [], baseOpts);
    const reverse = optimizeCutList([...pieces].reverse(), [], baseOpts);
    expect(reverse).toEqual(forward);
    expect(forward.summary.sheetCount).toBe(forward.sheets.length);
    expect(forward.summary.unplacedCount).toBe(forward.unplaced.length);
  });

  it("aplica el tamaño de tablero configurado por material", () => {
    const opts: NestingOptions = {
      ...baseOpts,
      boardSizeByMaterial: {
        "mel-white-18": { widthMm: 2400, heightMm: 3050 },
        "mel-oak-18": { widthMm: 1220, heightMm: 2440 },
      },
    };
    const result = optimizeCutList(
      [
        piece({ id: "a", materialId: "mel-white-18", widthMm: 2000, heightMm: 2800, grain: "none" }),
        piece({ id: "b", materialId: "mel-oak-18", widthMm: 1100, heightMm: 2300, grain: "none" }),
      ],
      [],
      opts
    );
    expect(result.unplaced).toHaveLength(0);
    const white = result.sheets.find((s) => s.materialId === "mel-white-18");
    const oak = result.sheets.find((s) => s.materialId === "mel-oak-18");
    expect([white?.boardWidthMm, white?.boardHeightMm]).toEqual([2400, 3050]);
    expect([oak?.boardWidthMm, oak?.boardHeightMm]).toEqual([1220, 2440]);
    expect(white?.placements[0]?.widthMm).toBe(2000);
    expect(oak?.placements[0]?.widthMm).toBe(1100);
  });

  it("optimizeFurnitureCuts toma los tamaños de tablero del catálogo por material", () => {
    const pricing = {
      kerfMm: 4,
      minRemnantWidthMm: 150,
      minRemnantHeightMm: 150,
      defaultBoardWidthMm: 2400,
      defaultBoardHeightMm: 3050,
    };
    const materials = [
      { id: "mel-white-18", boardWidthMm: 2400, boardHeightMm: 3050 },
      { id: "mel-oak-18", boardWidthMm: 1220, boardHeightMm: 2440 },
    ];
    const oakTooBig = optimizeFurnitureCuts(
      [piece({ id: "oak", materialId: "mel-oak-18", widthMm: 1300, heightMm: 2000, grain: "none" })],
      { pricing, materials }
    );
    expect(oakTooBig.sheets).toHaveLength(0);
    expect(oakTooBig.unplaced).toHaveLength(1);

    const whiteFits = optimizeFurnitureCuts(
      [piece({ id: "white", materialId: "mel-white-18", widthMm: 1300, heightMm: 2000, grain: "none" })],
      { pricing, materials }
    );
    expect(whiteFits.unplaced).toHaveLength(0);
    expect(whiteFits.sheets[0]?.boardWidthMm).toBe(2400);
    expect(whiteFits.sheets[0]?.boardHeightMm).toBe(3050);
  });

  it("mejora el fixture de referencia con la evaluación de estrategias", () => {
    // Con la heurística anterior (un único orden y heurística de colocación) este lote
    // necesitaba 3 tableros de 1000×1000 mm.
    const dims: Array<[number, number]> = [
      [450, 550],
      [700, 200],
      [450, 750],
      [600, 200],
      [650, 350],
      [500, 600],
    ];
    const pieces = dims.map(([widthMm, heightMm], i) =>
      piece({ id: `ref-${i + 1}`, widthMm, heightMm, grain: "none" })
    );
    const result = optimizeCutList(pieces, [], {
      ...baseOpts,
      defaultBoardWidthMm: 1000,
      defaultBoardHeightMm: 1000,
    });
    expect(result.unplaced).toHaveLength(0);
    expect(result.summary.freshSheetCount).toBe(2);
    expect(result.sheets).toHaveLength(2);
    expect(result.summary.boardAreaMm2).toBe(2_000_000);
    expect(result.summary.utilizationPct).toBeGreaterThan(68);
    expect(result.summary.wasteAreaMm2).toBe(
      result.summary.boardAreaMm2 - result.summary.usedAreaMm2
    );
    for (const sheet of result.sheets) {
      for (const p of sheet.placements) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x + p.widthMm).toBeLessThanOrEqual(sheet.boardWidthMm);
        expect(p.y + p.heightMm).toBeLessThanOrEqual(sheet.boardHeightMm);
      }
    }
  });

  it("la búsqueda local reduce tableros y conserva todas las piezas sin solapes", () => {
    // Con solo la cartera greedy inicial este lote necesitaba 3 tableros de 1000×1000 mm;
    // la búsqueda local determinista sobre el orden de corte lo empaqueta en 2.
    const dims: Array<[number, number, CutPiece["grain"]]> = [
      [650, 540, "vertical"],
      [360, 450, "vertical"],
      [200, 570, "vertical"],
      [590, 480, "vertical"],
      [240, 200, "vertical"],
      [510, 670, "none"],
      [230, 210, "vertical"],
    ];
    const pieces = dims.map(([widthMm, heightMm, grain], i) =>
      piece({ id: `ls-${i}`, label: `Pieza ${i}`, widthMm, heightMm, grain })
    );
    const result = optimizeCutList(pieces, [], {
      ...baseOpts,
      defaultBoardWidthMm: 1000,
      defaultBoardHeightMm: 1000,
    });
    expect(result.unplaced).toHaveLength(0);
    expect(result.summary.freshSheetCount).toBe(2);
    expect(result.summary.sheetCount).toBe(2);
    expect(result.summary.usedAreaMm2).toBe(1_348_200);
    expect(result.summary.utilizationPct).toBe(67.41);

    const placedIds = result.sheets.flatMap((sheet) => sheet.placements.map((p) => p.pieceId));
    expect(placedIds).toHaveLength(pieces.length);
    expect([...placedIds].sort()).toEqual(pieces.map((p) => p.id).sort());
    for (const sheet of result.sheets) {
      const placements = sheet.placements;
      for (let i = 0; i < placements.length; i++) {
        const a = placements[i]!;
        expect(a.x + a.widthMm).toBeLessThanOrEqual(sheet.boardWidthMm);
        expect(a.y + a.heightMm).toBeLessThanOrEqual(sheet.boardHeightMm);
        for (let j = i + 1; j < placements.length; j++) {
          const b = placements[j]!;
          const overlaps =
            a.x < b.x + b.widthMm &&
            b.x < a.x + a.widthMm &&
            a.y < b.y + b.heightMm &&
            b.y < a.y + a.heightMm;
          expect(overlaps).toBe(false);
        }
      }
    }

    const reversed = optimizeCutList([...pieces].reverse(), [], {
      ...baseOpts,
      defaultBoardWidthMm: 1000,
      defaultBoardHeightMm: 1000,
    });
    expect(reversed).toEqual(result);
  });

  it("elige la variante de tablero más económica que cabe y expone sus metadatos", () => {
    const opts: NestingOptions = {
      ...baseOpts,
      boardSizesByMaterial: {
        "mel-white-18": [
          {
            id: "large",
            label: "Grande",
            widthMm: 2000,
            heightMm: 2000,
            lot: "Lote grande",
            costCents: 8000,
          },
          {
            id: "small",
            label: "Compacto",
            widthMm: 1220,
            heightMm: 610,
            lot: "Lote taller",
            costCents: 1000,
          },
        ],
      },
    };
    const result = optimizeCutList(
      [
        piece({ id: "a", widthMm: 400, heightMm: 300, grain: "none" }),
        piece({ id: "b", widthMm: 400, heightMm: 300, grain: "none" }),
      ],
      [],
      opts
    );
    expect(result.unplaced).toHaveLength(0);
    expect(result.sheets).toHaveLength(1);
    expect(result.sheets[0]).toMatchObject({
      boardSizeId: "small",
      boardLabel: "Compacto",
      boardLot: "Lote taller",
      boardCostCents: 1000,
      boardWidthMm: 1220,
      boardHeightMm: 610,
    });
    expect(result.summary.boardAreaMm2).toBe(1220 * 610);
  });

  it("combina variantes de tablero en un mismo lote cuando conviene", () => {
    const result = optimizeCutList(
      [
        piece({ id: "big", label: "Grande", widthMm: 1900, heightMm: 900, grain: "vertical" }),
        piece({ id: "small", label: "Pequeña", widthMm: 500, heightMm: 500, grain: "vertical" }),
      ],
      [],
      {
        ...baseOpts,
        boardSizesByMaterial: {
          "mel-white-18": [
            { id: "large", label: "Grande", widthMm: 2000, heightMm: 1000, costCents: 5000 },
            { id: "small", label: "Compacto", widthMm: 600, heightMm: 600, costCents: 1000 },
          ],
        },
      }
    );
    expect(result.unplaced).toHaveLength(0);
    expect(result.sheets).toHaveLength(2);
    expect(result.sheets.map((sheet) => sheet.boardSizeId).sort()).toEqual(["large", "small"]);
    const bigSheet = result.sheets.find((sheet) => sheet.boardSizeId === "large");
    const smallSheet = result.sheets.find((sheet) => sheet.boardSizeId === "small");
    expect(bigSheet?.placements.map((placement) => placement.pieceId)).toEqual(["big"]);
    expect(smallSheet?.placements.map((placement) => placement.pieceId)).toEqual(["small"]);
    expect((bigSheet?.boardCostCents ?? 0) + (smallSheet?.boardCostCents ?? 0)).toBe(6000);
  });

  it("prioriza el coste explícito por tablero sobre el área", () => {
    const result = optimizeCutList(
      [piece({ id: "a", widthMm: 900, heightMm: 900, grain: "none" })],
      [],
      {
        ...baseOpts,
        boardSizesByMaterial: {
          "mel-white-18": [
            { id: "small", label: "Compacto", widthMm: 1000, heightMm: 1000, costCents: 8000 },
            { id: "large", label: "Grande", widthMm: 2000, heightMm: 1000, costCents: 5000 },
          ],
        },
      }
    );
    expect(result.unplaced).toHaveLength(0);
    expect(result.sheets).toHaveLength(1);
    expect(result.sheets[0]).toMatchObject({
      boardSizeId: "large",
      boardCostCents: 5000,
      boardWidthMm: 2000,
      boardHeightMm: 1000,
    });
  });

  it("respeta la veta bloqueada al elegir la variante de tablero", () => {
    const result = optimizeCutList(
      [piece({ id: "a", widthMm: 900, heightMm: 1700, grain: "vertical" })],
      [],
      {
        ...baseOpts,
        boardSizesByMaterial: {
          "mel-white-18": [
            { id: "tall", label: "Alto", widthMm: 1000, heightMm: 1800, costCents: 7000 },
            { id: "wide", label: "Ancho", widthMm: 1800, heightMm: 1000, costCents: 3000 },
          ],
        },
      }
    );
    expect(result.unplaced).toHaveLength(0);
    expect(result.sheets).toHaveLength(1);
    expect(result.sheets[0]).toMatchObject({
      boardSizeId: "tall",
      boardWidthMm: 1000,
      boardHeightMm: 1800,
    });
    expect(result.sheets[0]?.placements[0]?.rotated).toBe(false);
  });

  it("optimizeFurnitureCuts deriva el coste por tablero y respeta el coste explícito", () => {
    const pricing = {
      kerfMm: 4,
      minRemnantWidthMm: 150,
      minRemnantHeightMm: 150,
      defaultBoardWidthMm: 2400,
      defaultBoardHeightMm: 3050,
    };
    const result = optimizeFurnitureCuts(
      [piece({ id: "a", widthMm: 400, heightMm: 300, grain: "none" })],
      {
        pricing,
        materials: [
          {
            id: "mel-white-18",
            pricePerM2Cents: 2800,
            boardWidthMm: 2400,
            boardHeightMm: 3050,
            boardSizes: [
              {
                id: "mel-white-2400x3050",
                code: "mel-white-2400x3050",
                label: "Estándar",
                widthMm: 2400,
                heightMm: 3050,
                lot: "Habitual",
              },
              {
                id: "mel-white-1220x2440",
                code: "mel-white-1220x2440",
                label: "Compacto",
                widthMm: 1220,
                heightMm: 2440,
                lot: "Lote taller",
              },
            ],
          },
        ],
      }
    );
    expect(result.unplaced).toHaveLength(0);
    expect(result.sheets).toHaveLength(1);
    expect(result.sheets[0]).toMatchObject({
      boardSizeId: "mel-white-1220x2440",
      boardLabel: "Compacto",
      boardLot: "Lote taller",
      boardWidthMm: 1220,
      boardHeightMm: 2440,
      boardCostCents: 8335,
    });

    const override = optimizeFurnitureCuts(
      [piece({ id: "a", widthMm: 900, heightMm: 900, grain: "none" })],
      {
        pricing,
        materials: [
          {
            id: "mel-white-18",
            pricePerM2Cents: 2800,
            boardSizes: [
              {
                id: "small",
                code: "small",
                label: "Compacto",
                widthMm: 1000,
                heightMm: 1000,
                costPerBoardCents: 9000,
              },
              {
                id: "large",
                code: "large",
                label: "Grande",
                widthMm: 2000,
                heightMm: 1000,
                lot: "Liquidación",
                costPerBoardCents: 4000,
              },
            ],
          },
        ],
      }
    );
    expect(override.sheets).toHaveLength(1);
    expect(override.sheets[0]).toMatchObject({
      boardSizeId: "large",
      boardLabel: "Grande",
      boardLot: "Liquidación",
      boardCostCents: 4000,
      boardWidthMm: 2000,
      boardHeightMm: 1000,
    });
  });

  it("con varias variantes es determinista, independiente del orden y reutiliza retazos", () => {
    const opts: NestingOptions = {
      ...baseOpts,
      boardSizesByMaterial: {
        "mel-white-18": [
          { id: "a-large", widthMm: 2400, heightMm: 3050, costCents: 20000 },
          { id: "b-compact", label: "Compacto", widthMm: 1220, heightMm: 2440, costCents: 8000 },
          { id: "c-small", widthMm: 1000, heightMm: 1000, costCents: 3000 },
        ],
      },
    };
    const pieces = [
      piece({ id: "p1", widthMm: 900, heightMm: 500, grain: "none" }),
      piece({ id: "p2", widthMm: 700, heightMm: 600, grain: "none" }),
      piece({ id: "p3", widthMm: 400, heightMm: 300, grain: "none" }),
      piece({ id: "p4", widthMm: 600, heightMm: 550, grain: "none" }),
    ];
    const forward = optimizeCutList(pieces, [], opts);
    const reverse = optimizeCutList([...pieces].reverse(), [], opts);
    expect(reverse).toEqual(forward);
    expect(forward.unplaced).toHaveLength(0);
    expect(JSON.stringify(optimizeCutList(pieces, [], opts))).toBe(JSON.stringify(forward));

    const remnant: BoardStock = {
      id: "rem-board",
      materialId: "mel-white-18",
      thicknessMm: 18,
      widthMm: 1000,
      heightMm: 1000,
      isRemnant: true,
    };
    const withRemnant = optimizeCutList(
      [piece({ id: "r1", widthMm: 500, heightMm: 400, grain: "none" })],
      [remnant],
      opts
    );
    expect(withRemnant.sheets).toHaveLength(1);
    expect(withRemnant.sheets[0]?.isRemnant).toBe(true);
    expect(withRemnant.sheets[0]?.boardSizeId).toBeUndefined();
  });

  it("registra retazos reutilizables y métricas globales", () => {
    const board: NestingOptions = {
      ...baseOpts,
      kerfMm: 10,
      defaultBoardWidthMm: 1000,
      defaultBoardHeightMm: 1000,
    };
    const result = optimizeCutList(
      [piece({ widthMm: 400, heightMm: 300, grain: "none" })],
      [],
      board
    );
    expect(result.sheets).toHaveLength(1);
    const sheet = result.sheets[0]!;
    expect(sheet.leftoverRemnants.length).toBeGreaterThanOrEqual(2);
    expect(result.unusedRemnants.some((r) => r.isRemnant && r.id.startsWith("rem-"))).toBe(true);
    expect(result.summary).toMatchObject({
      sheetCount: 1,
      freshSheetCount: 1,
      remnantSheetCount: 0,
      usedAreaMm2: 120_000,
      boardAreaMm2: 1_000_000,
      wasteAreaMm2: 880_000,
      utilizationPct: 12,
      unplacedCount: 0,
    });
  });
});
