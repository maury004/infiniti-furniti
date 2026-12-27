import { buildBom, type FabricationOperationLine } from "./bom";
import { findArchetype, materialTypeLabel, requireMaterial } from "./catalog";
import { solveGeometry } from "./geometry";
import { optimizeFurnitureCuts, type CutPlanSummary, type GrainAxis } from "./nesting";
import type { Catalog, ConfiguratorState, MaterialSpec, UnitSystem } from "./schema";

export class ManufacturingSnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ManufacturingSnapshotError";
  }
}

export type ManufacturingUom = "m2" | "m" | "unit";
export type ManufacturingComponentKind = "material" | "edgeBand" | "hardware";

export interface ManufacturingComponentSnapshot {
  kind: ManufacturingComponentKind;
  code: string;
  label: string;
  uom: ManufacturingUom;
  quantity: number;
  materialType?: string;
  thicknessMm?: number;
}

export interface ManufacturingMaterialSnapshot {
  code: string;
  label: string;
  type: string;
  typeLabel: string;
  colorHex: string;
  thicknessMm: number;
  boardWidthMm: number;
  boardHeightMm: number;
}

export interface ManufacturingPieceSnapshot {
  id: string;
  label: string;
  materialId: string;
  materialCode: string;
  materialType: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  grain: GrainAxis;
  edgeLengthMm: number;
  edgeBanding: {
    top: boolean;
    bottom: boolean;
    left: boolean;
    right: boolean;
  };
  edgeBandId?: string;
}

export interface ManufacturingSheetSnapshot {
  boardId: string;
  materialId: string;
  thicknessMm: number;
  boardWidthMm: number;
  boardHeightMm: number;
  isRemnant: boolean;
  boardSizeId?: string;
  boardLabel?: string;
  boardLot?: string;
  utilizationPct: number;
  wasteAreaMm2: number;
  placements: Array<{
    pieceId: string;
    label: string;
    x: number;
    y: number;
    widthMm: number;
    heightMm: number;
    rotated: boolean;
  }>;
  leftoverRemnants: Array<{
    x: number;
    y: number;
    widthMm: number;
    heightMm: number;
  }>;
}

export interface ManufacturingSnapshot {
  schemaVersion: "1.0.0";
  catalogVersion: string;
  pricingVersion: string;
  displayName: string;
  archetype: string;
  archetypeLabel: string;
  units: UnitSystem;
  dimensions: {
    widthCm: number;
    depthCm: number;
    heightLeftCm: number;
    heightRightCm: number;
  };
  interior: {
    shelvesCount: number;
    verticalDivisionsPerShelf: number;
    drawersCount: number;
    drawerGapMm: number;
    doorsMode: string;
  };
  materials: ManufacturingMaterialSnapshot[];
  materialTypeIds: string[];
  accessories: Array<{
    role: string;
    hardwareCode: string;
    label: string;
    quantity: number;
    uom: string;
  }>;
  needsFinishing: boolean;
  pieces: ManufacturingPieceSnapshot[];
  cutPlan: {
    summary: CutPlanSummary;
    sheets: ManufacturingSheetSnapshot[];
  };
  components: ManufacturingComponentSnapshot[];
  totals: {
    panelCount: number;
    totalAreaM2: number;
    weightKg: number;
    boardCount: number;
    freshBoardCount: number;
    remnantBoardCount: number;
    boardAreaM2: number;
    wasteAreaM2: number;
    utilizationPct: number;
  };
  costs: {
    currency: string;
    materialCostCents: number;
    edgeBandingCostCents: number;
    hardwareCostCents: number;
    materialsSubtotalCents: number;
    fabricationOperationsCents: number;
    fabricationFeeFixedCents: number;
    fabricationFeeCents: number;
    costTotalCents: number;
    marginPct: number;
    marginCents: number;
    roundingRule?: string;
    roundingAdjustmentCents?: number;
    totalCents: number;
    operations: FabricationOperationLine[];
    boardsCostCents?: number;
    offcutsCostCents?: number;
    boards?: unknown[];
    offcuts?: unknown[];
    edgeBands?: unknown[];
    hardware?: unknown[];
    drawers?: unknown[];
    doors?: unknown[];
    breakdown?: unknown;
  };
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function edgeLengthMm(piece: {
  widthMm: number;
  heightMm: number;
  edgeBanding?: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };
}): number {
  const edges = piece.edgeBanding;
  if (!edges) return 0;
  let length = 0;
  if (edges.top) length += piece.widthMm;
  if (edges.bottom) length += piece.widthMm;
  if (edges.left) length += piece.heightMm;
  if (edges.right) length += piece.heightMm;
  return length;
}

/** Serialización JSON canónica (claves ordenadas, sin espacios) para hashes estables. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item === undefined ? null : item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort(compareText);
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(",")}}`;
}

export function describeManufacturingConfiguration(
  state: ConfiguratorState,
  catalog: Catalog
): string {
  const { widthCm, depthCm, heightLeftCm, heightRightCm } = state.dimensions;
  const archetype = findArchetype(catalog, state.archetype);
  const name = archetype?.label ?? state.archetype;
  const heights = heightLeftCm === heightRightCm ? `${heightLeftCm}` : `${heightLeftCm}/${heightRightCm}`;
  return `${name} ${widthCm}×${depthCm}×${heights} cm`;
}

function effectiveBoard(material: MaterialSpec, catalog: Catalog): { widthMm: number; heightMm: number } {
  return {
    widthMm: material.boardWidthMm ?? catalog.pricing.defaultBoardWidthMm,
    heightMm: material.boardHeightMm ?? catalog.pricing.defaultBoardHeightMm,
  };
}

/**
 * Construye el snapshot determinista de fabricación a partir del estado validado
 * y el catálogo. El mismo estado + catálogo produce siempre el mismo JSON canónico.
 */
export function buildManufacturingSnapshot(
  state: ConfiguratorState,
  catalog: Catalog
): ManufacturingSnapshot {
  const model = solveGeometry(state, catalog);
  const bom = buildBom(model, catalog, state);
  const cutPlan = optimizeFurnitureCuts(bom.pieces, {
    pricing: {
      kerfMm: catalog.pricing.kerfMm,
      minRemnantWidthMm: catalog.pricing.minRemnantWidthMm,
      minRemnantHeightMm: catalog.pricing.minRemnantHeightMm,
      defaultBoardWidthMm: catalog.pricing.defaultBoardWidthMm,
      defaultBoardHeightMm: catalog.pricing.defaultBoardHeightMm,
    },
    offcuts: catalog.offcuts,
    materials: catalog.materials.map((material) => ({
      id: material.id,
      boardWidthMm: material.boardWidthMm,
      boardHeightMm: material.boardHeightMm,
      pricePerM2Cents: material.pricePerM2Cents,
      boardSizes: material.boardSizes,
    })),
  });

  if (cutPlan.unplaced.length > 0) {
    throw new ManufacturingSnapshotError(
      `El despiece tiene ${cutPlan.unplaced.length} pieza(s) que no caben en los tableros disponibles.`
    );
  }

  const pieces: ManufacturingPieceSnapshot[] = bom.pieces.map((raw) => {
    const material = requireMaterial(catalog, raw.materialId);
    const edgeLength = edgeLengthMm(raw);
    const edges = raw.edgeBanding ?? {};
    const resolvedBandId =
      edgeLength > 0
        ? raw.edgeBandId ?? material.defaultEdgeBandId ?? catalog.edgeBands[0]?.id
        : undefined;
    const piece: ManufacturingPieceSnapshot = {
      id: raw.id,
      label: raw.label,
      materialId: raw.materialId,
      materialCode: material.code,
      materialType: material.type,
      thicknessMm: raw.thicknessMm,
      widthMm: raw.widthMm,
      heightMm: raw.heightMm,
      grain: raw.grain,
      edgeLengthMm: edgeLength,
      edgeBanding: {
        top: Boolean(edges.top),
        bottom: Boolean(edges.bottom),
        left: Boolean(edges.left),
        right: Boolean(edges.right),
      },
    };
    if (resolvedBandId) piece.edgeBandId = resolvedBandId;
    return piece;
  });

  const usedMaterialIds = new Set(pieces.map((piece) => piece.materialId));
  const usedMaterials = [...usedMaterialIds]
    .map((id) => requireMaterial(catalog, id))
    .sort((a, b) => compareText(a.code, b.code));

  const materials: ManufacturingMaterialSnapshot[] = usedMaterials.map((material) => {
    const board = effectiveBoard(material, catalog);
    return {
      code: material.code,
      label: material.label,
      type: material.type,
      typeLabel: materialTypeLabel(catalog, material),
      colorHex: material.colorHex,
      thicknessMm: material.thicknessMm,
      boardWidthMm: board.widthMm,
      boardHeightMm: board.heightMm,
    };
  });

  const edgeBandByIdNormalized = new Map(
    catalog.edgeBands.map((band) => [band.id, band])
  );
  const materialTypeSet = new Set<string>();
  const materialAreaM2 = new Map<string, number>();
  const edgeBandLengthM = new Map<string, number>();

  for (const material of usedMaterials) {
    materialTypeSet.add(material.type);
  }

  for (const sheet of cutPlan.sheets) {
    const areaM2 = (sheet.boardWidthMm * sheet.boardHeightMm) / 1_000_000;
    materialAreaM2.set(sheet.materialId, (materialAreaM2.get(sheet.materialId) ?? 0) + areaM2);
  }

  for (const piece of pieces) {
    if (piece.edgeLengthMm <= 0) continue;
    const bandId = piece.edgeBandId;
    if (!bandId) continue;
    const band = edgeBandByIdNormalized.get(bandId);
    if (!band) continue;
    edgeBandLengthM.set(band.id, (edgeBandLengthM.get(band.id) ?? 0) + piece.edgeLengthMm / 1000);
  }

  const components: ManufacturingComponentSnapshot[] = [];
  for (const material of usedMaterials) {
    const area = materialAreaM2.get(material.id) ?? 0;
    if (area <= 0) continue;
    components.push({
      kind: "material",
      code: material.code,
      label: material.label,
      uom: "m2",
      quantity: round3(area),
      materialType: material.type,
      thicknessMm: material.thicknessMm,
    });
  }
  for (const [bandId, lengthM] of edgeBandLengthM) {
    const band = edgeBandByIdNormalized.get(bandId);
    if (!band || lengthM <= 0) continue;
    components.push({
      kind: "edgeBand",
      code: band.code,
      label: band.label,
      uom: "m",
      quantity: round3(lengthM),
    });
  }
  for (const line of bom.hardware) {
    components.push({
      kind: "hardware",
      code: line.hardwareId,
      label: line.label,
      uom: line.uom === "m" ? "m" : "unit",
      quantity: round3(line.qty),
    });
  }
  const kindOrder: Record<ManufacturingComponentKind, number> = {
    material: 0,
    edgeBand: 1,
    hardware: 2,
  };
  components.sort(
    (a, b) => kindOrder[a.kind] - kindOrder[b.kind] || compareText(a.code, b.code)
  );

  const sheets: ManufacturingSheetSnapshot[] = cutPlan.sheets.map((sheet) => {
    const row: ManufacturingSheetSnapshot = {
      boardId: sheet.boardId,
      materialId: sheet.materialId,
      thicknessMm: sheet.thicknessMm,
      boardWidthMm: sheet.boardWidthMm,
      boardHeightMm: sheet.boardHeightMm,
      isRemnant: sheet.isRemnant,
      utilizationPct: sheet.utilizationPct,
      wasteAreaMm2: sheet.wasteAreaMm2,
      placements: sheet.placements.map((placement) => ({
        pieceId: placement.pieceId,
        label: placement.label,
        x: placement.x,
        y: placement.y,
        widthMm: placement.widthMm,
        heightMm: placement.heightMm,
        rotated: placement.rotated,
      })),
      leftoverRemnants: sheet.leftoverRemnants.map((remnant) => ({
        x: remnant.x,
        y: remnant.y,
        widthMm: remnant.widthMm,
        heightMm: remnant.heightMm,
      })),
    };
    if (sheet.boardSizeId) row.boardSizeId = sheet.boardSizeId;
    if (sheet.boardLabel) row.boardLabel = sheet.boardLabel;
    if (sheet.boardLot) row.boardLot = sheet.boardLot;
    return row;
  });

  const archetype = findArchetype(catalog, state.archetype);
  const summary = cutPlan.summary;
  const materialTypeIds = [...materialTypeSet].sort(compareText);

  return {
    schemaVersion: "1.0.0",
    catalogVersion: catalog.version,
    pricingVersion: bom.breakdown.pricingVersion,
    displayName: describeManufacturingConfiguration(state, catalog),
    archetype: state.archetype,
    archetypeLabel: archetype?.label ?? state.archetype,
    units: state.units,
    dimensions: {
      widthCm: state.dimensions.widthCm,
      depthCm: state.dimensions.depthCm,
      heightLeftCm: state.dimensions.heightLeftCm,
      heightRightCm: state.dimensions.heightRightCm,
    },
    interior: {
      shelvesCount: state.params.interior.shelvesCount,
      verticalDivisionsPerShelf: state.params.interior.verticalDivisionsPerShelf,
      drawersCount: state.params.interior.drawersCount,
      drawerGapMm: state.params.interior.drawerGapMm,
      doorsMode: state.params.doors?.mode ?? "none",
    },
    materials,
    materialTypeIds,
    accessories: model.accessories.map((placement) => {
      const hardware = catalog.hardware.find((item) => item.id === placement.hardwareId);
      return {
        role: placement.role,
        hardwareCode: placement.hardwareId,
        label: hardware?.label ?? placement.hardwareId,
        quantity: round3(placement.quantity),
        uom: placement.unit,
      };
    }),
    needsFinishing: pieces.some((piece) => piece.edgeLengthMm > 0),
    pieces,
    cutPlan: {
      summary,
      sheets,
    },
    components,
    totals: {
      panelCount: bom.panelCount,
      totalAreaM2: bom.totalAreaM2,
      weightKg: bom.weightKg,
      boardCount: summary.sheetCount,
      freshBoardCount: summary.freshSheetCount,
      remnantBoardCount: summary.remnantSheetCount,
      boardAreaM2: round3(summary.boardAreaMm2 / 1_000_000),
      wasteAreaM2: round3(summary.wasteAreaMm2 / 1_000_000),
      utilizationPct: summary.utilizationPct,
    },
    costs: {
      currency: catalog.currency,
      materialCostCents: bom.totals.materialCostCents,
      edgeBandingCostCents: bom.totals.edgeBandingCostCents,
      hardwareCostCents: bom.totals.hardwareCostCents,
      materialsSubtotalCents: bom.totals.subtotalCents,
      fabricationOperationsCents: bom.totals.fabricationOperationsCents,
      fabricationFeeFixedCents: bom.totals.fabricationFeeFixedCents,
      fabricationFeeCents: bom.totals.fabricationFeeCents,
      costTotalCents: bom.totals.costTotalCents,
      marginPct: catalog.pricing.marginPct,
      marginCents: bom.totals.marginCents,
      roundingRule: bom.breakdown.roundingRule,
      roundingAdjustmentCents: bom.breakdown.roundingAdjustmentCents,
      totalCents: bom.totals.totalCents,
      operations: bom.fabricationOperations,
      boardsCostCents: bom.breakdown.boardsCostCents,
      offcutsCostCents: bom.breakdown.offcutsCostCents,
      boards: bom.breakdown.boards,
      offcuts: bom.breakdown.offcuts,
      edgeBands: bom.breakdown.edgeBands,
      hardware: bom.breakdown.hardware,
      drawers: bom.breakdown.drawers,
      doors: bom.breakdown.doors,
      breakdown: bom.breakdown,
    },
  };
}
