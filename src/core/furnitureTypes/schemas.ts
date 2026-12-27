import { z } from "zod";
import type { Condition } from "./conditions";
import type { FieldSpec, MenuStepSpec } from "./menuTypes";

export const FieldConditionSchema = z.object({
  field: z.string().min(1),
  op: z.enum(["eq", "neq", "in", "gt", "gte", "lt", "lte", "truthy"]),
  value: z.unknown().optional(),
});

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    FieldConditionSchema,
    z.object({ all: z.array(ConditionSchema) }),
    z.object({ any: z.array(ConditionSchema) }),
    z.object({ not: ConditionSchema }),
  ])
);

export const FieldOptionSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  ariaLabel: z.string().min(1).optional(),
});

export const FieldKindSchema = z.enum([
  "number",
  "integer",
  "toggle",
  "segmented",
  "select",
  "material",
  "hardware",
  "repeatable",
]);

export const LimitKeySchema = z.enum([
  "minWidthCm",
  "maxWidthCm",
  "minDepthCm",
  "maxDepthCm",
  "minHeightCm",
  "maxHeightCm",
  "minTopCompartmentHeightCm",
  "maxTopCompartmentHeightCm",
  "minShelves",
  "maxShelves",
  "minVerticalDivisionsPerShelf",
  "maxVerticalDivisionsPerShelf",
  "minDrawers",
  "maxDrawers",
  "minDrawerGapMm",
  "maxDrawerGapMm",
]);

export const FieldSpecSchema: z.ZodType<FieldSpec> = z.lazy(() =>
  z.object({
    key: z.string().min(1),
    label: z.string().min(1),
    hint: z.string().optional(),
    kind: FieldKindSchema,
    unit: z.string().optional(),
    required: z.boolean().optional(),
    options: z.array(FieldOptionSchema).optional(),
    optionsSource: z
      .enum(["static", "allowedMaterials", "allMaterials", "hardware", "drawerTypes"])
      .optional(),
    multiple: z.boolean().optional(),
    itemFields: z.array(FieldSpecSchema).optional(),
    itemLabel: z.string().optional(),
    defaultItem: z.record(z.string(), z.unknown()).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    step: z.number().optional(),
    minLimit: LimitKeySchema.optional(),
    maxLimit: LimitKeySchema.optional(),
    visibleWhen: ConditionSchema.optional(),
    enabledWhen: ConditionSchema.optional(),
    requiredWhen: ConditionSchema.optional(),
    mirrorTo: z.array(z.string().min(1)).optional(),
    lockedWhenArchetypeFlag: z.enum(["backPanelRequired"]).optional(),
    showFilterNote: z.boolean().optional(),
  })
);

export const MenuStepSpecSchema: z.ZodType<MenuStepSpec> = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  hint: z.string().default(""),
  sequence: z.number().int().optional(),
  fixedMode: z
    .union([z.enum(["start", "end"]), z.null()])
    .optional()
    .transform((value) => value ?? undefined),
  optional: z.boolean().optional(),
  visible: z.boolean().optional(),
  visibleWhen: ConditionSchema.optional(),
  presentation: z.enum(["fields", "archetype", "summary"]).optional(),
  fields: z.array(FieldSpecSchema).default([]),
  note: z.string().optional(),
});

export const FurnitureTypeCatalogSpecSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  code: z.string().min(1),
  label: z.string().min(1),
  category: z.string().min(1).default("Especiales"),
  description: z.string().default(""),
  longDescription: z.string().optional(),
  icon: z.string().min(1).default("▦"),
  sequence: z.number().int().default(10),
  blueprint: z.string().optional(),
  capabilities: z.array(z.string().min(1)).default([]),
  active: z.boolean().default(true),
  contractVersion: z.string().optional(),
  steps: z.array(MenuStepSpecSchema).default([]),
});
export type FurnitureTypeCatalogSpec = z.infer<typeof FurnitureTypeCatalogSpecSchema>;
