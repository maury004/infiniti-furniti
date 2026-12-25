import { z } from "zod";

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
  pricePerMeterCents: z.number().int().nonnegative(),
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

export const ArchetypeGeometrySchema = z.enum(["sloped_cabinet", "flat_bench"]);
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

export const ArchetypeSpecSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    label: z.string().min(1),
    description: z.string().default(""),
    icon: z.string().min(1).default("▭"),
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
export type ArchetypeSpec = z.infer<typeof ArchetypeSpecSchema>;

export const MaterialSpecSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  type: z.string().min(1),
  typeLabel: z.string().min(1).optional(),
  thicknessMm: z.number().positive(),
  pricePerM2Cents: z.number().int().nonnegative(),
  densityKgM3: z.number().positive(),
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
  assemblyDurationMinutes: z.number().positive().optional(),
  assemblyCostPerHourCents: z.number().int().nonnegative().optional(),
  finishingDurationMinutes: z.number().positive().optional(),
  finishingCostPerHourCents: z.number().int().nonnegative().optional(),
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
  materialTypes: z.array(MaterialTypeSpecSchema).default([]),
  colors: z.array(MaterialColorSpecSchema).default([]),
  archetypes: z.array(ArchetypeSpecSchema).default([]),
  hardware: z.array(HardwareSpecSchema).min(1),
  edgeBands: z.array(EdgeBandSpecSchema).default([]),
  pricing: PricingConfigSchema,
  offcuts: z.array(OffcutSchema).default([]),
});
export type Catalog = z.infer<typeof CatalogSchema>;

export const ConfiguratorStateSchema = z.object({
  schemaVersion: z.literal("2.0.0"),
  archetype: z.string().min(1),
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
    shelvesCount: z.number().int().min(0).max(24),
    verticalDivisionsPerShelf: z.number().int().min(0).max(8).default(1),
    drawersCount: z.number().int().min(0).max(16),
    drawerGapMm: z.number().min(0).max(50),
  }),
  materials: z.object({
    primaryId: z.string().min(1),
    secondaryId: z.string().min(1),
    hardwareId: z.string().min(1),
  }),
  backPanel: BackPanelConfigSchema.default({
    enabled: false,
    materialId: "mel-white-18",
    thicknessMode: "custom",
    thicknessMm: 3,
  }),
  doors: DoorsConfigSchema.default({ mode: "none", opening: "left" }),
  viewport: z.object({
    mode: z.enum(["wizard", "expert"]),
    stepIndex: z.number().int().min(0).max(10),
    showDimensions: z.boolean(),
    showHumanScale: z.boolean(),
    humanHeightCm: z.number().min(100).max(230),
    openFactor: z.number().min(0).max(1),
    openDoorsFactor: z.number().min(0).max(1).default(0),
  }),
});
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
