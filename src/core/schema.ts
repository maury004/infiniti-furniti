import { z } from "zod";

export const ARCHETYPE_IDS = ["under_stairs_cabinet", "custom_bench"] as const;
export type ArchetypeId = (typeof ARCHETYPE_IDS)[number];

export const MATERIAL_TYPES = [
  "melamine",
  "textured_melamine",
  "plywood",
  "mdf_lacquered",
  "solid_wood",
] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export type UnitSystem = "cm" | "mm";

export const EdgeBandSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  thicknessMm: z.number().positive(),
  pricePerMeterCents: z.number().int().nonnegative(),
});
export type EdgeBandSpec = z.infer<typeof EdgeBandSpecSchema>;

export const MaterialSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(MATERIAL_TYPES),
  typeLabel: z.string().min(1).optional(),
  thicknessMm: z.number().positive(),
  pricePerM2Cents: z.number().int().nonnegative(),
  densityKgM3: z.number().positive(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1).default(0),
  textureUrl: z.string().min(1).optional(),
  hasTexture: z.boolean().optional(),
  boardWidthMm: z.number().int().min(100).optional(),
  boardHeightMm: z.number().int().min(100).optional(),
  defaultEdgeBandId: z.string().min(1).optional(),
});
export type MaterialSpec = z.infer<typeof MaterialSpecSchema>;

export const HardwareSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  unitPriceCents: z.number().int().nonnegative(),
  weightKg: z.number().nonnegative(),
});
export type HardwareSpec = z.infer<typeof HardwareSpecSchema>;

export const PricingConfigSchema = z.object({
  marginPct: z.number().min(0).max(500),
  edgeBandingPricePerMeterCents: z.number().int().nonnegative(),
  defaultBoardWidthMm: z.number().int().min(100),
  defaultBoardHeightMm: z.number().int().min(100),
  kerfMm: z.number().nonnegative(),
  minRemnantWidthMm: z.number().int().nonnegative(),
  minRemnantHeightMm: z.number().int().nonnegative(),
});
export type PricingConfig = z.infer<typeof PricingConfigSchema>;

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
  hardware: z.array(HardwareSpecSchema).min(1),
  edgeBands: z.array(EdgeBandSpecSchema).default([]),
  pricing: PricingConfigSchema,
  offcuts: z.array(OffcutSchema).default([]),
});
export type Catalog = z.infer<typeof CatalogSchema>;

export const ConfiguratorStateSchema = z.object({
  schemaVersion: z.literal("2.0.0"),
  archetype: z.enum(ARCHETYPE_IDS),
  units: z.enum(["cm", "mm"]),
  dimensions: z.object({
    widthCm: z.number().positive(),
    depthCm: z.number().positive(),
    heightLeftCm: z.number().positive(),
    heightRightCm: z.number().positive(),
  }),
  topCompartment: z.object({
    enabled: z.boolean(),
    heightCm: z.number().positive(),
  }),
  interior: z.object({
    shelvesCount: z.number().int().min(0).max(12),
    drawersCount: z.number().int().min(0).max(8),
    drawerGapMm: z.number().min(0).max(50),
  }),
  materials: z.object({
    primaryId: z.string().min(1),
    secondaryId: z.string().min(1),
    hardwareId: z.string().min(1),
  }),
  viewport: z.object({
    mode: z.enum(["wizard", "expert"]),
    stepIndex: z.number().int().min(0).max(10),
    showDimensions: z.boolean(),
    showHumanScale: z.boolean(),
    humanHeightCm: z.number().min(100).max(230),
    openFactor: z.number().min(0).max(1),
  }),
});
export type ConfiguratorState = z.infer<typeof ConfiguratorStateSchema>;

export const CartRequestSchema = z.object({
  state: ConfiguratorStateSchema,
});
export type CartRequest = z.infer<typeof CartRequestSchema>;

export type ValidationSeverity = "error" | "warning";

export interface ValidationIssue {
  code: string;
  severity: ValidationSeverity;
  message: string;
  field?: string;
}
