import { z } from "zod";
import {
  FURNITURE_TYPE_BLUEPRINT,
  FURNITURE_TYPE_CODES,
  IMPLEMENTED_FURNITURE_TYPE_CODES,
  isImplementedFurnitureType,
  type FurnitureTypeCode,
  type ImplementedFurnitureTypeCode,
} from "./furnitureTypes/codes";
import { FurnitureTypeCatalogSpecSchema } from "./furnitureTypes/schemas";

export type { FurnitureTypeCode, ImplementedFurnitureTypeCode };

/** Arquetipos integrados de respaldo cuando el catálogo antiguo no los define. */
export const ARCHETYPE_IDS = ["under_stairs_cabinet", "custom_bench"] as const;
export type BuiltInArchetypeId = (typeof ARCHETYPE_IDS)[number];
export type ArchetypeId = string;

/** Tipos de material integrados de respaldo cuando el catálogo antiguo no los define. */
export const MATERIAL_TYPES = [
  "melamine",
  "textured_melamine",
  "plywood",
  "mdf_lacquered",
  "solid_wood",
] as const;
export type BuiltInMaterialType = (typeof MATERIAL_TYPES)[number];
export type MaterialType = string;

export type UnitSystem = "cm" | "mm";

export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const FONT_STACK_PATTERN = /^[A-Za-z0-9\s,"'_.-]{1,300}$/;

export const EdgeBandSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  thicknessMm: z.number().positive(),
  pricePerMeterCents: z.number().int().nonnegative().default(0),
});
export type EdgeBandSpec = z.infer<typeof EdgeBandSpecSchema>;

export const BoardSizeSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  widthMm: z.number().int().min(100),
  heightMm: z.number().int().min(100),
  lot: z.string().min(1).optional(),
  costPerBoardCents: z.number().int().nonnegative().optional(),
});
export type BoardSizeSpec = z.infer<typeof BoardSizeSpecSchema>;

export const MaterialTypeSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  operationDurationMinutes: z.number().positive().optional(),
  costPerHourCents: z.number().int().nonnegative().optional(),
});
export type MaterialTypeSpec = z.infer<typeof MaterialTypeSpecSchema>;

export const MaterialColorSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  colorHex: z.string().regex(HEX_COLOR_PATTERN),
});
export type MaterialColorSpec = z.infer<typeof MaterialColorSpecSchema>;

export const FurnitureTypeCodeSchema = z.enum(FURNITURE_TYPE_CODES);
export const ImplementedFurnitureTypeCodeSchema = z.enum(IMPLEMENTED_FURNITURE_TYPE_CODES);

export const ArchetypeGeometrySchema = z.enum([
  "sloped_cabinet",
  "flat_bench",
  "box_layout",
  "modular_closet",
  "desk",
  "corner_cabinet",
]);
export type ArchetypeGeometry = z.infer<typeof ArchetypeGeometrySchema>;

export const BackPanelThicknessModeSchema = z.enum(["same", "custom"]);
export type BackPanelThicknessMode = z.infer<typeof BackPanelThicknessModeSchema>;

export const BackPanelConfigSchema = z.object({
  enabled: z.boolean().default(false),
  materialId: z.string().min(1).default("mel-white-18"),
  thicknessMode: BackPanelThicknessModeSchema.default("custom"),
  thicknessMm: z.number().positive().max(50).default(3),
});
export type BackPanelConfig = z.infer<typeof BackPanelConfigSchema>;

export const DEFAULT_BACK_PANEL_CONFIG: BackPanelConfig = {
  enabled: false,
  materialId: "mel-white-18",
  thicknessMode: "custom",
  thicknessMm: 3,
};

export const DoorModeSchema = z.enum(["none", "horizontal", "vertical"]);
export type DoorMode = z.infer<typeof DoorModeSchema>;

export const DoorOpeningSchema = z.enum(["left", "right", "up", "down"]);
export type DoorOpening = z.infer<typeof DoorOpeningSchema>;

export const DoorsConfigSchema = z.object({
  mode: DoorModeSchema.default("none"),
  opening: DoorOpeningSchema.default("left"),
});
export type DoorsConfig = z.infer<typeof DoorsConfigSchema>;

export const DEFAULT_DOORS_CONFIG: DoorsConfig = { mode: "none", opening: "left" };

export const ArchetypeDefaultsSchema = z.object({
  widthCm: z.number().positive(),
  depthCm: z.number().positive(),
  heightLeftCm: z.number().positive(),
  heightRightCm: z.number().positive(),
  topCompartmentEnabled: z.boolean().default(false),
  topCompartmentHeightCm: z.number().positive(),
  shelvesCount: z.number().int().nonnegative(),
  verticalDivisionsPerShelf: z.number().int().nonnegative().default(1),
  drawersCount: z.number().int().nonnegative().default(0),
  drawerGapMm: z.number().nonnegative(),
  backPanelThicknessMode: BackPanelThicknessModeSchema.default("custom"),
  backPanelThicknessMm: z.number().positive().max(50).default(3),
  defaultDoorMode: DoorModeSchema.default("none"),
  defaultDoorOpening: DoorOpeningSchema.default("left"),
});
export type ArchetypeDefaults = z.infer<typeof ArchetypeDefaultsSchema>;

export const ArchetypeLimitsSchema = z.object({
  minWidthCm: z.number().positive(),
  maxWidthCm: z.number().positive(),
  minDepthCm: z.number().positive(),
  maxDepthCm: z.number().positive(),
  minHeightCm: z.number().positive(),
  maxHeightCm: z.number().positive(),
  minTopCompartmentHeightCm: z.number().positive(),
  maxTopCompartmentHeightCm: z.number().positive(),
  minShelves: z.number().int().nonnegative(),
  maxShelves: z.number().int().nonnegative(),
  minVerticalDivisionsPerShelf: z.number().int().nonnegative().default(0),
  maxVerticalDivisionsPerShelf: z.number().int().nonnegative().default(6),
  minDrawers: z.number().int().nonnegative(),
  maxDrawers: z.number().int().nonnegative(),
  minDrawerGapMm: z.number().nonnegative(),
  maxDrawerGapMm: z.number().nonnegative(),
});
export type ArchetypeLimits = z.infer<typeof ArchetypeLimitsSchema>;

function inferArchetypeTypeCode(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate.typeCode === "string" && candidate.typeCode.length > 0) return candidate;
  return {
    ...candidate,
    typeCode: candidate.geometry === "flat_bench" ? "bench" : "under_stairs_cabinet",
  };
}

const ArchetypeSpecBaseSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    label: z.string().min(1),
    description: z.string().default(""),
    icon: z.string().min(1).default("▭"),
    typeCode: FurnitureTypeCodeSchema,
    geometry: ArchetypeGeometrySchema,
    defaults: ArchetypeDefaultsSchema,
    limits: ArchetypeLimitsSchema,
    allowedMaterialTypeIds: z.array(z.string().min(1)).default([]),
    allowedColorIds: z.array(z.string().min(1)).default([]),
    defaultPrimaryMaterialId: z.string().min(1).optional(),
    defaultSecondaryMaterialId: z.string().min(1).optional(),
    defaultBackPanelMaterialId: z.string().min(1).optional(),
    defaultHardwareId: z.string().min(1).optional(),
    backPanelRequired: z.boolean().default(false),
    defaultDrawerTypeId: z.string().min(1).optional(),
    referencePriceCents: z.number().int().nonnegative().optional(),
    fabricationFeeFixedCents: z.number().int().nonnegative().optional(),
    referenceImageDataUrl: z
      .string()
      .max(1_400_000)
      .regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
      .optional(),
    active: z.boolean().default(true),
  })
  .superRefine((archetype, ctx) => {
    const { defaults, limits } = archetype;
    const ranges: Array<[string, number, number]> = [
      ["width", limits.minWidthCm, limits.maxWidthCm],
      ["depth", limits.minDepthCm, limits.maxDepthCm],
      ["height", limits.minHeightCm, limits.maxHeightCm],
      [
        "topCompartmentHeight",
        limits.minTopCompartmentHeightCm,
        limits.maxTopCompartmentHeightCm,
      ],
      ["shelves", limits.minShelves, limits.maxShelves],
      [
        "verticalDivisionsPerShelf",
        limits.minVerticalDivisionsPerShelf,
        limits.maxVerticalDivisionsPerShelf,
      ],
      ["drawers", limits.minDrawers, limits.maxDrawers],
      ["drawerGap", limits.minDrawerGapMm, limits.maxDrawerGapMm],
    ];
    for (const [key, min, max] of ranges) {
      if (min > max) {
        ctx.addIssue({
          code: "custom",
          message: `El mínimo de ${key} no puede superar al máximo.`,
          path: ["limits", `min${key[0]!.toUpperCase()}${key.slice(1)}`],
        });
      }
    }
    const checks: Array<[string, number, number, number]> = [
      ["widthCm", defaults.widthCm, limits.minWidthCm, limits.maxWidthCm],
      ["depthCm", defaults.depthCm, limits.minDepthCm, limits.maxDepthCm],
      ["heightLeftCm", defaults.heightLeftCm, limits.minHeightCm, limits.maxHeightCm],
      ["heightRightCm", defaults.heightRightCm, limits.minHeightCm, limits.maxHeightCm],
      [
        "topCompartmentHeightCm",
        defaults.topCompartmentHeightCm,
        limits.minTopCompartmentHeightCm,
        limits.maxTopCompartmentHeightCm,
      ],
      ["shelvesCount", defaults.shelvesCount, limits.minShelves, limits.maxShelves],
      [
        "verticalDivisionsPerShelf",
        defaults.verticalDivisionsPerShelf,
        limits.minVerticalDivisionsPerShelf,
        limits.maxVerticalDivisionsPerShelf,
      ],
      ["drawersCount", defaults.drawersCount, limits.minDrawers, limits.maxDrawers],
      ["drawerGapMm", defaults.drawerGapMm, limits.minDrawerGapMm, limits.maxDrawerGapMm],
    ];
    for (const [key, value, min, max] of checks) {
      if (value < min || value > max) {
        ctx.addIssue({
          code: "custom",
          message: `El valor recomendado de ${key} debe estar dentro de los límites del arquetipo.`,
          path: ["defaults", key],
        });
      }
    }
    const expectedBlueprint = FURNITURE_TYPE_BLUEPRINT[archetype.typeCode];
    const expectedGeometry =
      expectedBlueprint === "flat_bench"
        ? "flat_bench"
        : expectedBlueprint === "sloped_cabinet"
          ? "sloped_cabinet"
          : expectedBlueprint;
    if (expectedGeometry && archetype.geometry !== expectedGeometry) {
      ctx.addIssue({
        code: "custom",
        message: "La geometría del arquetipo no corresponde a su tipo de mueble.",
        path: ["geometry"],
      });
    }
    if (
      archetype.geometry === "flat_bench" &&
      Math.abs(defaults.heightLeftCm - defaults.heightRightCm) > 0.01
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Un arquetipo recto debe tener la misma altura recomendada a izquierda y derecha.",
        path: ["defaults", "heightRightCm"],
      });
    }
  });

export const ArchetypeSpecSchema = z.preprocess(
  inferArchetypeTypeCode,
  ArchetypeSpecBaseSchema
);
export type ArchetypeSpec = z.infer<typeof ArchetypeSpecSchema>;

export const MaterialSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  type: z.string().min(1),
  typeLabel: z.string().min(1).optional(),
  thicknessMm: z.number().positive(),
  pricePerM2Cents: z.number().int().nonnegative().default(0),
  densityKgM3: z.number().positive().default(680),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  colorId: z.string().min(1).optional(),
  colorLabel: z.string().min(1).optional(),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1).default(0),
  textureUrl: z.string().min(1).optional(),
  hasTexture: z.boolean().optional(),
  boardWidthMm: z.number().int().min(100).optional(),
  boardHeightMm: z.number().int().min(100).optional(),
  boardSizes: z.array(BoardSizeSpecSchema).default([]),
  defaultEdgeBandId: z.string().min(1).optional(),
});
export type MaterialSpec = z.infer<typeof MaterialSpecSchema>;

export const HardwareCategorySchema = z.enum([
  "slide",
  "hinge",
  "handle",
  "rod",
  "rod_support",
  "leg",
  "grommet",
  "hanger",
  "wall_fixing",
  "adjustable_foot",
  "lighting",
  "other",
]);
export type HardwareCategory = z.infer<typeof HardwareCategorySchema>;

export const HardwareUomSchema = z.enum(["unit", "m"]);
export type HardwareUom = z.infer<typeof HardwareUomSchema>;

export const HardwareSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  unitPriceCents: z.number().int().nonnegative().default(0),
  weightKg: z.number().nonnegative().default(0),
  category: HardwareCategorySchema.default("slide"),
  uom: HardwareUomSchema.default("unit"),
  inventoryProductCode: z.string().min(1).optional(),
});
export type HardwareSpec = z.infer<typeof HardwareSpecSchema>;

export const MaterialCostModeSchema = z.enum(["used_area", "sheet_usage", "net_area"]);
export type MaterialCostMode = z.infer<typeof MaterialCostModeSchema>;

export const RoundingRuleSchema = z.enum(["cent", "0.05", "0.10", "0.90", "0.99"]);
export type RoundingRule = z.infer<typeof RoundingRuleSchema>;

export const PricingConfigSchema = z.object({
  marginPct: z.number().min(0).max(500).default(0),
  edgeBandingPricePerMeterCents: z.number().int().nonnegative().default(0),
  defaultBoardWidthMm: z.number().int().min(100).default(2400),
  defaultBoardHeightMm: z.number().int().min(100).default(3050),
  kerfMm: z.number().nonnegative().default(4),
  minRemnantWidthMm: z.number().int().nonnegative().default(150),
  minRemnantHeightMm: z.number().int().nonnegative().default(150),
  assemblyDurationMinutes: z.number().positive().optional(),
  assemblyCostPerHourCents: z.number().int().nonnegative().optional(),
  finishingDurationMinutes: z.number().positive().optional(),
  finishingCostPerHourCents: z.number().int().nonnegative().optional(),
  materialCostMode: MaterialCostModeSchema.default("used_area"),
  offcutValuePct: z.number().min(0).max(100).default(100),
  edgeBandTrimWastePct: z.number().min(0).max(100).default(5),
  roundingRule: RoundingRuleSchema.default("cent"),
  laborMonthlySalaryCents: z.number().int().nonnegative().optional(),
  laborMonthlyHours: z.number().positive().optional(),
  laborHourlyRateCents: z.number().int().nonnegative().optional(),
  fabricationFeeEnabled: z.boolean().optional(),
  fabricationFeeFixedCents: z.number().int().nonnegative().default(0),
  pricingVersion: z.string().min(1).default("1.0.0"),
});
export type PricingConfig = z.infer<typeof PricingConfigSchema>;

export const DrawerTypeSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  slideHardwareId: z.string().min(1).optional(),
  slideQty: z.number().nonnegative().default(1),
  handleHardwareId: z.string().min(1).optional(),
  handleQty: z.number().nonnegative().default(1),
  boxMaterialId: z.string().min(1).optional(),
  boxThicknessMm: z.number().positive().optional(),
  boxHeightMm: z.number().positive().optional(),
  assemblyDurationMinutes: z.number().nonnegative().default(0),
  maxWidthCm: z.number().positive().optional(),
  maxLoadKg: z.number().positive().optional(),
  active: z.boolean().default(true),
});
export type DrawerTypeSpec = z.infer<typeof DrawerTypeSpecSchema>;

export const DoorHardwareStyleSchema = z.enum(["hinged", "sliding", "lift_up", "none"]);
export type DoorHardwareStyle = z.infer<typeof DoorHardwareStyleSchema>;

export const DoorHardwareRuleSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  style: DoorHardwareStyleSchema,
  minHeightMm: z.number().nonnegative().default(0),
  maxHeightMm: z.number().positive().default(100000),
  minWidthMm: z.number().nonnegative().default(0),
  maxWidthMm: z.number().positive().default(100000),
  hingeHardwareId: z.string().min(1).optional(),
  hingeQty: z.number().nonnegative().default(0),
  handleHardwareId: z.string().min(1).optional(),
  handleQty: z.number().nonnegative().default(0),
  railHardwareId: z.string().min(1).optional(),
  railQty: z.number().nonnegative().default(0),
  rollerHardwareId: z.string().min(1).optional(),
  rollerQty: z.number().nonnegative().default(0),
  liftHardwareId: z.string().min(1).optional(),
  liftQty: z.number().nonnegative().default(0),
  assemblyDurationMinutes: z.number().nonnegative().default(0),
  active: z.boolean().default(true),
});
export type DoorHardwareRuleSpec = z.infer<typeof DoorHardwareRuleSpecSchema>;

export const OperationAppliesToSchema = z.enum([
  "per_material_type",
  "per_board",
  "per_edge_meter",
  "per_panel",
  "per_drawer",
  "per_door",
  "per_module",
  "per_order",
]);
export type OperationAppliesTo = z.infer<typeof OperationAppliesToSchema>;

export const FabricationOperationSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  appliesTo: OperationAppliesToSchema,
  materialType: z.string().min(1).optional(),
  minutes: z.number().nonnegative().default(0),
  costPerHourCents: z.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
});
export type FabricationOperationSpec = z.infer<typeof FabricationOperationSpecSchema>;

export const OffcutSchema = z.object({
  id: z.string().min(1),
  materialId: z.string().min(1),
  thicknessMm: z.number().positive(),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  isRemnant: z.boolean().default(true),
  cost: z.number().optional(),
});
export type Offcut = z.infer<typeof OffcutSchema>;

export const CatalogSchema = z.object({
  version: z.string().min(1),
  currency: z.string().length(3),
  product: z.object({
    id: z.number().int().positive().optional(),
    name: z.string().optional(),
    taxIds: z.array(z.number().int()).default([]),
  }),
  materials: z.array(MaterialSpecSchema).min(1),
  materialTypes: z.array(MaterialTypeSpecSchema).default([]),
  colors: z.array(MaterialColorSpecSchema).default([]),
  archetypes: z.array(ArchetypeSpecSchema).default([]),
  furnitureTypes: z.array(FurnitureTypeCatalogSpecSchema).default([]),
  drawerTypes: z.array(DrawerTypeSpecSchema).default([]),
  doorHardwareRules: z.array(DoorHardwareRuleSpecSchema).default([]),
  fabricationOperations: z.array(FabricationOperationSpecSchema).default([]),
  hardware: z.array(HardwareSpecSchema).min(1),
  edgeBands: z.array(EdgeBandSpecSchema).default([]),
  pricing: PricingConfigSchema,
  offcuts: z.array(OffcutSchema).default([]),
});
export type Catalog = z.infer<typeof CatalogSchema>;

export const MaterialsSelectionSchema = z.object({
  primaryId: z.string().min(1),
  secondaryId: z.string().min(1),
  hardwareId: z.string().min(1),
});
export type MaterialsSelection = z.infer<typeof MaterialsSelectionSchema>;

/** Ids de pasos usados por la versión anterior del asistente (migración de `stepIndex`). */
export const LEGACY_VIEWPORT_STEP_IDS = [
  "arquetipo",
  "dimensiones",
  "maletero",
  "interior",
  "materiales",
  "resumen",
] as const;

function normalizeViewport(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const viewport = { ...(input as Record<string, unknown>) };
  if (typeof viewport.stepId !== "string" || viewport.stepId.length === 0) {
    const rawIndex =
      typeof viewport.stepIndex === "number" && Number.isFinite(viewport.stepIndex)
        ? Math.trunc(viewport.stepIndex)
        : 0;
    const index = Math.min(
      Math.max(rawIndex, 0),
      LEGACY_VIEWPORT_STEP_IDS.length - 1
    );
    viewport.stepId = LEGACY_VIEWPORT_STEP_IDS[index];
  }
  delete viewport.stepIndex;
  return viewport;
}

const ViewportObjectSchema = z.object({
  mode: z.enum(["wizard", "expert"]),
  stepId: z.string().min(1),
  showDimensions: z.boolean(),
  showHumanScale: z.boolean(),
  humanHeightCm: z.number().min(100).max(230),
  openFactor: z.number().min(0).max(1),
  openDoorsFactor: z.number().min(0).max(1).default(0),
});

export const ViewportSchema = z.preprocess(normalizeViewport, ViewportObjectSchema);
export type ViewportConfig = z.infer<typeof ViewportSchema>;

export const CabinetDimensionsSchema = z.object({
  widthCm: z.number().positive(),
  depthCm: z.number().positive(),
  heightLeftCm: z.number().positive(),
  heightRightCm: z.number().positive(),
});
export type CabinetDimensions = z.infer<typeof CabinetDimensionsSchema>;

export const LayoutDimensionsSchema = CabinetDimensionsSchema.extend({
  heightCm: z.number().positive().optional(),
  runACm: z.number().positive().optional(),
  runBCm: z.number().positive().optional(),
  depthACm: z.number().positive().optional(),
  depthBCm: z.number().positive().optional(),
  angleDeg: z.number().positive().max(180).optional(),
});
export type LayoutDimensions = z.infer<typeof LayoutDimensionsSchema>;

export const SupportTypeSchema = z.enum(["sides", "legs", "pedestal"]);
export type SupportType = z.infer<typeof SupportTypeSchema>;

export const PedestalSideSchema = z.enum(["left", "right"]);
export type PedestalSide = z.infer<typeof PedestalSideSchema>;

export const BayModuleSchema = z.enum(["shelf", "hang", "drawers", "shoe"]);
export type BayModule = z.infer<typeof BayModuleSchema>;

export const BayConfigSchema = z.object({
  id: z.string().min(1).default("bay-1"),
  widthCm: z.number().positive(),
  modules: z.array(BayModuleSchema).default([]),
});
export type BayConfig = z.infer<typeof BayConfigSchema>;

export const TopCompartmentSchema = z.object({
  enabled: z.boolean(),
  heightCm: z.number().positive(),
});
export type TopCompartmentConfig = z.infer<typeof TopCompartmentSchema>;

export const InteriorConfigSchema = z.object({
  shelvesCount: z.number().int().min(0).max(24),
  verticalDivisionsPerShelf: z.number().int().min(0).max(8).default(1),
  drawersCount: z.number().int().min(0).max(16),
  drawerGapMm: z.number().min(0).max(50),
  drawerTypeId: z.string().min(1).optional(),
});
export type InteriorConfig = z.infer<typeof InteriorConfigSchema>;

export const CabinetParamsSchema = z.object({
  topCompartment: TopCompartmentSchema,
  interior: InteriorConfigSchema,
  backPanel: BackPanelConfigSchema.default(DEFAULT_BACK_PANEL_CONFIG),
  doors: DoorsConfigSchema.default(DEFAULT_DOORS_CONFIG),
});
export type CabinetParams = z.infer<typeof CabinetParamsSchema>;

export const LayoutInteriorConfigSchema = InteriorConfigSchema.extend({
  columnsCount: z.number().int().min(1).max(12).default(3),
  rowsCount: z.number().int().min(1).max(12).default(3),
  cubbiesCount: z.number().int().min(0).max(64).default(9),
  drawersPerColumn: z.number().int().min(1).max(8).default(3),
  openShelvesCount: z.number().int().min(0).max(12).default(0),
  nicheEnabled: z.boolean().default(false),
  nicheHeightCm: z.number().positive().default(15),
  shoeLevels: z.number().int().min(1).max(8).default(4),
  shoeTilted: z.boolean().default(false),
  benchEnabled: z.boolean().default(false),
  benchHeightCm: z.number().positive().default(45),
  towerEnabled: z.boolean().default(false),
  cornerModuleEnabled: z.boolean().default(true),
  cornerPostEnabled: z.boolean().default(true),
  mirrorEnabled: z.boolean().default(false),
  lightEnabled: z.boolean().default(false),
  pedestalEnabled: z.boolean().default(false),
  pedestalSide: PedestalSideSchema.default("right"),
  pedestalDrawers: z.number().int().min(1).max(6).default(3),
  modestyPanelEnabled: z.boolean().default(false),
  cableGrommetEnabled: z.boolean().default(false),
  kneeSpaceWidthCm: z.number().positive().default(60),
  kneeSpaceHeightCm: z.number().positive().default(65),
  supportType: SupportTypeSchema.default("sides"),
  legHeightCm: z.number().nonnegative().default(15),
  plinthHeightCm: z.number().nonnegative().default(8),
  wallMounted: z.boolean().default(false),
  hangingRodEnabled: z.boolean().default(true),
  slideDoorsEnabled: z.boolean().default(false),
  hingedDoorsEnabled: z.boolean().default(false),
});
export type LayoutInteriorConfig = z.infer<typeof LayoutInteriorConfigSchema>;

export const DoorStyleSchema = z.enum(["hinged", "sliding"]);
export type DoorStyle = z.infer<typeof DoorStyleSchema>;

export const LayoutDoorsConfigSchema = DoorsConfigSchema.extend({
  style: DoorStyleSchema.default("hinged"),
});
export type LayoutDoorsConfig = z.infer<typeof LayoutDoorsConfigSchema>;

export const DEFAULT_LAYOUT_DOORS_CONFIG: LayoutDoorsConfig = {
  mode: "none",
  opening: "left",
  style: "hinged",
};

export const LayoutParamsSchema = z.object({
  topCompartment: TopCompartmentSchema,
  interior: LayoutInteriorConfigSchema,
  backPanel: BackPanelConfigSchema.default(DEFAULT_BACK_PANEL_CONFIG),
  doors: LayoutDoorsConfigSchema.default(DEFAULT_LAYOUT_DOORS_CONFIG),
  bays: z.array(BayConfigSchema).default([]),
});
export type LayoutParams = z.infer<typeof LayoutParamsSchema>;

const commonV3StateFields = {
  schemaVersion: z.literal("3.0.0"),
  archetype: z.string().min(1),
  units: z.enum(["cm", "mm"]),
  materials: MaterialsSelectionSchema,
  viewport: ViewportSchema,
};

export const UnderStairsCabinetStateSchema = z.object({
  ...commonV3StateFields,
  type: z.literal("under_stairs_cabinet"),
  dimensions: CabinetDimensionsSchema,
  params: CabinetParamsSchema,
});
export type UnderStairsCabinetState = z.infer<typeof UnderStairsCabinetStateSchema>;

export const BenchStateSchema = z.object({
  ...commonV3StateFields,
  type: z.literal("bench"),
  dimensions: CabinetDimensionsSchema,
  params: CabinetParamsSchema,
});
export type BenchState = z.infer<typeof BenchStateSchema>;

function layoutStateSchema<T extends FurnitureTypeCode>(type: T) {
  return z.object({
    ...commonV3StateFields,
    type: z.literal(type),
    dimensions: LayoutDimensionsSchema,
    params: LayoutParamsSchema,
  });
}

export const OrganizerStateSchema = layoutStateSchema("organizer");
export const ClosetStateSchema = layoutStateSchema("closet");
export const NightstandStateSchema = layoutStateSchema("nightstand");
export const CornerCabinetStateSchema = layoutStateSchema("corner_cabinet");
export const DeskStateSchema = layoutStateSchema("desk");
export const DresserStateSchema = layoutStateSchema("dresser");
export const ShoeRackStateSchema = layoutStateSchema("shoe_rack");
export const VanityStateSchema = layoutStateSchema("vanity");

export const ConfiguratorStateV3Schema = z.discriminatedUnion("type", [
  UnderStairsCabinetStateSchema,
  BenchStateSchema,
  OrganizerStateSchema,
  ClosetStateSchema,
  NightstandStateSchema,
  CornerCabinetStateSchema,
  DeskStateSchema,
  DresserStateSchema,
  ShoeRackStateSchema,
  VanityStateSchema,
]);
export type ConfiguratorStateV3 = z.infer<typeof ConfiguratorStateV3Schema>;

/** Esquema v2 legado, conservado para migrar estados persistidos/importados. */
export const LegacyConfiguratorStateV2Schema = z.object({
  schemaVersion: z.literal("2.0.0"),
  archetype: z.string().min(1),
  units: z.enum(["cm", "mm"]),
  dimensions: CabinetDimensionsSchema,
  topCompartment: TopCompartmentSchema,
  interior: InteriorConfigSchema,
  materials: MaterialsSelectionSchema,
  backPanel: BackPanelConfigSchema.default(DEFAULT_BACK_PANEL_CONFIG),
  doors: DoorsConfigSchema.default(DEFAULT_DOORS_CONFIG),
  viewport: ViewportSchema,
});
export type LegacyConfiguratorStateV2 = z.infer<typeof LegacyConfiguratorStateV2Schema>;

function inferLegacyStateType(archetype: unknown): ImplementedFurnitureTypeCode {
  return typeof archetype === "string" && archetype.toLowerCase().includes("bench")
    ? "bench"
    : "under_stairs_cabinet";
}

/**
 * Migra un estado v2 al estado v3 con `type` y `params` sin pérdida de datos.
 * Si ya es v3 lo devuelve intacto para que lo valide el esquema discriminado.
 */
export function migrateConfiguratorState(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const candidate = input as Record<string, unknown>;
  if (candidate.schemaVersion === "3.0.0" && typeof candidate.type === "string") {
    return { ...candidate, viewport: normalizeViewport(candidate.viewport) };
  }
  const nestedParams =
    candidate.params && typeof candidate.params === "object" && !Array.isArray(candidate.params)
      ? (candidate.params as Record<string, unknown>)
      : null;
  const type =
    typeof candidate.type === "string" && isImplementedFurnitureType(candidate.type)
      ? candidate.type
      : inferLegacyStateType(candidate.archetype);
  return {
    schemaVersion: "3.0.0",
    type,
    archetype: candidate.archetype,
    units: candidate.units,
    dimensions: candidate.dimensions,
    params: {
      topCompartment: nestedParams?.topCompartment ?? candidate.topCompartment,
      interior: nestedParams?.interior ?? candidate.interior,
      ...(nestedParams?.backPanel !== undefined || candidate.backPanel !== undefined
        ? { backPanel: nestedParams?.backPanel ?? candidate.backPanel }
        : {}),
      ...(nestedParams?.doors !== undefined || candidate.doors !== undefined
        ? { doors: nestedParams?.doors ?? candidate.doors }
        : {}),
    },
    materials: candidate.materials,
    viewport: normalizeViewport(candidate.viewport),
  };
}

export const ConfiguratorStateSchema = z.preprocess(
  migrateConfiguratorState,
  ConfiguratorStateV3Schema
);
export type ConfiguratorState = z.infer<typeof ConfiguratorStateSchema>;

export const ThemeColorsSchema = z.object({
  primary: z.string().regex(HEX_COLOR_PATTERN),
  secondary: z.string().regex(HEX_COLOR_PATTERN),
  light: z.string().regex(HEX_COLOR_PATTERN),
  surface: z.string().regex(HEX_COLOR_PATTERN),
  dark: z.string().regex(HEX_COLOR_PATTERN),
  bodyColor: z.string().regex(HEX_COLOR_PATTERN),
  bodyBg: z.string().regex(HEX_COLOR_PATTERN),
  menu: z.string().regex(HEX_COLOR_PATTERN),
  footer: z.string().regex(HEX_COLOR_PATTERN),
  danger: z.string().regex(HEX_COLOR_PATTERN),
  warning: z.string().regex(HEX_COLOR_PATTERN),
  success: z.string().regex(HEX_COLOR_PATTERN),
  info: z.string().regex(HEX_COLOR_PATTERN),
});
export type ThemeColors = z.infer<typeof ThemeColorsSchema>;

export const ThemeFontsSchema = z.object({
  sans: z.string().min(1).max(300).regex(FONT_STACK_PATTERN),
  headings: z.string().min(1).max(300).regex(FONT_STACK_PATTERN),
  monospace: z.string().min(1).max(300).regex(FONT_STACK_PATTERN),
});
export type ThemeFonts = z.infer<typeof ThemeFontsSchema>;

export const ThemeSchema = z.object({
  version: z.string().min(1).max(120),
  colors: ThemeColorsSchema,
  fonts: ThemeFontsSchema,
});
export type Theme = z.infer<typeof ThemeSchema>;

/** Tema por defecto de Odoo 19 (Website "My Website" sin personalizar). */
export const DEFAULT_THEME: Theme = {
  version: "fallback-odoo-19",
  colors: {
    primary: "#714B67",
    secondary: "#F0CDA8",
    light: "#F6F5F4",
    surface: "#FFFFFF",
    dark: "#1B1319",
    bodyColor: "#212529",
    bodyBg: "#FFFFFF",
    menu: "#FFFFFF",
    footer: "#F6F5F4",
    danger: "#DC3545",
    warning: "#FFC107",
    success: "#28A745",
    info: "#17A2B8",
  },
  fonts: {
    sans: '"Inter", "Odoo Unicode Support Noto", sans-serif',
    headings: '"Inter Tight", "Odoo Unicode Support Noto", sans-serif',
    monospace:
      'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
};

export const REFERENCE_IMAGE_MAX_DATA_URL_LENGTH = 1_400_000;

export const ReferenceImageSchema = z.object({
  dataUrl: z
    .string()
    .min(32)
    .max(REFERENCE_IMAGE_MAX_DATA_URL_LENGTH)
    .regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
  source: z.enum(["scene", "fallback"]).default("scene"),
});
export type ReferenceImagePayload = z.infer<typeof ReferenceImageSchema>;

export const CartRequestSchema = z.object({
  state: ConfiguratorStateSchema,
  referenceImage: ReferenceImageSchema.optional(),
});
export type CartRequest = z.infer<typeof CartRequestSchema>;

export const QuoteRequestSchema = z.object({
  state: ConfiguratorStateSchema,
});
export type QuoteRequest = z.infer<typeof QuoteRequestSchema>;

export const ArchetypeSaveRequestSchema = z.object({
  code: z.string().min(1),
  state: ConfiguratorStateSchema,
  referenceImage: ReferenceImageSchema.optional(),
});
export type ArchetypeSaveRequest = z.infer<typeof ArchetypeSaveRequestSchema>;

export type ValidationSeverity = "error" | "warning";

export interface ValidationIssue {
  code: string;
  severity: ValidationSeverity;
  message: string;
  field?: string;
}
