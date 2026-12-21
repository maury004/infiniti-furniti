import { requireHardware, requireMaterial } from "./catalog";
import { solveGeometry, type FurnitureModel } from "./geometry";
import type { Catalog, ConfiguratorState, EdgeBandSpec, HardwareSpec, MaterialSpec } from "./schema";
import type { CutPiece, GrainAxis } from "./nesting";

export interface HardwareLine {
  hardwareId: string;
  label: string;
  qty: number;
  unitPriceCents: number;
  totalCents: number;
  weightKg: number;
}

export interface QuoteTotals {
  currency: string;
  materialCostCents: number;
  edgeBandingCostCents: number;
  hardwareCostCents: number;
  marginCents: number;
  subtotalCents: number;
  totalCents: number;
  weightKg: number;
}

export interface BomResult {
  pieces: CutPiece[];
  hardware: HardwareLine[];
  totals: QuoteTotals;
  weightKg: number;
  panelCount: number;
  totalAreaM2: number;
}

function edgeLengthMm(piece: CutPiece): number {
  const edges = piece.edgeBanding;
  if (!edges) return 0;
  let length = 0;
  if (edges.top) length += piece.widthMm;
  if (edges.bottom) length += piece.widthMm;
  if (edges.left) length += piece.heightMm;
  if (edges.right) length += piece.heightMm;
  return length;
}

function resolveEdgeBandPrice(
  piece: CutPiece,
  material: MaterialSpec,
  catalog: Catalog,
  edgeBandById: Map<string, EdgeBandSpec>
): number {
  const bandId = piece.edgeBandId ?? material.defaultEdgeBandId;
  if (bandId) {
    const band = edgeBandById.get(bandId);
    if (band) return band.pricePerMeterCents;
  }
  return catalog.pricing.edgeBandingPricePerMeterCents;
}

function computeTotals(
  pieces: CutPiece[],
  catalog: Catalog,
  hardwareQty: number,
  hardware: HardwareSpec,
  materialByBomId: Map<string, MaterialSpec>
): BomResult {
  const edgeBandById = new Map<string, EdgeBandSpec>(
    (catalog.edgeBands ?? []).map((band) => [band.id, band])
  );
  let materialAccum = 0;
  let edgeAccum = 0;
  let panelWeight = 0;
  let totalAreaM2 = 0;

  for (const piece of pieces) {
    const material = materialByBomId.get(piece.materialId);
    if (!material) throw new Error(`Material ausente en BOM: ${piece.materialId}`);
    const areaM2 = (piece.widthMm * piece.heightMm) * 1e-6;
    totalAreaM2 += areaM2;
    materialAccum += areaM2 * material.pricePerM2Cents;
    const volumeM3 = areaM2 * (piece.thicknessMm / 1000);
    panelWeight += volumeM3 * material.densityKgM3;
    const edgeMm = edgeLengthMm(piece);
    if (edgeMm > 0) {
      const pricePerMeterCents = resolveEdgeBandPrice(piece, material, catalog, edgeBandById);
      edgeAccum += (edgeMm / 1000) * pricePerMeterCents;
    }
  }

  const hardwareCostCents = hardwareQty * hardware.unitPriceCents;
  const hardwareWeightKg = hardwareQty * hardware.weightKg;
  const materialCostCents = Math.round(materialAccum);
  const edgeBandingCostCents = Math.round(edgeAccum);
  const subtotalCents = materialCostCents + edgeBandingCostCents + hardwareCostCents;
  const marginCents = Math.round((subtotalCents * catalog.pricing.marginPct) / 100);
  const totalCents = subtotalCents + marginCents;
  const weightKg = Math.round((panelWeight + hardwareWeightKg) * 100) / 100;

  const hardwareLines: HardwareLine[] =
    hardwareQty > 0
      ? [
          {
            hardwareId: hardware.id,
            label: hardware.label,
            qty: hardwareQty,
            unitPriceCents: hardware.unitPriceCents,
            totalCents: hardwareCostCents,
            weightKg: Math.round(hardwareWeightKg * 100) / 100,
          },
        ]
      : [];

  return {
    pieces,
    hardware: hardwareLines,
    totals: {
      currency: catalog.currency,
      materialCostCents,
      edgeBandingCostCents,
      hardwareCostCents,
      marginCents,
      subtotalCents,
      totalCents,
      weightKg,
    },
    weightKg,
    panelCount: pieces.length,
    totalAreaM2: Math.round(totalAreaM2 * 1000) / 1000,
  };
}

export function buildBom(
  model: FurnitureModel,
  catalog: Catalog,
  state: ConfiguratorState
): BomResult {
  const materialByBomId = new Map<string, MaterialSpec>();
  for (const panel of model.panels) {
    if (!materialByBomId.has(panel.materialId)) {
      materialByBomId.set(panel.materialId, requireMaterial(catalog, panel.materialId));
    }
  }
  const hardware = requireHardware(catalog, state.materials.hardwareId);

  const pieces: CutPiece[] = model.panels.map((panel) => {
    const material = requireMaterial(catalog, panel.materialId);
    const piece: CutPiece = {
      id: panel.id,
      label: panel.label,
      materialId: panel.materialId,
      thicknessMm: panel.thicknessMm,
      widthMm: panel.flat.widthMm,
      heightMm: panel.flat.heightMm,
      grain: panel.grain as GrainAxis,
      allowGrainRotation: false,
      edgeBanding: panel.edgeBanding,
    };
    if (material.defaultEdgeBandId) {
      piece.edgeBandId = material.defaultEdgeBandId;
    }
    return piece;
  });

  const hardwareQty = state.interior.drawersCount;
  return computeTotals(pieces, catalog, hardwareQty, hardware, materialByBomId);
}

export function buildCutPiecesFromState(
  state: ConfiguratorState,
  catalog: Catalog
): CutPiece[] {
  const model = solveGeometry(state, catalog);
  return buildBom(model, catalog, state).pieces;
}
