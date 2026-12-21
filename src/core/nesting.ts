export type GrainAxis = "none" | "horizontal" | "vertical";

export interface CutPiece {
  id: string;
  label: string;
  materialId: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  grain: GrainAxis;
  allowGrainRotation?: boolean;
  edgeBanding?: {
    top?: boolean;
    bottom?: boolean;
    left?: boolean;
    right?: boolean;
  };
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

export interface NestingOptions {
  kerfMm: number;
  minRemnantWidthMm: number;
  minRemnantHeightMm: number;
  defaultBoardWidthMm: number;
  defaultBoardHeightMm: number;
}

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function canFit(piece: CutPiece, rect: FreeRect, kerf: number): Array<{ w: number; h: number; rotated: boolean }> {
  const candidates: Array<{ w: number; h: number; rotated: boolean }> = [];
  const fitsNormal = piece.widthMm <= rect.w && piece.heightMm <= rect.h;
  if (fitsNormal) {
    candidates.push({ w: piece.widthMm, h: piece.heightMm, rotated: false });
  }

  const canRotate = piece.grain === "none" || Boolean(piece.allowGrainRotation);
  if (canRotate) {
    const fitsRotated = piece.heightMm <= rect.w && piece.widthMm <= rect.h;
    if (fitsRotated && !(piece.widthMm === piece.heightMm)) {
      candidates.push({ w: piece.heightMm, h: piece.widthMm, rotated: true });
    }
  }

  return candidates.filter((c) => {
    const needW = c.w + (c.w < rect.w ? kerf : 0);
    const needH = c.h + (c.h < rect.h ? kerf : 0);
    return needW <= rect.w && needH <= rect.h;
  });
}

function splitGuillotine(rect: FreeRect, usedW: number, usedH: number, kerf: number): FreeRect[] {
  const rightW = rect.w - usedW - kerf;
  const bottomH = rect.h - usedH - kerf;
  const next: FreeRect[] = [];

  if (bottomH > 0) {
    next.push({ x: rect.x, y: rect.y + usedH + kerf, w: rect.w, h: bottomH });
  }
  if (rightW > 0) {
    next.push({ x: rect.x + usedW + kerf, y: rect.y, w: rightW, h: usedH });
  }
  return next;
}

export function optimizeCutList(
  pieces: CutPiece[],
  initialRemnants: BoardStock[],
  opts: NestingOptions
): { sheets: SheetLayout[]; unusedRemnants: BoardStock[]; unplaced: CutPiece[] } {
  const sheets: SheetLayout[] = [];
  const remnantPool: BoardStock[] = [...initialRemnants];
  const unplaced: CutPiece[] = [];

  const groups = new Map<string, CutPiece[]>();
  for (const p of pieces) {
    const key = `${p.materialId}__${p.thicknessMm}`;
    const arr = groups.get(key) ?? [];
    arr.push(p);
    groups.set(key, arr);
  }

  let boardSeq = 1;

  for (const [key, groupPieces] of groups.entries()) {
    const [materialId, thicknessStr] = key.split("__");
    const thicknessMm = Number(thicknessStr);

    const sorted = [...groupPieces].sort(
      (a, b) =>
        Math.max(b.widthMm, b.heightMm) - Math.max(a.widthMm, a.heightMm) ||
        b.widthMm * b.heightMm - a.widthMm * a.heightMm ||
        a.id.localeCompare(b.id)
    );

    const matchingRemnants = remnantPool
      .filter((r) => r.materialId === materialId && r.thicknessMm === thicknessMm)
      .sort((a, b) => a.widthMm * a.heightMm - b.widthMm * b.heightMm || a.id.localeCompare(b.id));

    for (const r of matchingRemnants) {
      const idx = remnantPool.indexOf(r);
      if (idx >= 0) remnantPool.splice(idx, 1);
    }

    const activeSheets: Array<{ stock: BoardStock; free: FreeRect[]; placements: PlacedPiece[] }> = [];

    const openBoard = (stock?: BoardStock) => {
      const board: BoardStock = stock ?? {
        id: `board-${materialId}-${thicknessMm}-${boardSeq++}`,
        materialId,
        thicknessMm,
        widthMm: opts.defaultBoardWidthMm,
        heightMm: opts.defaultBoardHeightMm,
        isRemnant: false,
      };
      const sheet = {
        stock: board,
        free: [{ x: 0, y: 0, w: board.widthMm, h: board.heightMm }],
        placements: [],
      };
      activeSheets.push(sheet);
      return sheet;
    };

    for (const rem of matchingRemnants) {
      openBoard(rem);
    }

    for (const piece of sorted) {
      if (piece.widthMm > opts.defaultBoardWidthMm && piece.heightMm > opts.defaultBoardHeightMm) {
        unplaced.push(piece);
        continue;
      }

      let best: {
        sheetIdx: number;
        rectIdx: number;
        score: number;
        w: number;
        h: number;
        rotated: boolean;
      } | null = null;

      for (let s = 0; s < activeSheets.length; s++) {
        const sheet = activeSheets[s];
        for (let r = 0; r < sheet.free.length; r++) {
          const rect = sheet.free[r];
          const fits = canFit(piece, rect, opts.kerfMm);
          for (const cand of fits) {
            const leftoverShort = Math.min(rect.w - cand.w, rect.h - cand.h);
            const score = leftoverShort + (sheet.stock.isRemnant ? -1000 : 0);
            if (!best || score < best.score) {
              best = { sheetIdx: s, rectIdx: r, score, w: cand.w, h: cand.h, rotated: cand.rotated };
            }
          }
        }
      }

      if (!best) {
        const newSheet = openBoard();
        const rect = newSheet.free[0];
        const fits = canFit(piece, rect, opts.kerfMm);
        if (!fits.length) {
          unplaced.push(piece);
          continue;
        }
        const cand = fits[0];
        best = {
          sheetIdx: activeSheets.length - 1,
          rectIdx: 0,
          score: 0,
          w: cand.w,
          h: cand.h,
          rotated: cand.rotated,
        };
      }

      const target = activeSheets[best.sheetIdx];
      const chosenRect = target.free[best.rectIdx];
      target.placements.push({
        pieceId: piece.id,
        label: piece.label,
        x: chosenRect.x,
        y: chosenRect.y,
        widthMm: best.w,
        heightMm: best.h,
        rotated: best.rotated,
      });

      target.free.splice(best.rectIdx, 1);
      const splitRects = splitGuillotine(chosenRect, best.w, best.h, opts.kerfMm);
      target.free.push(...splitRects);
    }

    for (const sheet of activeSheets) {
      if (sheet.placements.length === 0) {
        if (sheet.stock.isRemnant) remnantPool.push(sheet.stock);
        continue;
      }

      const boardArea = sheet.stock.widthMm * sheet.stock.heightMm;
      const usedArea = sheet.placements.reduce((acc, p) => acc + p.widthMm * p.heightMm, 0);
      const remnants = sheet.free.filter(
        (fr) => fr.w >= opts.minRemnantWidthMm && fr.h >= opts.minRemnantHeightMm
      );

      for (const rem of remnants) {
        remnantPool.push({
          id: `rem-${sheet.stock.id}-${Math.round(rem.x)}-${Math.round(rem.y)}`,
          materialId,
          thicknessMm,
          widthMm: Math.floor(rem.w),
          heightMm: Math.floor(rem.h),
          isRemnant: true,
        });
      }

      sheets.push({
        boardId: sheet.stock.id,
        materialId,
        thicknessMm,
        boardWidthMm: sheet.stock.widthMm,
        boardHeightMm: sheet.stock.heightMm,
        isRemnant: sheet.stock.isRemnant,
        placements: sheet.placements,
        wasteAreaMm2: Math.max(0, boardArea - usedArea),
        utilizationPct: Number(((usedArea / boardArea) * 100).toFixed(2)),
        leftoverRemnants: remnants.map((r) => ({
          x: Math.round(r.x),
          y: Math.round(r.y),
          widthMm: Math.floor(r.w),
          heightMm: Math.floor(r.h),
        })),
      });
    }
  }

  return { sheets, unusedRemnants: remnantPool, unplaced };
}

export function optimizeFurnitureCuts(
  pieces: CutPiece[],
  catalog: { pricing: { kerfMm: number; minRemnantWidthMm: number; minRemnantHeightMm: number; defaultBoardWidthMm: number; defaultBoardHeightMm: number }; offcuts?: BoardStock[] }
): ReturnType<typeof optimizeCutList> {
  const opts: NestingOptions = {
    kerfMm: catalog.pricing.kerfMm,
    minRemnantWidthMm: catalog.pricing.minRemnantWidthMm,
    minRemnantHeightMm: catalog.pricing.minRemnantHeightMm,
    defaultBoardWidthMm: catalog.pricing.defaultBoardWidthMm,
    defaultBoardHeightMm: catalog.pricing.defaultBoardHeightMm,
  };
  const remnants: BoardStock[] = (catalog.offcuts ?? []).map((o) => ({
    ...o,
    isRemnant: o.isRemnant ?? true,
  }));
  return optimizeCutList(pieces, remnants, opts);
}
