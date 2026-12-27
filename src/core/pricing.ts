import { z } from "zod";
import { requireHardware, requireMaterial } from "./catalog";
import type { FurnitureModel } from "./geometry";
import {
  optimizeFurnitureCuts,
  type CutPiece,
  type GrainAxis,
} from "./nesting";
import type {
  ArchetypeSpec,
  Catalog,
  ConfiguratorState,
  DrawerTypeSpec,
  DoorHardwareRuleSpec,
  DoorHardwareStyle,
  EdgeBandSpec,
  FabricationOperationSpec,
  HardwareSpec,
  MaterialSpec,
  PricingConfig,
} from "./schema";

export interface HardwareLine {
  hardwareId: string;
  label: string;
  qty: number;
  uom: HardwareSpec["uom"];
  category: HardwareSpec["category"];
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
  fabricationOperationsCents: number;
  fabricationFeeFixedCents: number;
  fabricationFeeCents: number;
  costTotalCents: number;
  roundingRule?: string;
  roundingAdjustmentCents?: number;
  materialCostMode?: string;
  pricingVersion?: string;
}

export interface FabricationOperationLine {
  code: string;
  label: string;
  minutes: number;
  costPerHourCents: number;
  costCents: number;
  materialType?: string;
  component?: string;
  visibility?: "internal";
}

export interface BoardCostLine {
  materialId: string;
  materialCode: string;
  thicknessMm: number;
  boardCount: number;
  boardSizeId?: string;
  boardLabel?: string;
  boardLot?: string;
  /** Superficie facturada (m²): usada en `used_area`, completa en `sheet_usage` y neta en `net_area`. */
  areaM2: number;
  /** Superficie realmente ocupada por piezas en los tableros (m²). */
  usedAreaM2?: number;
  /** Superficie total de los tableros abiertos (m²). */
  boardAreaM2?: number;
  costCents: number;
}

export interface OffcutCostLine {
  materialId: string;
  materialCode: string;
  thicknessMm: number;
  offcutCount: number;
  /** Superficie facturada (m²): usada en `used_area`, completa en `sheet_usage`. */
  areaM2: number;
  usedAreaM2?: number;
  boardAreaM2?: number;
  costCents: number;
}

export interface EdgeBandCostLine {
  edgeBandId: string;
  edgeBandCode: string;
  label: string;
  lengthM: number;
  pricePerMeterCents: number;
  wastePct: number;
  costCents: number;
}

export interface DrawerCostLine {
  drawerTypeId: string;
  label: string;
  quantity: number;
  slideHardwareId?: string;
  handleHardwareId?: string;
  assemblyMinutes: number;
  assemblyCostCents: number;
  boxPieces: number;
}

export interface DoorCostLine {
  ruleId: string;
  label: string;
  style: DoorHardwareStyle;
  quantity: number;
  assemblyMinutes: number;
  assemblyCostCents: number;
}

export interface CostBreakdown {
  visibility: "internal";
  pricingVersion: string;
  currency: string;
  materialCostMode: PricingConfig["materialCostMode"];
  materialCostCents: number;
  boardsCostCents: number;
  offcutsCostCents: number;
  edgeBandingCostCents: number;
  hardwareCostCents: number;
  subtotalCents: number;
  boards: BoardCostLine[];
  offcuts: OffcutCostLine[];
  edgeBands: EdgeBandCostLine[];
  hardware: HardwareLine[];
  drawers: DrawerCostLine[];
  doors: DoorCostLine[];
  operations: FabricationOperationLine[];
  fabricationOperationsCents: number;
  fabricationFeeFixedCents: number;
  fabricationFeeCents: number;
  costTotalCents: number;
  marginPct: number;
  marginCents: number;
  roundingRule: PricingConfig["roundingRule"];
  roundingAdjustmentCents: number;
  totalCents: number;
  weightKg: number;
  panelCount: number;
  totalAreaM2: number;
}

export interface PricingResult {
  pieces: CutPiece[];
  hardware: HardwareLine[];
  breakdown: CostBreakdown;
  totals: QuoteTotals;
  fabricationOperations: FabricationOperationLine[];
  weightKg: number;
  panelCount: number;
  totalAreaM2: number;
}

export interface PublicQuote {
  totalCents: number;
  currency: string;
  weightKg: number;
  taxIncluded: false;
  pricingVersion: string;
  valid: true;
  warnings?: string[];
}

export const PublicQuoteSchema = z.object({
  totalCents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  weightKg: z.number().nonnegative(),
  taxIncluded: z.literal(false),
  pricingVersion: z.string().min(1),
  valid: z.literal(true),
  warnings: z.array(z.string()).optional(),
});

export interface PublicQuoteError {
  valid: false;
  errors: Array<{ code: string; message: string; field?: string }>;
  taxIncluded: false;
  pricingVersion: string;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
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

function pieceHasEdgeBanding(piece: CutPiece): boolean {
  const edges = piece.edgeBanding;
  return Boolean(edges?.top || edges?.bottom || edges?.left || edges?.right);
}

function resolveEdgeBandPrice(
  piece: CutPiece,
  material: MaterialSpec,
  catalog: Catalog,
  edgeBandById: Map<string, EdgeBandSpec>
): { bandId: string; pricePerMeterCents: number; label: string; code: string } {
  const bandId = piece.edgeBandId ?? material.defaultEdgeBandId;
  if (bandId) {
    const band = edgeBandById.get(bandId);
    if (band) {
      return {
        bandId: band.id,
        pricePerMeterCents: band.pricePerMeterCents,
        label: band.label,
        code: band.code,
      };
    }
  }
  return {
    bandId: "global",
    pricePerMeterCents: catalog.pricing.edgeBandingPricePerMeterCents,
    label: "Canto global",
    code: "global",
  };
}

function buildPiecesFromModel(model: FurnitureModel, catalog: Catalog): CutPiece[] {
  return model.panels.map((panel) => {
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
    if (material.defaultEdgeBandId) piece.edgeBandId = material.defaultEdgeBandId;
    return piece;
  });
}

function resolveDrawerType(
  catalog: Catalog,
  state: ConfiguratorState
): DrawerTypeSpec {
  const types = (catalog.drawerTypes ?? []).filter((item) => item.active !== false);
  const requested =
    (state.params.interior as { drawerTypeId?: string }).drawerTypeId ??
    catalog.archetypes.find(
      (archetype) =>
        archetype.id === state.archetype || archetype.code === state.archetype
    )?.defaultDrawerTypeId;
  if (requested) {
    const found = types.find((item) => item.id === requested || item.code === requested);
    if (found) return found;
  }
  const byHardware = types.find(
    (item) => item.slideHardwareId === state.materials.hardwareId
  );
  if (byHardware) return byHardware;
  if (types.length > 0) return types[0]!;
  return {
    id: "default-drawer",
    code: "default-drawer",
    label: "Cajón estándar",
    slideHardwareId: state.materials.hardwareId,
    slideQty: 1,
    handleHardwareId: undefined,
    handleQty: 0,
    boxMaterialId: undefined,
    boxThicknessMm: undefined,
    boxHeightMm: undefined,
    assemblyDurationMinutes: 0,
    active: true,
  };
}

function buildDrawerBoxPieces(
  model: FurnitureModel,
  catalog: Catalog,
  drawerType: DrawerTypeSpec,
  drawerFronts: FurnitureModel["panels"]
): CutPiece[] {
  const drawerBoxPieces: CutPiece[] = [];
  const drawerBoxMaterial = drawerType.boxMaterialId
    ? catalog.materials.find(
        (material) =>
          material.id === drawerType.boxMaterialId || material.code === drawerType.boxMaterialId
      )
    : undefined;
  if (!drawerType.boxMaterialId || !drawerBoxMaterial || !drawerType.boxHeightMm) {
    return drawerBoxPieces;
  }
  const boxThickness = drawerType.boxThicknessMm ?? 12;
  const boxHeight = drawerType.boxHeightMm;
  const boxDepth = Math.max(150, Math.min(550, model.boundsMm.depthMm - 80));
  drawerFronts.forEach((front, index) => {
    const frontW = front.flat.widthMm;
    const innerW = Math.max(60, frontW - 2 * boxThickness - 20);
    const prefix = `${front.id}-box`;
    const labelPrefix = `Cajón ${index + 1} - caja`;
    const grain: GrainAxis = "horizontal";
    drawerBoxPieces.push(
      {
        id: `${prefix}-left`,
        label: `${labelPrefix} lateral izq.`,
        materialId: drawerBoxMaterial.id,
        thicknessMm: boxThickness,
        widthMm: Math.max(1, Math.round(boxDepth)),
        heightMm: Math.max(1, Math.round(boxHeight)),
        grain,
        edgeBanding: { top: true },
      },
      {
        id: `${prefix}-right`,
        label: `${labelPrefix} lateral der.`,
        materialId: drawerBoxMaterial.id,
        thicknessMm: boxThickness,
        widthMm: Math.max(1, Math.round(boxDepth)),
        heightMm: Math.max(1, Math.round(boxHeight)),
        grain,
        edgeBanding: { top: true },
      },
      {
        id: `${prefix}-back`,
        label: `${labelPrefix} trasera`,
        materialId: drawerBoxMaterial.id,
        thicknessMm: boxThickness,
        widthMm: Math.max(1, Math.round(innerW)),
        heightMm: Math.max(1, Math.round(boxHeight)),
        grain,
      },
      {
        id: `${prefix}-bottom`,
        label: `${labelPrefix} fondo`,
        materialId: drawerBoxMaterial.id,
        thicknessMm: boxThickness,
        widthMm: Math.max(1, Math.round(innerW)),
        heightMm: Math.max(1, Math.round(boxDepth)),
        grain,
      }
    );
  });
  for (const piece of drawerBoxPieces) {
    const material = requireMaterial(catalog, piece.materialId);
    if (material.defaultEdgeBandId) piece.edgeBandId = material.defaultEdgeBandId;
  }
  return drawerBoxPieces;
}

/** Piezas de corte completas (paneles de geometría + cajas de cajón) sin calcular costos. */
export function buildCutPieces(
  model: FurnitureModel,
  catalog: Catalog,
  state: ConfiguratorState
): CutPiece[] {
  const pieces = buildPiecesFromModel(model, catalog);
  const drawerFronts = model.panels.filter((panel) => panel.role === "drawer_front");
  const drawerType = resolveDrawerType(catalog, state);
  for (const piece of buildDrawerBoxPieces(model, catalog, drawerType, drawerFronts)) {
    pieces.push(piece);
  }
  return pieces;
}

function hardwareByCategory(
  catalog: Catalog,
  category: HardwareSpec["category"]
): HardwareSpec | undefined {
  return catalog.hardware.find((item) => item.category === category);
}

function hardwareByCode(catalog: Catalog, code: string): HardwareSpec | undefined {
  return catalog.hardware.find((item) => item.id === code);
}

function resolveDoorRule(
  catalog: Catalog,
  style: DoorHardwareStyle,
  heightMm: number,
  widthMm: number
): DoorHardwareRuleSpec {
  const rules = (catalog.doorHardwareRules ?? [])
    .filter(
      (rule) =>
        rule.active !== false &&
        rule.style === style &&
        heightMm >= rule.minHeightMm &&
        heightMm <= rule.maxHeightMm &&
        widthMm >= rule.minWidthMm &&
        widthMm <= rule.maxWidthMm
    )
    .sort((a, b) => compareText(a.code, b.code));
  if (rules.length > 0) return rules[0]!;
  const hinge = hardwareByCategory(catalog, "hinge");
  const handle = hardwareByCategory(catalog, "handle");
  const slide = hardwareByCode(catalog, "slide-door-kit") ?? hardwareByCategory(catalog, "slide");
  if (style === "sliding") {
    return {
      id: "fallback-sliding",
      code: "fallback-sliding",
      label: "Kit corredera",
      style: "sliding",
      minHeightMm: 0,
      maxHeightMm: 100000,
      minWidthMm: 0,
      maxWidthMm: 100000,
      railHardwareId: slide?.id,
      railQty: slide ? 1 : 0,
      rollerHardwareId: undefined,
      rollerQty: 0,
      hingeHardwareId: undefined,
      hingeQty: 0,
      handleHardwareId: undefined,
      handleQty: 0,
      liftHardwareId: undefined,
      liftQty: 0,
      assemblyDurationMinutes: 0,
      active: true,
    };
  }
  const hingeQty = style === "lift_up" ? 2 : heightMm <= 900 ? 2 : heightMm <= 1600 ? 3 : 4;
  return {
    id: `fallback-${style}`,
    code: `fallback-${style}`,
    label: style === "lift_up" ? "Mecanismo elevación" : "Herrajes puerta batiente",
    style,
    minHeightMm: 0,
    maxHeightMm: 100000,
    minWidthMm: 0,
    maxWidthMm: 100000,
    hingeHardwareId: hinge?.id,
    hingeQty: hinge ? hingeQty : 0,
    handleHardwareId: handle?.id,
    handleQty: handle ? 1 : 0,
    railHardwareId: undefined,
    railQty: 0,
    rollerHardwareId: undefined,
    rollerQty: 0,
    liftHardwareId: style === "lift_up" ? hinge?.id : undefined,
    liftQty: style === "lift_up" && hinge ? 2 : 0,
    assemblyDurationMinutes: 0,
    active: true,
  };
}

function applyRounding(preTotalCents: number, rule: PricingConfig["roundingRule"]): number {
  switch (rule) {
    case "0.05":
      return Math.round(preTotalCents / 5) * 5;
    case "0.10":
      return Math.round(preTotalCents / 10) * 10;
    case "0.90":
      return Math.ceil((preTotalCents - 90) / 100) * 100 + 90;
    case "0.99":
      return Math.ceil((preTotalCents - 99) / 100) * 100 + 99;
    case "cent":
    default:
      return preTotalCents;
  }
}

function buildLegacyOperations(
  pieces: CutPiece[],
  catalog: Catalog,
  materialByBomId: Map<string, MaterialSpec>
): FabricationOperationLine[] {
  const typeCodes = [
    ...new Set(
      pieces
        .map((piece) => materialByBomId.get(piece.materialId)?.type)
        .filter((value): value is string => Boolean(value))
    ),
  ].sort(compareText);
  const types = catalog.materialTypes;
  const operations: FabricationOperationLine[] = [];
  for (const typeCode of typeCodes) {
    const spec = types.find((item) => item.id === typeCode || item.code === typeCode);
    const minutes = spec?.operationDurationMinutes ?? 30;
    const costPerHourCents = spec?.costPerHourCents ?? 0;
    operations.push({
      code: `material_type:${typeCode}`,
      label: spec?.label ?? typeCode,
      materialType: typeCode,
      minutes,
      costPerHourCents,
      costCents: Math.round((minutes / 60) * costPerHourCents),
      visibility: "internal",
    });
  }
  const assemblyMinutes = catalog.pricing.assemblyDurationMinutes ?? 45;
  const assemblyRate = catalog.pricing.assemblyCostPerHourCents ?? 0;
  operations.push({
    code: "assembly",
    label: "Ensamblaje",
    minutes: assemblyMinutes,
    costPerHourCents: assemblyRate,
    costCents: Math.round((assemblyMinutes / 60) * assemblyRate),
    visibility: "internal",
  });
  if (pieces.some(pieceHasEdgeBanding)) {
    const finishingMinutes = catalog.pricing.finishingDurationMinutes ?? 30;
    const finishingRate = catalog.pricing.finishingCostPerHourCents ?? 0;
    operations.push({
      code: "finishing",
      label: "Acabados y canteado",
      minutes: finishingMinutes,
      costPerHourCents: finishingRate,
      costCents: Math.round((finishingMinutes / 60) * finishingRate),
      visibility: "internal",
    });
  }
  return operations;
}

function buildTemplateOperations(
  templates: FabricationOperationSpec[],
  context: {
    pieces: CutPiece[];
    catalog: Catalog;
    materialByBomId: Map<string, MaterialSpec>;
    boardCount: number;
    edgeMeters: number;
    drawerCount: number;
    doorCount: number;
  }
): FabricationOperationLine[] {
  const usedTypes = [
    ...new Set(
      context.pieces
        .map((piece) => context.materialByBomId.get(piece.materialId)?.type)
        .filter((value): value is string => Boolean(value))
    ),
  ].sort(compareText);
  const operations: FabricationOperationLine[] = [];
  const active = templates.filter((item) => item.active !== false);
  for (const template of active) {
    let multiplier = 1;
    let component: string | undefined;
    switch (template.appliesTo) {
      case "per_material_type":
        if (template.materialType) {
          if (!usedTypes.includes(template.materialType)) continue;
          multiplier = 1;
          component = template.materialType;
        } else {
          multiplier = usedTypes.length;
        }
        break;
      case "per_board":
        multiplier = context.boardCount;
        break;
      case "per_edge_meter":
        multiplier = context.edgeMeters;
        break;
      case "per_panel":
        multiplier = context.pieces.length;
        break;
      case "per_drawer":
        multiplier = context.drawerCount;
        break;
      case "per_door":
        multiplier = context.doorCount;
        break;
      case "per_module":
        multiplier = 1;
        break;
      case "per_order":
        multiplier = 1;
        break;
    }
    if (multiplier <= 0) continue;
    const minutes = Math.round(template.minutes * multiplier * 100) / 100;
    operations.push({
      code: template.code,
      label: template.label,
      minutes,
      costPerHourCents: template.costPerHourCents,
      costCents: Math.round((minutes / 60) * template.costPerHourCents),
      ...(template.materialType ? { materialType: template.materialType } : {}),
      ...(component ? { component } : {}),
      visibility: "internal",
    });
  }
  return operations;
}

export function computePricing(
  model: FurnitureModel,
  catalog: Catalog,
  state: ConfiguratorState
): PricingResult {
  // 1) Piezas de paneles + cajas de cajón según el tipo de cajón configurado.
  const pricing = catalog.pricing;
  const pieces = buildCutPieces(model, catalog, state);
  const drawerFronts = model.panels.filter((panel) => panel.role === "drawer_front");
  const doorPanels = model.panels.filter((panel) => panel.role === "door");
  const drawerIds = new Set(drawerFronts.map((panel) => panel.id));
  const doorIds = new Set(doorPanels.map((panel) => panel.id));
  const drawerType = resolveDrawerType(catalog, state);
  const drawerBoxPieces = buildDrawerBoxPieces(model, catalog, drawerType, drawerFronts);

  const materialByBomId = new Map<string, MaterialSpec>();
  for (const piece of pieces) {
    if (!materialByBomId.has(piece.materialId)) {
      materialByBomId.set(piece.materialId, requireMaterial(catalog, piece.materialId));
    }
  }

  // 2) Herrajes: placements de geometría (sin duplicar los de cajón/puerta que
  // ahora se calculan con sus tipos/reglas) + tipos de cajón + reglas de puerta.
  const hardwareQuantities = new Map<string, number>();
  const addHardwareQty = (hardwareId: string | undefined, qty: number) => {
    if (!hardwareId || qty <= 0) return;
    hardwareQuantities.set(hardwareId, (hardwareQuantities.get(hardwareId) ?? 0) + qty);
  };
  for (const placement of model.hardwarePlacements ?? []) {
    const isDrawerRelated =
      placement.panelId !== undefined &&
      drawerIds.has(placement.panelId) &&
      (placement.role === "drawer_slide" || placement.role === "handle");
    const isDoorRelated =
      placement.panelId !== undefined &&
      doorIds.has(placement.panelId) &&
      (placement.role === "door_hinge" ||
        placement.role === "slide_rail" ||
        placement.role === "handle");
    if (isDrawerRelated || isDoorRelated) continue;
    addHardwareQty(placement.hardwareId, placement.quantity);
  }

  const drawerCostLines: DrawerCostLine[] = [];
  const drawerAssemblyRate = pricing.assemblyCostPerHourCents ?? 0;
  if (drawerFronts.length > 0) {
    let slideId = drawerType.slideHardwareId;
    if (!slideId || !catalog.hardware.some((item) => item.id === slideId)) {
      slideId = state.materials.hardwareId;
    }
    addHardwareQty(slideId, drawerType.slideQty * drawerFronts.length);
    if (
      drawerType.handleHardwareId &&
      catalog.hardware.some((item) => item.id === drawerType.handleHardwareId)
    ) {
      addHardwareQty(drawerType.handleHardwareId, drawerType.handleQty * drawerFronts.length);
    }
    const assemblyMinutes = drawerType.assemblyDurationMinutes * drawerFronts.length;
    drawerCostLines.push({
      drawerTypeId: drawerType.id,
      label: drawerType.label,
      quantity: drawerFronts.length,
      ...(slideId ? { slideHardwareId: slideId } : {}),
      ...(drawerType.handleHardwareId ? { handleHardwareId: drawerType.handleHardwareId } : {}),
      assemblyMinutes,
      assemblyCostCents: Math.round((assemblyMinutes / 60) * drawerAssemblyRate),
      boxPieces: drawerBoxPieces.length,
    });
  }

  const doorCostLines: DoorCostLine[] = [];
  const doorRuleById = new Map<string, DoorHardwareRuleSpec>();
  for (const door of doorPanels) {
    const opening = model.openings.find(
      (item) => item.panelId === door.id && (item.type === "door" || item.type === "slide")
    );
    const style: DoorHardwareStyle = opening?.type === "slide" ? "sliding" : "hinged";
    const rule = resolveDoorRule(catalog, style, door.flat.heightMm, door.flat.widthMm);
    doorRuleById.set(rule.id, rule);
    addHardwareQty(rule.hingeHardwareId, rule.hingeQty);
    addHardwareQty(rule.handleHardwareId, rule.handleQty);
    addHardwareQty(rule.railHardwareId, rule.railQty);
    addHardwareQty(rule.rollerHardwareId, rule.rollerQty);
    addHardwareQty(rule.liftHardwareId, rule.liftQty);
    const existing = doorCostLines.find((line) => line.ruleId === rule.id);
    if (existing) existing.quantity += 1;
    else {
      doorCostLines.push({
        ruleId: rule.id,
        label: rule.label,
        style: rule.style,
        quantity: 1,
        assemblyMinutes: rule.assemblyDurationMinutes,
        assemblyCostCents: 0,
      });
    }
  }
  for (const line of doorCostLines) {
    const rule = doorRuleById.get(line.ruleId);
    const minutes = (rule?.assemblyDurationMinutes ?? 0) * line.quantity;
    line.assemblyMinutes = minutes;
    line.assemblyCostCents = Math.round((minutes / 60) * drawerAssemblyRate);
  }

  const hardwareLines: HardwareLine[] = [];
  for (const [hardwareId, qty] of [...hardwareQuantities.entries()].sort(([a], [b]) =>
    compareText(a, b)
  )) {
    if (qty <= 0) continue;
    const hardware = requireHardware(catalog, hardwareId);
    hardwareLines.push({
      hardwareId: hardware.id,
      label: hardware.label,
      qty: Math.round(qty * 1000) / 1000,
      uom: hardware.uom,
      category: hardware.category,
      unitPriceCents: hardware.unitPriceCents,
      totalCents: Math.round(qty * hardware.unitPriceCents),
      weightKg: round2(qty * hardware.weightKg),
    });
  }
  const hardwareCostCents = hardwareLines.reduce((sum, line) => sum + line.totalCents, 0);
  const hardwareWeightKg = hardwareLines.reduce((sum, line) => sum + line.weightKg, 0);

  // 3) Cantos y tableros.
  const edgeBandById = new Map<string, EdgeBandSpec>(
    (catalog.edgeBands ?? []).map((band) => [band.id, band])
  );
  const wasteMultiplier = 1 + (pricing.edgeBandTrimWastePct ?? 0) / 100;
  const edgeAccumulator = new Map<
    string,
    { edgeBandId: string; edgeBandCode: string; label: string; lengthMm: number; pricePerMeterCents: number }
  >();
  let edgeBandingCostCents = 0;
  let netMaterialAccum = 0;
  let panelWeight = 0;
  let totalAreaM2 = 0;
  const netMaterialByKey = new Map<string, { materialId: string; thicknessMm: number; areaM2: number; costCents: number }>();
  for (const piece of pieces) {
    const material = materialByBomId.get(piece.materialId);
    if (!material) throw new Error(`Material ausente en BOM: ${piece.materialId}`);
    const areaM2 = (piece.widthMm * piece.heightMm) * 1e-6;
    totalAreaM2 += areaM2;
    const netCost = areaM2 * material.pricePerM2Cents;
    netMaterialAccum += netCost;
    const netKey = `${material.id}|${piece.thicknessMm}`;
    const netLine = netMaterialByKey.get(netKey) ?? {
      materialId: material.id,
      thicknessMm: piece.thicknessMm,
      areaM2: 0,
      costCents: 0,
    };
    netLine.areaM2 += areaM2;
    netLine.costCents += netCost;
    netMaterialByKey.set(netKey, netLine);
    const volumeM3 = areaM2 * (piece.thicknessMm / 1000);
    panelWeight += volumeM3 * material.densityKgM3;
    const edgeMm = edgeLengthMm(piece);
    if (edgeMm > 0) {
      const resolved = resolveEdgeBandPrice(piece, material, catalog, edgeBandById);
      const cost = (edgeMm / 1000) * resolved.pricePerMeterCents * wasteMultiplier;
      edgeBandingCostCents += cost;
      const edgeLine = edgeAccumulator.get(resolved.bandId) ?? {
        edgeBandId: resolved.bandId,
        edgeBandCode: resolved.code,
        label: resolved.label,
        lengthMm: 0,
        pricePerMeterCents: resolved.pricePerMeterCents,
      };
      edgeLine.lengthMm += edgeMm;
      edgeAccumulator.set(resolved.bandId, edgeLine);
    }
  }
  edgeBandingCostCents = Math.round(edgeBandingCostCents);
  const edgeBands: EdgeBandCostLine[] = [...edgeAccumulator.values()]
    .sort((a, b) => compareText(a.edgeBandId, b.edgeBandId))
    .map((line) => ({
      edgeBandId: line.edgeBandId,
      edgeBandCode: line.edgeBandCode,
      label: line.label,
      lengthM: round3(line.lengthMm / 1000),
      pricePerMeterCents: line.pricePerMeterCents,
      wastePct: pricing.edgeBandTrimWastePct ?? 0,
      costCents: Math.round(
        (line.lengthMm / 1000) * line.pricePerMeterCents * wasteMultiplier
      ),
    }));

  let boards: BoardCostLine[] = [];
  let offcuts: OffcutCostLine[] = [];
  let boardsCostCents = 0;
  let offcutsCostCents = 0;
  let materialCostCents = 0;
  let boardCount = 0;
  let edgeMeters = 0;

  if (pricing.materialCostMode === "sheet_usage" || pricing.materialCostMode === "used_area") {
    const chargeUsedArea = pricing.materialCostMode === "used_area";
    const cutPlan = optimizeFurnitureCuts(pieces, {
      pricing: {
        kerfMm: pricing.kerfMm,
        minRemnantWidthMm: pricing.minRemnantWidthMm,
        minRemnantHeightMm: pricing.minRemnantHeightMm,
        defaultBoardWidthMm: pricing.defaultBoardWidthMm,
        defaultBoardHeightMm: pricing.defaultBoardHeightMm,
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
    boardCount = cutPlan.summary.sheetCount;
    const boardLines = new Map<string, BoardCostLine>();
    const offcutLines = new Map<string, OffcutCostLine>();
    for (const sheet of cutPlan.sheets) {
      const material = requireMaterial(catalog, sheet.materialId);
      const boardAreaM2 = (sheet.boardWidthMm * sheet.boardHeightMm) / 1_000_000;
      const usedAreaM2 =
        sheet.placements.reduce(
          (sum, placement) => sum + (placement.widthMm * placement.heightMm) / 1_000_000,
          0
        ) || 0;
      const chargedAreaM2 = chargeUsedArea ? usedAreaM2 : boardAreaM2;
      if (sheet.isRemnant) {
        const cost = Math.round(
          chargedAreaM2 *
            material.pricePerM2Cents *
            ((pricing.offcutValuePct ?? 100) / 100)
        );
        offcutsCostCents += cost;
        const key = `${material.id}|${sheet.thicknessMm}`;
        const line = offcutLines.get(key) ?? {
          materialId: material.id,
          materialCode: material.code,
          thicknessMm: sheet.thicknessMm,
          offcutCount: 0,
          areaM2: 0,
          usedAreaM2: 0,
          boardAreaM2: 0,
          costCents: 0,
        };
        line.offcutCount += 1;
        line.areaM2 += chargedAreaM2;
        line.usedAreaM2 = (line.usedAreaM2 ?? 0) + usedAreaM2;
        line.boardAreaM2 = (line.boardAreaM2 ?? 0) + boardAreaM2;
        line.costCents += cost;
        offcutLines.set(key, line);
      } else {
        const cost = chargeUsedArea
          ? Math.round(usedAreaM2 * material.pricePerM2Cents)
          : sheet.boardCostCents !== undefined && sheet.boardCostCents !== null
            ? sheet.boardCostCents
            : Math.round(boardAreaM2 * material.pricePerM2Cents);
        boardsCostCents += cost;
        const key = `${material.id}|${sheet.thicknessMm}|${sheet.boardSizeId ?? "default"}`;
        const line = boardLines.get(key) ?? {
          materialId: material.id,
          materialCode: material.code,
          thicknessMm: sheet.thicknessMm,
          boardCount: 0,
          areaM2: 0,
          usedAreaM2: 0,
          boardAreaM2: 0,
          costCents: 0,
          ...(sheet.boardSizeId ? { boardSizeId: sheet.boardSizeId } : {}),
          ...(sheet.boardLabel ? { boardLabel: sheet.boardLabel } : {}),
          ...(sheet.boardLot ? { boardLot: sheet.boardLot } : {}),
        };
        line.boardCount += 1;
        line.areaM2 += chargedAreaM2;
        line.usedAreaM2 = (line.usedAreaM2 ?? 0) + usedAreaM2;
        line.boardAreaM2 = (line.boardAreaM2 ?? 0) + boardAreaM2;
        line.costCents += cost;
        boardLines.set(key, line);
      }
    }
    boards = [...boardLines.values()]
      .map((line) => ({
        ...line,
        areaM2: round3(line.areaM2),
        usedAreaM2: round3(line.usedAreaM2 ?? 0),
        boardAreaM2: round3(line.boardAreaM2 ?? 0),
      }))
      .sort((a, b) => compareText(a.materialId, b.materialId) || a.thicknessMm - b.thicknessMm);
    offcuts = [...offcutLines.values()]
      .map((line) => ({
        ...line,
        areaM2: round3(line.areaM2),
        usedAreaM2: round3(line.usedAreaM2 ?? 0),
        boardAreaM2: round3(line.boardAreaM2 ?? 0),
      }))
      .sort((a, b) => compareText(a.materialId, b.materialId) || a.thicknessMm - b.thicknessMm);
    materialCostCents = boardsCostCents + offcutsCostCents;
  } else {
    materialCostCents = Math.round(netMaterialAccum);
    boards = [...netMaterialByKey.values()]
      .map((line) => {
        const material = requireMaterial(catalog, line.materialId);
        return {
          materialId: material.id,
          materialCode: material.code,
          thicknessMm: line.thicknessMm,
          boardCount: 0,
          areaM2: round3(line.areaM2),
          costCents: Math.round(line.costCents),
        };
      })
      .sort((a, b) => compareText(a.materialId, b.materialId) || a.thicknessMm - b.thicknessMm);
    boardsCostCents = materialCostCents;
    boardCount = 0;
  }
  for (const line of edgeBands) edgeMeters += line.lengthM;

  // 4) Operaciones internas y fee de fabricación.
  const operations =
    (catalog.fabricationOperations ?? []).length > 0
      ? buildTemplateOperations(catalog.fabricationOperations, {
          pieces,
          catalog,
          materialByBomId,
          boardCount:
            pricing.materialCostMode === "sheet_usage" ||
            pricing.materialCostMode === "used_area"
              ? boardCount
              : 1,
          edgeMeters,
          drawerCount: drawerFronts.length,
          doorCount: doorPanels.length,
        })
      : buildLegacyOperations(pieces, catalog, materialByBomId);

  const drawerAssemblyMinutes = drawerCostLines.reduce((sum, line) => sum + line.assemblyMinutes, 0);
  const drawerAssemblyCostCents = drawerCostLines.reduce((sum, line) => sum + line.assemblyCostCents, 0);
  if (drawerAssemblyMinutes > 0) {
    operations.push({
      code: "drawer_assembly",
      label: "Armado de cajones",
      minutes: drawerAssemblyMinutes,
      costPerHourCents: drawerAssemblyRate,
      costCents: drawerAssemblyCostCents,
      component: "drawers",
      visibility: "internal",
    });
  }
  const doorAssemblyMinutes = doorCostLines.reduce((sum, line) => sum + line.assemblyMinutes, 0);
  const doorAssemblyCostCents = doorCostLines.reduce((sum, line) => sum + line.assemblyCostCents, 0);
  if (doorAssemblyMinutes > 0) {
    operations.push({
      code: "door_assembly",
      label: "Montaje de puertas",
      minutes: doorAssemblyMinutes,
      costPerHourCents: drawerAssemblyRate,
      costCents: doorAssemblyCostCents,
      component: "doors",
      visibility: "internal",
    });
  }

  const fabricationOperationsCents = operations.reduce((sum, op) => sum + op.costCents, 0);
  // Fee fijo global configurable en Odoo (desactivado por defecto); nunca por arquetipo.
  const fabricationFeeFixedCents = pricing.fabricationFeeFixedCents ?? 0;
  const fabricationFeeCents = fabricationOperationsCents + fabricationFeeFixedCents;
  const subtotalCents = materialCostCents + edgeBandingCostCents + hardwareCostCents;
  const costTotalCents = subtotalCents + fabricationFeeCents;
  const marginCents = Math.round((costTotalCents * (pricing.marginPct ?? 0)) / 100);
  const preRoundingTotal = costTotalCents + marginCents;
  const totalCents = applyRounding(preRoundingTotal, pricing.roundingRule ?? "cent");
  const roundingAdjustmentCents = totalCents - preRoundingTotal;
  const weightKg = round2(panelWeight + hardwareWeightKg);
  const panelCount = pieces.length;
  const totalAreaM2Value = round3(totalAreaM2);

  const totals: QuoteTotals = {
    currency: catalog.currency,
    materialCostCents,
    edgeBandingCostCents,
    hardwareCostCents,
    marginCents,
    subtotalCents,
    totalCents,
    weightKg,
    fabricationOperationsCents,
    fabricationFeeFixedCents,
    fabricationFeeCents,
    costTotalCents,
    roundingRule: pricing.roundingRule,
    roundingAdjustmentCents,
    materialCostMode: pricing.materialCostMode,
    pricingVersion: pricing.pricingVersion,
  };

  const breakdown: CostBreakdown = {
    visibility: "internal",
    pricingVersion: pricing.pricingVersion,
    currency: catalog.currency,
    materialCostMode: pricing.materialCostMode,
    materialCostCents,
    boardsCostCents,
    offcutsCostCents,
    edgeBandingCostCents,
    hardwareCostCents,
    subtotalCents,
    boards,
    offcuts,
    edgeBands,
    hardware: hardwareLines,
    drawers: drawerCostLines,
    doors: doorCostLines,
    operations,
    fabricationOperationsCents,
    fabricationFeeFixedCents,
    fabricationFeeCents,
    costTotalCents,
    marginPct: pricing.marginPct ?? 0,
    marginCents,
    roundingRule: pricing.roundingRule ?? "cent",
    roundingAdjustmentCents,
    totalCents,
    weightKg,
    panelCount,
    totalAreaM2: totalAreaM2Value,
  };

  return {
    pieces,
    hardware: hardwareLines,
    breakdown,
    totals,
    fabricationOperations: operations,
    weightKg,
    panelCount,
    totalAreaM2: totalAreaM2Value,
  };
}

export function buildPublicQuote(
  result: Pick<PricingResult, "breakdown"> | CostBreakdown,
  warnings?: readonly string[]
): PublicQuote {
  const breakdown = "breakdown" in result ? result.breakdown : result;
  return {
    totalCents: breakdown.totalCents,
    currency: breakdown.currency,
    weightKg: breakdown.weightKg,
    taxIncluded: false,
    pricingVersion: breakdown.pricingVersion,
    valid: true,
    ...(warnings && warnings.length > 0 ? { warnings: [...warnings] } : {}),
  };
}

/**
 * Catálogo público: conserva solo datos necesarios para UI/3D/validación y
 * elimina costos internos, márgenes, tarifas, operaciones y reglas de costeo.
 */
export function sanitizePublicCatalog(catalog: Catalog): Catalog {
  const archetypes: ArchetypeSpec[] = catalog.archetypes.map((archetype) => {
    const {
      fabricationFeeFixedCents: _fee,
      ...publicArchetype
    } = archetype;
    return {
      ...publicArchetype,
      referencePriceCents:
        archetype.referencePriceCents ??
        (archetype as { websitePriceCents?: number }).websitePriceCents ??
        0,
    };
  });
  return {
    version: catalog.version,
    currency: catalog.currency,
    product: catalog.product,
    materials: catalog.materials.map((material) => {
      const { pricePerM2Cents: _price, ...publicMaterial } = material;
      return {
        ...publicMaterial,
        boardSizes: material.boardSizes.map((size) => {
          const { costPerBoardCents: _cost, ...publicSize } = size;
          return publicSize;
        }),
      };
    }),
    materialTypes: catalog.materialTypes.map((type) => ({
      id: type.id,
      code: type.code,
      label: type.label,
    })),
    colors: catalog.colors,
    archetypes,
    furnitureTypes: catalog.furnitureTypes,
    drawerTypes: catalog.drawerTypes
      .filter((type) => type.active !== false)
      .map((type) => ({
        id: type.id,
        code: type.code,
        label: type.label,
        active: true,
        ...(type.maxWidthCm ? { maxWidthCm: type.maxWidthCm } : {}),
        ...(type.maxLoadKg ? { maxLoadKg: type.maxLoadKg } : {}),
        ...(type.boxMaterialId ? { boxMaterialId: type.boxMaterialId } : {}),
        ...(type.boxThicknessMm ? { boxThicknessMm: type.boxThicknessMm } : {}),
        ...(type.boxHeightMm ? { boxHeightMm: type.boxHeightMm } : {}),
      })),
    hardware: catalog.hardware.map((item) => {
      const {
        unitPriceCents: _price,
        inventoryProductCode: _inventory,
        ...publicHardware
      } = item;
      return publicHardware;
    }),
    edgeBands: catalog.edgeBands.map((band) => {
      const { pricePerMeterCents: _price, ...publicBand } = band;
      return publicBand;
    }),
    pricing: {
      defaultBoardWidthMm: catalog.pricing.defaultBoardWidthMm,
      defaultBoardHeightMm: catalog.pricing.defaultBoardHeightMm,
      kerfMm: catalog.pricing.kerfMm,
      minRemnantWidthMm: catalog.pricing.minRemnantWidthMm,
      minRemnantHeightMm: catalog.pricing.minRemnantHeightMm,
      pricingVersion: catalog.pricing.pricingVersion,
    },
    offcuts: [],
  } as unknown as Catalog;
}
