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
  /** Identificador de la variante de tablero elegida (solo en tableros nuevos). */
  boardSizeId?: string;
  /** Nombre legible de la variante de tablero/lote elegida. */
  boardLabel?: string;
  boardLot?: string;
  boardCostCents?: number;
  placements: PlacedPiece[];
  wasteAreaMm2: number;
  utilizationPct: number;
  leftoverRemnants: Array<{ widthMm: number; heightMm: number; x: number; y: number }>;
}

export interface BoardSize {
  widthMm: number;
  heightMm: number;
  /** Identificador estable de la variante (p. ej. código de Odoo). */
  id?: string;
  label?: string;
  lot?: string;
  /** Coste por tablero en centavos; si falta el optimizador usa el área como coste. */
  costCents?: number;
}

export interface NestingOptions {
  kerfMm: number;
  minRemnantWidthMm: number;
  minRemnantHeightMm: number;
  defaultBoardWidthMm: number;
  defaultBoardHeightMm: number;
  /**
   * Tamaño único de tablero (mm) por `materialId`; si falta se usan los valores por defecto.
   * Se mantiene por compatibilidad cuando no hay variantes.
   */
  boardSizeByMaterial?: Record<string, BoardSize>;
  /**
   * Variantes (tamaños y/o lotes) de tablero por `materialId`. Si un material tiene varias,
   * el optimizador elige la combinación de menor coste y desperdicio.
   */
  boardSizesByMaterial?: Record<string, BoardSize[]>;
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

type PlacementHeuristic = "shortSide" | "longSide" | "area" | "topLeft";
type SplitRule = "shorterLeftover" | "longerLeftover" | "minArea" | "maxArea";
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

/**
 * Decide la orientación del corte guillotina que separa la pieza del rectángulo libre.
 * Equivale a las reglas clásicas de empaquetado guillotina 2D: conservar el sobrante
 * más corto/largo y minimizar/maximizar el área de uno de los dos rectángulos hijos.
 */
function chooseSplit(rect: FreeRect, cand: Orientation, rule: SplitRule): SplitMode {
  const leftoverW = rect.w - cand.w;
  const leftoverH = rect.h - cand.h;
  const horizontalArea = cand.w * leftoverH;
  const verticalArea = leftoverW * cand.h;
  switch (rule) {
    case "shorterLeftover":
      return leftoverW < leftoverH ? "horizontal" : "vertical";
    case "longerLeftover":
      return leftoverW >= leftoverH ? "horizontal" : "vertical";
    case "minArea":
      return horizontalArea > verticalArea ? "horizontal" : "vertical";
    case "maxArea":
      return horizontalArea <= verticalArea ? "horizontal" : "vertical";
  }
}

function placementMetric(
  rect: FreeRect,
  cand: Orientation,
  heuristic: PlacementHeuristic
): [number, number, number, number] {
  const leftoverW = rect.w - cand.w;
  const leftoverH = rect.h - cand.h;
  const shortSide = Math.min(leftoverW, leftoverH);
  const longSide = Math.max(leftoverW, leftoverH);
  if (heuristic === "area") {
    return [rect.w * rect.h - cand.w * cand.h, shortSide, longSide, 0];
  }
  if (heuristic === "longSide") {
    return [longSide, shortSide, 0, 0];
  }
  if (heuristic === "topLeft") {
    return [rect.y, rect.x, shortSide, longSide];
  }
  return [shortSide, longSide, 0, 0];
}

function compareMetrics(
  a: [number, number, number, number],
  b: [number, number, number, number]
): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i]! !== b[i]!) return a[i]! - b[i]!;
  }
  return 0;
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
    id: "minSide",
    compare: (a, b) =>
      Math.min(b.widthMm, b.heightMm) - Math.min(a.widthMm, a.heightMm) ||
      Math.max(b.widthMm, b.heightMm) - Math.max(a.widthMm, a.heightMm) ||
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
    id: "aspect",
    compare: (a, b) => {
      const aShort = Math.min(a.widthMm, a.heightMm);
      const bShort = Math.min(b.widthMm, b.heightMm);
      const aLong = Math.max(a.widthMm, a.heightMm);
      const bLong = Math.max(b.widthMm, b.heightMm);
      return (
        bLong * aShort - aLong * bShort ||
        pieceArea(b) - pieceArea(a) ||
        compareText(a.id, b.id)
      );
    },
  },
];

const HEURISTICS: PlacementHeuristic[] = ["shortSide", "longSide", "area", "topLeft"];
const SPLIT_RULES: SplitRule[] = [
  "shorterLeftover",
  "longerLeftover",
  "minArea",
  "maxArea",
];

/** Generador determinista (mulberry32) para la búsqueda local; nunca usa Math.random(). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashText(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

interface BoardOption {
  widthMm: number;
  heightMm: number;
  id?: string;
  label?: string;
  lot?: string;
  costCents?: number;
  /** Coste comparable dentro del material: centavos si se conoce, si no área en mm². */
  costScore: number;
}

function variantKey(variant: BoardOption): string {
  return variant.id ?? `${variant.widthMm}x${variant.heightMm}`;
}

function normalizeBoardOption(
  input: BoardSize,
  fallbackWidthMm: number,
  fallbackHeightMm: number
): BoardOption | null {
  const widthMm =
    Number.isFinite(input.widthMm) && input.widthMm > 0 ? Math.round(input.widthMm) : Math.round(fallbackWidthMm);
  const heightMm =
    Number.isFinite(input.heightMm) && input.heightMm > 0
      ? Math.round(input.heightMm)
      : Math.round(fallbackHeightMm);
  if (!(widthMm > 0) || !(heightMm > 0)) return null;
  const costCents =
    input.costCents !== undefined && Number.isFinite(input.costCents) && input.costCents >= 0
      ? Math.round(input.costCents)
      : undefined;
  return {
    widthMm,
    heightMm,
    id: input.id,
    label: input.label,
    lot: input.lot,
    costCents,
    costScore: costCents ?? widthMm * heightMm,
  };
}

function resolveBoardVariants(materialId: string, opts: NestingOptions): BoardOption[] {
  const fallbackWidth = opts.defaultBoardWidthMm > 0 ? Math.round(opts.defaultBoardWidthMm) : 2400;
  const fallbackHeight = opts.defaultBoardHeightMm > 0 ? Math.round(opts.defaultBoardHeightMm) : 3050;
  const configuredList = opts.boardSizesByMaterial?.[materialId];
  const single = opts.boardSizeByMaterial?.[materialId];
  const raw: BoardSize[] =
    configuredList && configuredList.length > 0
      ? configuredList
      : single
        ? [single]
        : [{ widthMm: fallbackWidth, heightMm: fallbackHeight }];

  const byDimensions = new Map<string, BoardOption>();
  for (const item of raw) {
    const option = normalizeBoardOption(item, fallbackWidth, fallbackHeight);
    if (!option) continue;
    const key = `${option.widthMm}x${option.heightMm}`;
    const existing = byDimensions.get(key);
    if (
      !existing ||
      option.costScore < existing.costScore ||
      (option.costScore === existing.costScore && compareText(variantKey(option), variantKey(existing)) < 0)
    ) {
      byDimensions.set(key, option);
    }
  }
  if (byDimensions.size === 0) {
    const fallback = normalizeBoardOption(
      { widthMm: fallbackWidth, heightMm: fallbackHeight },
      fallbackWidth,
      fallbackHeight
    )!;
    byDimensions.set(`${fallback.widthMm}x${fallback.heightMm}`, fallback);
  }
  return [...byDimensions.values()].sort(
    (a, b) =>
      compareText(variantKey(a), variantKey(b)) ||
      a.widthMm - b.widthMm ||
      a.heightMm - b.heightMm
  );
}

function dynamicBoardOrder(variants: BoardOption[]): BoardOption[] {
  return [...variants].sort(
    (a, b) =>
      a.costScore - b.costScore ||
      pieceArea(a) - pieceArea(b) ||
      a.widthMm - b.widthMm ||
      a.heightMm - b.heightMm ||
      compareText(variantKey(a), variantKey(b))
  );
}

interface GroupContext {
  materialId: string;
  thicknessMm: number;
  variants: BoardOption[];
  /** Variante fija a usar en cada tablero nuevo; `null` elige la más barata que quepa. */
  fixedVariant: BoardOption | null;
  /** Orden de variantes candidatas al abrir un tablero nuevo. */
  freshOrder: BoardOption[];
  opts: NestingOptions;
}

interface StrategyOutput {
  sheets: SheetLayout[];
  returnedRemnants: BoardStock[];
  unplaced: CutPiece[];
  freshBoardCount: number;
  freshCostScore: number;
  boardAreaMm2: number;
}

interface StrategyConfig {
  heuristic: PlacementHeuristic;
  splitRule: SplitRule;
}

function runStrategy(
  orderedPieces: CutPiece[],
  matchingRemnants: BoardStock[],
  config: StrategyConfig,
  ctx: GroupContext
): StrategyOutput {
  const { materialId, thicknessMm, opts } = ctx;
  const { heuristic, splitRule } = config;
  const unplaced: CutPiece[] = [];

  const activeSheets: Array<{
    stock: BoardStock;
    variant?: BoardOption;
    free: FreeRect[];
    placements: PlacedPiece[];
  }> = matchingRemnants.map((stock) => ({
    stock,
    free: [{ x: 0, y: 0, w: stock.widthMm, h: stock.heightMm }],
    placements: [],
  }));

  let freshSeq = 1;

  const openFreshSheet = (variant: BoardOption) => {
    const stockId = variant.id
      ? `board-${materialId}-${thicknessMm}-${variant.id}-${freshSeq++}`
      : `board-${materialId}-${thicknessMm}-${freshSeq++}`;
    const stock: BoardStock = {
      id: stockId,
      materialId,
      thicknessMm,
      widthMm: variant.widthMm,
      heightMm: variant.heightMm,
      isRemnant: false,
      ...(variant.costCents !== undefined ? { cost: variant.costCents } : {}),
    };
    const sheet = {
      stock,
      variant,
      free: [{ x: 0, y: 0, w: stock.widthMm, h: stock.heightMm }],
      placements: [],
    };
    activeSheets.push(sheet);
    return sheet;
  };

  const pickFreshVariant = (piece: CutPiece): BoardOption | null => {
    for (const variant of ctx.freshOrder) {
      const fits = canFit(
        piece,
        { x: 0, y: 0, w: variant.widthMm, h: variant.heightMm },
        opts.kerfMm
      );
      if (fits.length > 0) return variant;
    }
    return null;
  };

  const choosePlacement = (piece: CutPiece) => {
    let best: {
      sheetIdx: number;
      rectIdx: number;
      cand: Orientation;
      sheetRank: number;
      metric: [number, number, number, number];
    } | null = null;

    for (let s = 0; s < activeSheets.length; s++) {
      const sheet = activeSheets[s]!;
      const sheetRank = sheet.stock.isRemnant ? 0 : 1;
      for (let r = 0; r < sheet.free.length; r++) {
        const rect = sheet.free[r]!;
        for (const cand of canFit(piece, rect, opts.kerfMm)) {
          const metric = placementMetric(rect, cand, heuristic);
          const metricCmp = best ? compareMetrics(metric, best.metric) : -1;
          const better =
            !best ||
            sheetRank < best.sheetRank ||
            (sheetRank === best.sheetRank &&
              (metricCmp < 0 ||
                (metricCmp === 0 &&
                  (s < best.sheetIdx ||
                    (s === best.sheetIdx &&
                      (r < best.rectIdx ||
                        (r === best.rectIdx && !cand.rotated && best.cand.rotated)))))));
          if (better) {
            best = { sheetIdx: s, rectIdx: r, cand, sheetRank, metric };
          }
        }
      }
    }
    return best;
  };

  for (const piece of orderedPieces) {
    let chosen = choosePlacement(piece);
    if (!chosen) {
      // Solo se abre un tablero nuevo si la pieza cabe en alguna variante de tablero del material.
      const variant = pickFreshVariant(piece);
      if (!variant) {
        unplaced.push(piece);
        continue;
      }
      openFreshSheet(variant);
      chosen = choosePlacement(piece);
      if (!chosen) {
        unplaced.push(piece);
        continue;
      }
    }

    const target = activeSheets[chosen.sheetIdx]!;
    const rect = target.free[chosen.rectIdx]!;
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
    target.free.push(
      ...splitGuillotine(rect, chosen.cand.w, chosen.cand.h, opts.kerfMm, chooseSplit(rect, chosen.cand, splitRule))
    );
  }

  const sheets: SheetLayout[] = [];
  const returnedRemnants: BoardStock[] = [];
  let boardAreaMm2 = 0;
  let freshBoardCount = 0;
  let freshCostScore = 0;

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
    const layout: SheetLayout = {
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
    };
    if (!sheet.stock.isRemnant && sheet.variant) {
      const variant = sheet.variant;
      if (variant.id !== undefined) layout.boardSizeId = variant.id;
      if (variant.label !== undefined) layout.boardLabel = variant.label;
      if (variant.lot !== undefined) layout.boardLot = variant.lot;
      if (variant.costCents !== undefined) layout.boardCostCents = variant.costCents;
      freshBoardCount += 1;
      freshCostScore += variant.costScore;
    }
    sheets.push(layout);
  }

  return { sheets, returnedRemnants, unplaced, freshBoardCount, freshCostScore, boardAreaMm2 };
}

function compareStrategyOutputs(a: StrategyOutput, b: StrategyOutput): number {
  if (a.unplaced.length !== b.unplaced.length) return a.unplaced.length - b.unplaced.length;
  // Primero menor coste de tableros nuevos; con un único tablero equivale a menos tableros nuevos.
  if (a.freshCostScore !== b.freshCostScore) return a.freshCostScore - b.freshCostScore;
  // Después menor área total de tablero (menor desperdicio) y menos tableros nuevos.
  if (a.boardAreaMm2 !== b.boardAreaMm2) return a.boardAreaMm2 - b.boardAreaMm2;
  if (a.freshBoardCount !== b.freshBoardCount) return a.freshBoardCount - b.freshBoardCount;
  if (a.sheets.length !== b.sheets.length) return a.sheets.length - b.sheets.length;
  // Desempate estable: menos retazos sin usar deja el inventario lo más intacto posible.
  if (a.returnedRemnants.length !== b.returnedRemnants.length) {
    return a.returnedRemnants.length - b.returnedRemnants.length;
  }
  return 0;
}

function mutateOrder(order: CutPiece[], rng: () => number): CutPiece[] {
  const next = order.slice();
  const n = next.length;
  if (n < 2) return next;
  const op = Math.floor(rng() * 4);
  let i = Math.floor(rng() * n);
  let j = Math.floor(rng() * n);
  if (i === j) j = (j + 1) % n;
  if (op === 0) {
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  } else if (op === 1) {
    const [moved] = next.splice(i, 1);
    next.splice(j, 0, moved!);
  } else if (op === 2) {
    if (i > j) {
      const tmp = i;
      i = j;
      j = tmp;
    }
    const reversed = next.slice(i, j + 1).reverse();
    for (let k = i; k <= j; k++) next[k] = reversed[k - i]!;
  } else {
    // Intercambia un bloque de 2–3 piezas con otro bloque disjunto para escapar de óptimos locales.
    const len = Math.min(n, 2 + Math.floor(rng() * 2));
    if (i + len > n) i = n - len;
    if (j + len > n) j = n - len;
    if (i > j) {
      const tmp = i;
      i = j;
      j = tmp;
    }
    if (i === j || i + len > j) {
      // Bloques solapados: degrada a un intercambio simple sin alterar la multiset de piezas.
      const tmp = next[i]!;
      next[i] = next[j]!;
      next[j] = tmp;
      return next;
    }
    const blockA = next.slice(i, i + len);
    const blockB = next.slice(j, j + len);
    next.splice(j, len, ...blockA);
    next.splice(i, len, ...blockB);
  }
  return next;
}

function improveOrder(
  initialOrder: CutPiece[],
  initialOutput: StrategyOutput,
  config: StrategyConfig,
  iterations: number,
  rng: () => number,
  matchingRemnants: BoardStock[],
  ctx: GroupContext
): { order: CutPiece[]; output: StrategyOutput; config: StrategyConfig } {
  let bestOrder = initialOrder;
  let bestOutput = initialOutput;
  let bestConfig = config;
  let currentOrder = initialOrder;
  let currentOutput = initialOutput;
  let stagnant = 0;

  for (let i = 0; i < iterations; i++) {
    const candidateOrder = mutateOrder(currentOrder, rng);
    const candidateOutput = runStrategy(candidateOrder, matchingRemnants, bestConfig, ctx);
    const cmp = compareStrategyOutputs(candidateOutput, currentOutput);
    if (cmp <= 0) {
      currentOrder = candidateOrder;
      currentOutput = candidateOutput;
      if (cmp < 0) {
        bestOrder = candidateOrder;
        bestOutput = candidateOutput;
        stagnant = 0;
        // Al mejorar la secuencia, comprueba si otra heurística/regla de corte aprovecha mejor esa secuencia.
        for (const heuristic of HEURISTICS) {
          for (const splitRule of SPLIT_RULES) {
            if (heuristic === bestConfig.heuristic && splitRule === bestConfig.splitRule) continue;
            const out = runStrategy(candidateOrder, matchingRemnants, { heuristic, splitRule }, ctx);
            if (compareStrategyOutputs(out, bestOutput) < 0) {
              bestOutput = out;
              bestConfig = { heuristic, splitRule };
            }
          }
        }
      }
    } else {
      stagnant += 1;
      if (stagnant >= 24) {
        // Reinicio desde el mejor orden conocido tras una racha sin mejoras.
        currentOrder = bestOrder;
        currentOutput = bestOutput;
        stagnant = 0;
      }
    }
  }

  return { order: bestOrder, output: bestOutput, config: bestConfig };
}

function makeGroupContext(
  materialId: string,
  thicknessMm: number,
  variants: BoardOption[],
  fixedVariant: BoardOption | null,
  opts: NestingOptions
): GroupContext {
  return {
    materialId,
    thicknessMm,
    variants,
    fixedVariant,
    freshOrder: fixedVariant ? [fixedVariant] : dynamicBoardOrder(variants),
    opts,
  };
}

function optimizeGroup(
  groupPieces: CutPiece[],
  matchingRemnants: BoardStock[],
  materialId: string,
  thicknessMm: number,
  variants: BoardOption[],
  opts: NestingOptions
): StrategyOutput {
  // Modos de tablero: cada variante por separado y, si hay varias, un modo dinámico que
  // combina tamaños/lotes eligiendo el tablero nuevo más económico que quepa en cada pieza.
  const modes: Array<BoardOption | null> =
    variants.length <= 1 ? [variants[0]!] : [...variants, null];

  // 1) Cartera determinista de estrategias: 7 ordenaciones × 4 heurísticas × 4 reglas de corte
  //    para cada modo de tablero.
  let best: {
    order: CutPiece[];
    output: StrategyOutput;
    config: StrategyConfig;
    fixedVariant: BoardOption | null;
  } | null = null;
  for (const fixedVariant of modes) {
    const ctx = makeGroupContext(materialId, thicknessMm, variants, fixedVariant, opts);
    for (const sort of SORTS) {
      const ordered = [...groupPieces].sort(sort.compare);
      for (const heuristic of HEURISTICS) {
        for (const splitRule of SPLIT_RULES) {
          const config = { heuristic, splitRule };
          const output = runStrategy(ordered, matchingRemnants, config, ctx);
          if (!best || compareStrategyOutputs(output, best.output) < 0) {
            best = { order: ordered, output, config, fixedVariant };
          }
        }
      }
    }
  }

  const initial = best!;
  const ctx = makeGroupContext(
    materialId,
    thicknessMm,
    variants,
    initial.fixedVariant,
    opts
  );

  // 2) Búsqueda local determinista sobre el orden de corte (intercambios, inserciones,
  //    inversiones y bloques). Presupuesto adaptativo para mantener la UI interactiva.
  const n = groupPieces.length;
  const totalIterations = n < 2 ? 0 : Math.min(320, Math.max(48, Math.round(4800 / n)));
  const boardKey =
    variants.length === 1
      ? `${variants[0]!.widthMm}x${variants[0]!.heightMm}`
      : `${variants.map((v) => `${v.widthMm}x${v.heightMm}`).join(",")}|${
          initial.fixedVariant ? variantKey(initial.fixedVariant) : "dynamic"
        }`;
  const seed = hashText(`${materialId}|${thicknessMm}|${boardKey}|${n}`);
  const rng = mulberry32(seed);
  const firstPhase = Math.max(1, Math.round(totalIterations * 0.6));
  const phase1 = improveOrder(
    initial.order,
    initial.output,
    initial.config,
    firstPhase,
    rng,
    matchingRemnants,
    ctx
  );
  let improved = phase1;

  // Reevalúa la mejor secuencia con todas las combinaciones de heurística/regla antes de la segunda fase.
  for (const heuristic of HEURISTICS) {
    for (const splitRule of SPLIT_RULES) {
      if (heuristic === improved.config.heuristic && splitRule === improved.config.splitRule) continue;
      const out = runStrategy(improved.order, matchingRemnants, { heuristic, splitRule }, ctx);
      if (compareStrategyOutputs(out, improved.output) < 0) {
        improved = { ...improved, output: out, config: { heuristic, splitRule } };
      }
    }
  }

  const remaining = totalIterations - firstPhase;
  if (remaining > 0) {
    improved = improveOrder(
      improved.order,
      improved.output,
      improved.config,
      remaining,
      rng,
      matchingRemnants,
      ctx
    );
  }

  return improved.output;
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

    const variants = resolveBoardVariants(materialId, opts);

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

    const chosen = optimizeGroup(
      group.pieces,
      matchingRemnants,
      materialId,
      thicknessMm,
      variants,
      opts
    );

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
  materials?: Array<{
    id: string;
    boardWidthMm?: number;
    boardHeightMm?: number;
    pricePerM2Cents?: number;
    boardSizes?: Array<{
      id?: string;
      code?: string;
      label?: string;
      widthMm: number;
      heightMm: number;
      lot?: string;
      costPerBoardCents?: number;
    }>;
  }>;
}

function deriveBoardCostCents(
  widthMm: number,
  heightMm: number,
  explicitCostCents: number | undefined,
  pricePerM2Cents: number | undefined
): number | undefined {
  if (explicitCostCents !== undefined && Number.isFinite(explicitCostCents) && explicitCostCents >= 0) {
    return Math.round(explicitCostCents);
  }
  if (pricePerM2Cents !== undefined && Number.isFinite(pricePerM2Cents) && pricePerM2Cents >= 0) {
    return Math.round(((widthMm * heightMm) / 1_000_000) * pricePerM2Cents);
  }
  return undefined;
}

export function optimizeFurnitureCuts(
  pieces: CutPiece[],
  catalog: FurnitureCutsCatalog
): CutPlanResult {
  const boardSizesByMaterial: Record<string, BoardSize[]> = {};
  for (const material of catalog.materials ?? []) {
    const fallbackWidth = material.boardWidthMm ?? catalog.pricing.defaultBoardWidthMm;
    const fallbackHeight = material.boardHeightMm ?? catalog.pricing.defaultBoardHeightMm;
    const variants: BoardSize[] =
      material.boardSizes && material.boardSizes.length > 0
        ? material.boardSizes.map((size) => {
            const id = size.id ?? size.code;
            return {
              widthMm: size.widthMm,
              heightMm: size.heightMm,
              ...(id !== undefined ? { id } : {}),
              ...(size.label !== undefined ? { label: size.label } : {}),
              ...(size.lot !== undefined ? { lot: size.lot } : {}),
              costCents: deriveBoardCostCents(
                size.widthMm,
                size.heightMm,
                size.costPerBoardCents,
                material.pricePerM2Cents
              ),
            };
          })
        : [
            {
              widthMm: fallbackWidth,
              heightMm: fallbackHeight,
              costCents: deriveBoardCostCents(
                fallbackWidth,
                fallbackHeight,
                undefined,
                material.pricePerM2Cents
              ),
            },
          ];
    boardSizesByMaterial[material.id] = variants;
  }
  const opts: NestingOptions = {
    kerfMm: catalog.pricing.kerfMm,
    minRemnantWidthMm: catalog.pricing.minRemnantWidthMm,
    minRemnantHeightMm: catalog.pricing.minRemnantHeightMm,
    defaultBoardWidthMm: catalog.pricing.defaultBoardWidthMm,
    defaultBoardHeightMm: catalog.pricing.defaultBoardHeightMm,
    boardSizesByMaterial,
  };
  const remnants: BoardStock[] = (catalog.offcuts ?? []).map((o) => ({
    ...o,
    isRemnant: o.isRemnant ?? true,
  }));
  return optimizeCutList(pieces, remnants, opts);
}
