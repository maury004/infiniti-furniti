export type GrainAxis = "none" | "horizontal" | "vertical";

export interface EdgeBanding {
  top?: boolean;
  bottom?: boolean;
  left?: boolean;
  right?: boolean;
}

export interface CutPiece {
  id: string;
  label: string;
  materialId: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  grain: GrainAxis;
  allowGrainRotation?: boolean;
  edgeBanding?: EdgeBanding;
  /** Tipo de canto (código de `catalog.edgeBands`); si falta se usa el del material o el precio global. */
  edgeBandId?: string;
}

export interface BoardStock {
  id: string;
  materialId: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  isRemnant: boolean;
  cost?: number;
}

export interface PlacedPiece {
  pieceId: string;
  label: string;
  x: number;
  y: number;
  widthMm: number;
  heightMm: number;
  rotated: boolean;
}

export interface SheetLayout {
  boardId: string;
  materialId: string;
  thicknessMm: number;
  boardWidthMm: number;
  boardHeightMm: number;
  isRemnant: boolean;
  placements: PlacedPiece[];
  wasteAreaMm2: number;
  utilizationPct: number;
  leftoverRemnants: Array<{ widthMm: number; heightMm: number; x: number; y: number }>;
}

export interface BoardSize {
  widthMm: number;
  heightMm: number;
}

export interface NestingOptions {
  kerfMm: number;
  minRemnantWidthMm: number;
  minRemnantHeightMm: number;
  defaultBoardWidthMm: number;
  defaultBoardHeightMm: number;
  /** Tamaño de tablero (mm) por `materialId`; si falta se usan los valores por defecto. */
  boardSizeByMaterial?: Record<string, BoardSize>;
}

export interface CutPlanSummary {
  sheetCount: number;
  freshSheetCount: number;
  remnantSheetCount: number;
  usedAreaMm2: number;
  boardAreaMm2: number;
  wasteAreaMm2: number;
  utilizationPct: number;
  unplacedCount: number;
}

export interface CutPlanResult {
  sheets: SheetLayout[];
  unusedRemnants: BoardStock[];
  unplaced: CutPiece[];
  summary: CutPlanSummary;
}

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Orientation {
  w: number;
  h: number;
  rotated: boolean;
}

type PlacementHeuristic = "shortSide" | "area" | "longSide";
type SplitMode = "horizontal" | "vertical";

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function pieceArea(p: { widthMm: number; heightMm: number }): number {
  return p.widthMm * p.heightMm;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function canFit(piece: CutPiece, rect: FreeRect, kerf: number): Orientation[] {
  const candidates: Orientation[] = [];
  const fitsNormal = piece.widthMm <= rect.w && piece.heightMm <= rect.h;
  if (fitsNormal) {
    candidates.push({ w: piece.widthMm, h: piece.heightMm, rotated: false });
  }

  const canRotate = piece.grain === "none" || Boolean(piece.allowGrainRotation);
  if (canRotate) {
    const fitsRotated =
      piece.widthMm !== piece.heightMm && piece.heightMm <= rect.w && piece.widthMm <= rect.h;
    if (fitsRotated) {
      candidates.push({ w: piece.heightMm, h: piece.widthMm, rotated: true });
    }
  }

  return candidates.filter((c) => {
    const needW = c.w + (c.w < rect.w ? kerf : 0);
    const needH = c.h + (c.h < rect.h ? kerf : 0);
    return needW <= rect.w && needH <= rect.h;
  });
}

function splitGuillotine(
  rect: FreeRect,
  usedW: number,
  usedH: number,
  kerf: number,
  mode: SplitMode
): FreeRect[] {
  const rightW = rect.w - usedW - kerf;
  const bottomH = rect.h - usedH - kerf;
  const next: FreeRect[] = [];

  if (mode === "horizontal") {
    if (bottomH > 0) {
      next.push({ x: rect.x, y: rect.y + usedH + kerf, w: rect.w, h: bottomH });
    }
    if (rightW > 0) {
      next.push({ x: rect.x + usedW + kerf, y: rect.y, w: rightW, h: usedH });
    }
  } else {
    if (rightW > 0) {
      next.push({ x: rect.x + usedW + kerf, y: rect.y, w: rightW, h: rect.h });
    }
    if (bottomH > 0) {
      next.push({ x: rect.x, y: rect.y + usedH + kerf, w: usedW, h: bottomH });
    }
  }
  return next;
}

function placementMetric(
  rect: FreeRect,
  cand: Orientation,
  heuristic: PlacementHeuristic
): [number, number] {
  const leftoverW = rect.w - cand.w;
  const leftoverH = rect.h - cand.h;
  const shortSide = Math.min(leftoverW, leftoverH);
  const longSide = Math.max(leftoverW, leftoverH);
  if (heuristic === "area") {
    return [rect.w * rect.h - cand.w * cand.h, shortSide];
  }
  if (heuristic === "longSide") {
    return [longSide, shortSide];
  }
  return [shortSide, longSide];
}

const SORTS: Array<{ id: string; compare: (a: CutPiece, b: CutPiece) => number }> = [
  {
    id: "area",
    compare: (a, b) =>
      pieceArea(b) - pieceArea(a) ||
      Math.max(b.widthMm, b.heightMm) - Math.max(a.widthMm, a.heightMm) ||
      b.widthMm - a.widthMm ||
      b.heightMm - a.heightMm ||
      compareText(a.id, b.id),
  },
  {
    id: "maxSide",
    compare: (a, b) =>
      Math.max(b.widthMm, b.heightMm) - Math.max(a.widthMm, a.heightMm) ||
      Math.min(b.widthMm, b.heightMm) - Math.min(a.widthMm, a.heightMm) ||
      pieceArea(b) - pieceArea(a) ||
      compareText(a.id, b.id),
  },
  {
    id: "height",
    compare: (a, b) =>
      b.heightMm - a.heightMm ||
      b.widthMm - a.widthMm ||
      pieceArea(b) - pieceArea(a) ||
      compareText(a.id, b.id),
  },
  {
    id: "width",
    compare: (a, b) =>
      b.widthMm - a.widthMm ||
      b.heightMm - a.heightMm ||
      pieceArea(b) - pieceArea(a) ||
      compareText(a.id, b.id),
  },
  {
    id: "perimeter",
    compare: (a, b) =>
      b.widthMm + b.heightMm - (a.widthMm + a.heightMm) ||
      pieceArea(b) - pieceArea(a) ||
      compareText(a.id, b.id),
  },
  {
    id: "shortSide",
    compare: (a, b) =>
      Math.min(b.widthMm, b.heightMm) - Math.min(a.widthMm, a.heightMm) ||
      Math.max(b.widthMm, b.heightMm) - Math.max(a.widthMm, a.heightMm) ||
      pieceArea(b) - pieceArea(a) ||
      compareText(a.id, b.id),
  },
];

const HEURISTICS: PlacementHeuristic[] = ["shortSide", "area", "longSide"];
const SPLITS: SplitMode[] = ["horizontal", "vertical"];

interface GroupContext {
  materialId: string;
  thicknessMm: number;
  boardSize: BoardSize;
  opts: NestingOptions;
}

interface StrategyOutput {
  sheets: SheetLayout[];
  returnedRemnants: BoardStock[];
  unplaced: CutPiece[];
  freshBoardCount: number;
  boardAreaMm2: number;
}

function runStrategy(
  groupPieces: CutPiece[],
  matchingRemnants: BoardStock[],
  sort: (a: CutPiece, b: CutPiece) => number,
  heuristic: PlacementHeuristic,
  splitMode: SplitMode,
  ctx: GroupContext
): StrategyOutput {
  const { materialId, thicknessMm, boardSize, opts } = ctx;
  const sorted = [...groupPieces].sort(sort);
  const unplaced: CutPiece[] = [];

  const activeSheets: Array<{
    stock: BoardStock;
    free: FreeRect[];
    placements: PlacedPiece[];
  }> = matchingRemnants.map((stock) => ({
    stock,
    free: [{ x: 0, y: 0, w: stock.widthMm, h: stock.heightMm }],
    placements: [],
  }));

  let freshSeq = 1;
  let freshBoardCount = 0;

  const openFreshSheet = () => {
    const stock: BoardStock = {
      id: `board-${materialId}-${thicknessMm}-${freshSeq++}`,
      materialId,
      thicknessMm,
      widthMm: boardSize.widthMm,
      heightMm: boardSize.heightMm,
      isRemnant: false,
    };
    freshBoardCount += 1;
    const sheet = {
      stock,
      free: [{ x: 0, y: 0, w: stock.widthMm, h: stock.heightMm }],
      placements: [],
    };
    activeSheets.push(sheet);
    return sheet;
  };

  const choosePlacement = (piece: CutPiece) => {
    let best: {
      sheetIdx: number;
      rectIdx: number;
      cand: Orientation;
      sheetRank: number;
      primary: number;
      secondary: number;
    } | null = null;

    for (let s = 0; s < activeSheets.length; s++) {
      const sheet = activeSheets[s];
      const sheetRank = sheet.stock.isRemnant ? 0 : 1;
      for (let r = 0; r < sheet.free.length; r++) {
        const rect = sheet.free[r];
        for (const cand of canFit(piece, rect, opts.kerfMm)) {
          const [primary, secondary] = placementMetric(rect, cand, heuristic);
          const better =
            !best ||
            sheetRank < best.sheetRank ||
            (sheetRank === best.sheetRank &&
              (primary < best.primary ||
                (primary === best.primary &&
                  (secondary < best.secondary ||
                    (secondary === best.secondary &&
                      (s < best.sheetIdx ||
                        (s === best.sheetIdx &&
                          (r < best.rectIdx ||
                            (r === best.rectIdx && !cand.rotated && best.cand.rotated)))))))));
          if (better) {
            best = { sheetIdx: s, rectIdx: r, cand, sheetRank, primary, secondary };
          }
        }
      }
    }
    return best;
  };

  for (const piece of sorted) {
    let chosen = choosePlacement(piece);
    if (!chosen) {
      // Solo se abre un tablero nuevo si la pieza cabe en el tamaño de tablero del material.
      const fitsBoard = canFit(
        piece,
        { x: 0, y: 0, w: boardSize.widthMm, h: boardSize.heightMm },
        opts.kerfMm
      );
      if (!fitsBoard.length) {
        unplaced.push(piece);
        continue;
      }
      openFreshSheet();
      chosen = choosePlacement(piece);
      if (!chosen) {
        unplaced.push(piece);
        continue;
      }
    }

    const target = activeSheets[chosen.sheetIdx];
    const rect = target.free[chosen.rectIdx];
    target.placements.push({
      pieceId: piece.id,
      label: piece.label,
      x: rect.x,
      y: rect.y,
      widthMm: chosen.cand.w,
      heightMm: chosen.cand.h,
      rotated: chosen.cand.rotated,
    });
    target.free.splice(chosen.rectIdx, 1);
    target.free.push(...splitGuillotine(rect, chosen.cand.w, chosen.cand.h, opts.kerfMm, splitMode));
  }

  const sheets: SheetLayout[] = [];
  const returnedRemnants: BoardStock[] = [];
  let boardAreaMm2 = 0;

  for (const sheet of activeSheets) {
    if (sheet.placements.length === 0) {
      if (sheet.stock.isRemnant) returnedRemnants.push(sheet.stock);
      continue;
    }

    const boardArea = sheet.stock.widthMm * sheet.stock.heightMm;
    const usedArea = sheet.placements.reduce((acc, p) => acc + p.widthMm * p.heightMm, 0);
    const remnants = sheet.free.filter(
      (fr) => fr.w >= opts.minRemnantWidthMm && fr.h >= opts.minRemnantHeightMm
    );

    for (const rem of remnants) {
      returnedRemnants.push({
        id: `rem-${sheet.stock.id}-${Math.round(rem.x)}-${Math.round(rem.y)}`,
        materialId,
        thicknessMm,
        widthMm: Math.floor(rem.w),
        heightMm: Math.floor(rem.h),
        isRemnant: true,
      });
    }

    boardAreaMm2 += boardArea;
    sheets.push({
      boardId: sheet.stock.id,
      materialId,
      thicknessMm,
      boardWidthMm: sheet.stock.widthMm,
      boardHeightMm: sheet.stock.heightMm,
      isRemnant: sheet.stock.isRemnant,
      placements: sheet.placements,
      wasteAreaMm2: Math.max(0, boardArea - usedArea),
      utilizationPct: round2((usedArea / boardArea) * 100),
      leftoverRemnants: remnants.map((r) => ({
        x: Math.round(r.x),
        y: Math.round(r.y),
        widthMm: Math.floor(r.w),
        heightMm: Math.floor(r.h),
      })),
    });
  }

  return { sheets, returnedRemnants, unplaced, freshBoardCount, boardAreaMm2 };
}

function compareStrategyOutputs(a: StrategyOutput, b: StrategyOutput): number {
  if (a.unplaced.length !== b.unplaced.length) return a.unplaced.length - b.unplaced.length;
  if (a.freshBoardCount !== b.freshBoardCount) return a.freshBoardCount - b.freshBoardCount;
  if (a.boardAreaMm2 !== b.boardAreaMm2) return a.boardAreaMm2 - b.boardAreaMm2;
  if (a.sheets.length !== b.sheets.length) return a.sheets.length - b.sheets.length;
  return 0;
}

export function optimizeCutList(
  pieces: CutPiece[],
  initialRemnants: BoardStock[],
  opts: NestingOptions
): CutPlanResult {
  const sheets: SheetLayout[] = [];
  const remnantPool: BoardStock[] = [...initialRemnants];
  const unplaced: CutPiece[] = [];

  const groups = new Map<
    string,
    { materialId: string; thicknessMm: number; pieces: CutPiece[] }
  >();
  for (const p of pieces) {
    const key = `${p.materialId}\u0000${p.thicknessMm}`;
    const group = groups.get(key) ?? { materialId: p.materialId, thicknessMm: p.thicknessMm, pieces: [] };
    group.pieces.push(p);
    groups.set(key, group);
  }

  const orderedKeys = [...groups.keys()].sort(compareText);

  for (const key of orderedKeys) {
    const group = groups.get(key)!;
    const { materialId, thicknessMm } = group;

    const configuredSize = opts.boardSizeByMaterial?.[materialId];
    const boardSize: BoardSize = {
      widthMm:
        configuredSize && configuredSize.widthMm > 0
          ? Math.round(configuredSize.widthMm)
          : opts.defaultBoardWidthMm,
      heightMm:
        configuredSize && configuredSize.heightMm > 0
          ? Math.round(configuredSize.heightMm)
          : opts.defaultBoardHeightMm,
    };

    const matchingRemnants = remnantPool
      .filter(
        (r) =>
          r.materialId === materialId &&
          r.thicknessMm === thicknessMm &&
          r.widthMm > 0 &&
          r.heightMm > 0
      )
      .sort((a, b) => pieceArea(a) - pieceArea(b) || compareText(a.id, b.id));

    for (const r of matchingRemnants) {
      const idx = remnantPool.indexOf(r);
      if (idx >= 0) remnantPool.splice(idx, 1);
    }

    const ctx: GroupContext = { materialId, thicknessMm, boardSize, opts };
    let bestOutput: StrategyOutput | null = null;

    for (const sort of SORTS) {
      for (const heuristic of HEURISTICS) {
        for (const splitMode of SPLITS) {
          const output = runStrategy(
            group.pieces,
            matchingRemnants,
            sort.compare,
            heuristic,
            splitMode,
            ctx
          );
          if (!bestOutput || compareStrategyOutputs(output, bestOutput) < 0) {
            bestOutput = output;
          }
        }
      }
    }

    const chosen = bestOutput!;
    sheets.push(...chosen.sheets);
    unplaced.push(...chosen.unplaced);
    remnantPool.push(...chosen.returnedRemnants);
  }

  let usedAreaMm2 = 0;
  let boardAreaMm2 = 0;
  let freshSheetCount = 0;
  let remnantSheetCount = 0;
  for (const sheet of sheets) {
    boardAreaMm2 += sheet.boardWidthMm * sheet.boardHeightMm;
    usedAreaMm2 += sheet.placements.reduce((acc, p) => acc + p.widthMm * p.heightMm, 0);
    if (sheet.isRemnant) remnantSheetCount += 1;
    else freshSheetCount += 1;
  }

  const summary: CutPlanSummary = {
    sheetCount: sheets.length,
    freshSheetCount,
    remnantSheetCount,
    usedAreaMm2,
    boardAreaMm2,
    wasteAreaMm2: Math.max(0, boardAreaMm2 - usedAreaMm2),
    utilizationPct: boardAreaMm2 > 0 ? round2((usedAreaMm2 / boardAreaMm2) * 100) : 0,
    unplacedCount: unplaced.length,
  };

  return { sheets, unusedRemnants: remnantPool, unplaced, summary };
}

export interface FurnitureCutsCatalog {
  pricing: {
    kerfMm: number;
    minRemnantWidthMm: number;
    minRemnantHeightMm: number;
    defaultBoardWidthMm: number;
    defaultBoardHeightMm: number;
  };
  offcuts?: BoardStock[];
  materials?: Array<{ id: string; boardWidthMm?: number; boardHeightMm?: number }>;
}

export function optimizeFurnitureCuts(
  pieces: CutPiece[],
  catalog: FurnitureCutsCatalog
): CutPlanResult {
  const boardSizeByMaterial: Record<string, BoardSize> = {};
  for (const material of catalog.materials ?? []) {
    boardSizeByMaterial[material.id] = {
      widthMm: material.boardWidthMm ?? catalog.pricing.defaultBoardWidthMm,
      heightMm: material.boardHeightMm ?? catalog.pricing.defaultBoardHeightMm,
    };
  }
  const opts: NestingOptions = {
    kerfMm: catalog.pricing.kerfMm,
    minRemnantWidthMm: catalog.pricing.minRemnantWidthMm,
    minRemnantHeightMm: catalog.pricing.minRemnantHeightMm,
    defaultBoardWidthMm: catalog.pricing.defaultBoardWidthMm,
    defaultBoardHeightMm: catalog.pricing.defaultBoardHeightMm,
    boardSizeByMaterial,
  };
  const remnants: BoardStock[] = (catalog.offcuts ?? []).map((o) => ({
    ...o,
    isRemnant: o.isRemnant ?? true,
  }));
  return optimizeCutList(pieces, remnants, opts);
}
