import { requireMaterial } from "./catalog";
import type { FurnitureModel } from "./geometry";
import type { EdgeBanding, CutPiece } from "./nesting";
import { buildCutPieces } from "./pricing";
import type { Catalog, ConfiguratorState } from "./schema";

export interface MaterialPieceSummary {
  key: string;
  label: string;
  labels: string[];
  materialId: string;
  materialCode: string;
  materialLabel: string;
  materialColorHex: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  grain: string;
  edgeBandId?: string;
  edgeBandLabel?: string;
  edgeLengthMm: number;
  quantity: number;
  areaM2: number;
  totalAreaM2: number;
}

export interface MaterialTotalSummary {
  materialId: string;
  materialCode: string;
  materialLabel: string;
  materialColorHex: string;
  thicknessMm: number;
  pieceCount: number;
  areaM2: number;
}

export interface MaterialEdgeBandSummary {
  edgeBandId: string;
  label: string;
  lengthM: number;
}

export interface MaterialHardwareSummary {
  hardwareId: string;
  label: string;
  quantity: number;
  uom: string;
}

export interface MaterialListSummary {
  totalPieces: number;
  totalAreaM2: number;
  materials: MaterialTotalSummary[];
  pieces: MaterialPieceSummary[];
  edgeBands: MaterialEdgeBandSummary[];
  hardware: MaterialHardwareSummary[];
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function edgeBandingLengthMm(piece: CutPiece): number {
  const edges: EdgeBanding | undefined = piece.edgeBanding;
  if (!edges) return 0;
  let length = 0;
  if (edges.top) length += piece.widthMm;
  if (edges.bottom) length += piece.widthMm;
  if (edges.left) length += piece.heightMm;
  if (edges.right) length += piece.heightMm;
  return length;
}

function resolveBand(
  piece: CutPiece,
  catalog: Catalog,
  materialDefaultBandId: string | undefined
): { id: string; label: string } {
  const bandId = piece.edgeBandId ?? materialDefaultBandId;
  const band = bandId
    ? catalog.edgeBands.find((item) => item.id === bandId || item.code === bandId)
    : undefined;
  return band
    ? { id: band.id, label: band.label }
    : { id: bandId ?? "global", label: "Canto estándar" };
}

function normalizedGroupLabel(labels: string[]): string {
  const unique = [...new Set(labels)];
  if (unique.length <= 1) return unique[0] ?? "";
  const simplify = (value: string) =>
    value
      .replace(/\s+(izq\.|der\.)$/i, "")
      .replace(/^Cajón\s+\d+\s*-\s*/i, "")
      .replace(/\s*-\s*\d+$/, "")
      .replace(/\s+\d+$/, "")
      .trim();
  const simplified = [...new Set(unique.map(simplify))];
  if (simplified.length === 1) return simplified[0]!;
  return `${unique[0]} (+${unique.length - 1} ${unique.length === 2 ? "variante" : "variantes"})`;
}

/**
 * Consolidado de materiales y piezas agrupadas para la UI del configurador.
 * No incluye precios ni costos; agrupa piezas idénticas (material, espesor, medidas,
 * veta, canto y tipo de canto) sumando su cantidad.
 */
export function summarizeMaterials(
  model: FurnitureModel,
  catalog: Catalog,
  state: ConfiguratorState
): MaterialListSummary {
  const pieces = buildCutPieces(model, catalog, state);
  const grouped = new Map<string, MaterialPieceSummary>();
  const materialTotals = new Map<string, MaterialTotalSummary>();
  const edgeBandTotals = new Map<string, MaterialEdgeBandSummary>();
  let totalPieces = 0;
  let totalAreaM2 = 0;

  for (const piece of pieces) {
    const material = requireMaterial(catalog, piece.materialId);
    const edges = piece.edgeBanding ?? {};
    const edgeLengthMm = edgeBandingLengthMm(piece);
    const band = edgeLengthMm > 0 ? resolveBand(piece, catalog, material.defaultEdgeBandId) : undefined;
    const areaM2 = (piece.widthMm * piece.heightMm) / 1_000_000;
    const key = [
      piece.materialId,
      piece.thicknessMm,
      piece.widthMm,
      piece.heightMm,
      piece.grain,
      edges.top ? "t" : "",
      edges.bottom ? "b" : "",
      edges.left ? "l" : "",
      edges.right ? "r" : "",
      band?.id ?? "",
    ].join("|");
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.totalAreaM2 = round3(existing.totalAreaM2 + areaM2);
      if (!existing.labels.includes(piece.label)) existing.labels.push(piece.label);
    } else {
      grouped.set(key, {
        key,
        label: piece.label,
        labels: [piece.label],
        materialId: material.id,
        materialCode: material.code,
        materialLabel: material.label,
        materialColorHex: material.colorHex,
        thicknessMm: piece.thicknessMm,
        widthMm: piece.widthMm,
        heightMm: piece.heightMm,
        grain: piece.grain,
        ...(band ? { edgeBandId: band.id, edgeBandLabel: band.label } : {}),
        edgeLengthMm,
        quantity: 1,
        areaM2: round3(areaM2),
        totalAreaM2: round3(areaM2),
      });
    }
    const materialKey = `${material.id}|${piece.thicknessMm}`;
    const materialRow = materialTotals.get(materialKey);
    if (materialRow) {
      materialRow.pieceCount += 1;
      materialRow.areaM2 = round3(materialRow.areaM2 + areaM2);
    } else {
      materialTotals.set(materialKey, {
        materialId: material.id,
        materialCode: material.code,
        materialLabel: material.label,
        materialColorHex: material.colorHex,
        thicknessMm: piece.thicknessMm,
        pieceCount: 1,
        areaM2: round3(areaM2),
      });
    }
    if (band && edgeLengthMm > 0) {
      const edgeRow = edgeBandTotals.get(band.id);
      if (edgeRow) edgeRow.lengthM = round3(edgeRow.lengthM + edgeLengthMm / 1000);
      else {
        edgeBandTotals.set(band.id, {
          edgeBandId: band.id,
          label: band.label,
          lengthM: round3(edgeLengthMm / 1000),
        });
      }
    }
    totalPieces += 1;
    totalAreaM2 += areaM2;
  }

  const hardwareMap = new Map<string, { quantity: number; uom: string }>();
  for (const placement of model.hardwarePlacements ?? []) {
    if (!placement.hardwareId || placement.quantity <= 0) continue;
    const current = hardwareMap.get(placement.hardwareId) ?? {
      quantity: 0,
      uom: placement.unit,
    };
    current.quantity += placement.quantity;
    hardwareMap.set(placement.hardwareId, current);
  }
  const hardware: MaterialHardwareSummary[] = [...hardwareMap.entries()]
    .map(([hardwareId, info]) => {
      const spec = catalog.hardware.find((item) => item.id === hardwareId);
      return {
        hardwareId,
        label: spec?.label ?? hardwareId,
        quantity: Math.round(info.quantity * 1000) / 1000,
        uom: spec?.uom ?? info.uom,
      };
    })
    .filter((line) => line.quantity > 0)
    .sort((a, b) => compareText(a.hardwareId, b.hardwareId));

  return {
    totalPieces,
    totalAreaM2: round3(totalAreaM2),
    materials: [...materialTotals.values()].sort(
      (a, b) => compareText(a.materialCode, b.materialCode) || a.thicknessMm - b.thicknessMm
    ),
    pieces: [...grouped.values()]
      .map((piece) => ({ ...piece, label: normalizedGroupLabel(piece.labels) }))
      .sort(
        (a, b) =>
          compareText(a.materialCode, b.materialCode) ||
          a.thicknessMm - b.thicknessMm ||
          b.heightMm - a.heightMm ||
          b.widthMm - a.widthMm ||
          compareText(a.key, b.key)
      ),
    edgeBands: [...edgeBandTotals.values()].sort((a, b) =>
      compareText(a.edgeBandId, b.edgeBandId)
    ),
    hardware,
  };
}
