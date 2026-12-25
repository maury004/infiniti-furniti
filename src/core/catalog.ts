import {
  CatalogSchema,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
  type HardwareSpec,
  type MaterialColorSpec,
  type MaterialSpec,
  type MaterialTypeSpec,
  type PricingConfig,
} from "./schema";

export class CatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogError";
  }
}

export const BUILT_IN_MATERIAL_TYPES: MaterialTypeSpec[] = [
  { id: "melamine", code: "melamine", label: "Melamina" },
  { id: "textured_melamine", code: "textured_melamine", label: "Melamina texturizada" },
  { id: "plywood", code: "plywood", label: "Contrachapado" },
  { id: "mdf_lacquered", code: "mdf_lacquered", label: "MDF lacado" },
  { id: "solid_wood", code: "solid_wood", label: "Madera maciza" },
];

const COMMON_LIMITS = {
  minWidthCm: 40,
  maxWidthCm: 400,
  minDepthCm: 20,
  maxDepthCm: 100,
  minHeightCm: 30,
  maxHeightCm: 300,
  minTopCompartmentHeightCm: 15,
  maxTopCompartmentHeightCm: 80,
  minShelves: 0,
  maxShelves: 12,
  minVerticalDivisionsPerShelf: 0,
  maxVerticalDivisionsPerShelf: 6,
  minDrawers: 0,
  maxDrawers: 8,
  minDrawerGapMm: 3,
  maxDrawerGapMm: 20,
} as const;

/**
 * Arquetipos integrados de respaldo (equivalentes a la semilla de Odoo) para
 * catálogos antiguos que aún no exponen `archetypes`. La fuente de verdad es Odoo.
 */
export const BUILT_IN_ARCHETYPES: ArchetypeSpec[] = [
  {
    id: "under_stairs_cabinet",
    code: "under_stairs_cabinet",
    label: "Armario bajo escalera",
    description: "Aprovecha la pendiente con cubierta inclinada y frente escalonado.",
    icon: "◺",
    geometry: "sloped_cabinet",
    defaults: {
      widthCm: 120,
      depthCm: 45,
      heightLeftCm: 180,
      heightRightCm: 100,
      topCompartmentEnabled: false,
      topCompartmentHeightCm: 35,
      shelvesCount: 2,
      verticalDivisionsPerShelf: 1,
      drawersCount: 2,
      drawerGapMm: 4,
      backPanelThicknessMode: "custom",
      backPanelThicknessMm: 3,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
    limits: { ...COMMON_LIMITS },
    allowedMaterialTypeIds: [],
    allowedColorIds: [],
    defaultPrimaryMaterialId: "mel-white-18",
    defaultSecondaryMaterialId: "mel-oak-18",
    defaultBackPanelMaterialId: "mel-white-18",
    defaultHardwareId: "kit-drawer-premium",
    backPanelRequired: true,
    active: true,
  },
  {
    id: "custom_bench",
    code: "custom_bench",
    label: "Banco / mueble bajo",
    description: "Mueble recto de altura uniforme para recibidor, cama o vestidor.",
    icon: "▭",
    geometry: "flat_bench",
    defaults: {
      widthCm: 140,
      depthCm: 40,
      heightLeftCm: 45,
      heightRightCm: 45,
      topCompartmentEnabled: false,
      topCompartmentHeightCm: 35,
      shelvesCount: 1,
      verticalDivisionsPerShelf: 1,
      drawersCount: 1,
      drawerGapMm: 4,
      backPanelThicknessMode: "custom",
      backPanelThicknessMm: 3,
      defaultDoorMode: "none",
      defaultDoorOpening: "left",
    },
    limits: { ...COMMON_LIMITS },
    allowedMaterialTypeIds: [],
    allowedColorIds: [],
    defaultPrimaryMaterialId: "mel-graphite-18",
    defaultSecondaryMaterialId: "mel-oak-18",
    defaultBackPanelMaterialId: "mel-white-18",
    defaultHardwareId: "kit-drawer-basic",
    backPanelRequired: true,
    active: true,
  },
];

export function parseCatalog(input: unknown): Catalog {
  return CatalogSchema.parse(input);
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function findMaterial(catalog: Catalog, id: string): MaterialSpec | undefined {
  return catalog.materials.find((m) => m.id === id);
}

export function requireMaterial(catalog: Catalog, id: string): MaterialSpec {
  const material = findMaterial(catalog, id);
  if (!material) throw new CatalogError(`Material desconocido: ${id}`);
  return material;
}

export function findHardware(catalog: Catalog, id: string): HardwareSpec | undefined {
  return catalog.hardware.find((h) => h.id === id);
}

export function listArchetypes(
  catalog: Catalog,
  options: { includeInactive?: boolean } = {}
): ArchetypeSpec[] {
  const source = catalog.archetypes.length > 0 ? catalog.archetypes : BUILT_IN_ARCHETYPES;
  return options.includeInactive ? source : source.filter((archetype) => archetype.active);
}

export function findArchetype(
  catalog: Catalog,
  id: string,
  options: { includeInactive?: boolean } = { includeInactive: true }
): ArchetypeSpec | undefined {
  return listArchetypes(catalog, options).find(
    (archetype) => archetype.id === id || archetype.code === id
  );
}

export function requireArchetype(catalog: Catalog, id: string): ArchetypeSpec {
  const archetype = findArchetype(catalog, id);
  if (!archetype) throw new CatalogError(`Arquetipo desconocido: ${id}`);
  return archetype;
}

export function listMaterialTypes(catalog: Catalog): MaterialTypeSpec[] {
  return catalog.materialTypes.length > 0 ? catalog.materialTypes : BUILT_IN_MATERIAL_TYPES;
}

export function findMaterialType(
  catalog: Catalog,
  code: string
): MaterialTypeSpec | undefined {
  return listMaterialTypes(catalog).find((type) => type.id === code || type.code === code);
}

export function materialTypeLabel(catalog: Catalog, material: MaterialSpec): string {
  return material.typeLabel ?? findMaterialType(catalog, material.type)?.label ?? material.type;
}

export function listMaterialColors(catalog: Catalog): MaterialColorSpec[] {
  if (catalog.colors.length > 0) return catalog.colors;
  const seen = new Map<string, MaterialColorSpec>();
  for (const material of catalog.materials) {
    const code = (material.colorId ?? material.colorHex).toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (!code || seen.has(code)) continue;
    seen.set(code, {
      id: code,
      code,
      label: material.colorLabel ?? material.colorHex.toUpperCase(),
      colorHex: material.colorHex,
    });
  }
  return [...seen.values()];
}

export function materialColorLabel(catalog: Catalog, material: MaterialSpec): string | undefined {
  if (material.colorLabel) return material.colorLabel;
  if (!material.colorId) return undefined;
  return catalog.colors.find((color) => color.id === material.colorId || color.code === material.colorId)
    ?.label;
}

export function isMaterialAllowedForArchetype(
  material: MaterialSpec,
  archetype: ArchetypeSpec
): boolean {
  if (
    archetype.allowedMaterialTypeIds.length > 0 &&
    !archetype.allowedMaterialTypeIds.includes(material.type)
  ) {
    return false;
  }
  if (archetype.allowedColorIds.length > 0) {
    if (!material.colorId || !archetype.allowedColorIds.includes(material.colorId)) {
      return false;
    }
  }
  return true;
}

export function listMaterialsForArchetype(
  catalog: Catalog,
  archetype: ArchetypeSpec
): MaterialSpec[] {
  return catalog.materials.filter((material) =>
    isMaterialAllowedForArchetype(material, archetype)
  );
}

export interface EffectiveBoardSize {
  id: string;
  widthMm: number;
  heightMm: number;
  label?: string;
  lot?: string;
  costPerBoardCents?: number;
}

/**
 * Devuelve los tamaños de tablero disponibles para un material.
 * Si el material no tiene variantes específicas, usa su tamaño por defecto o el global.
 */
export function listBoardSizes(
  material: MaterialSpec,
  pricing: Pick<PricingConfig, "defaultBoardWidthMm" | "defaultBoardHeightMm">
): EffectiveBoardSize[] {
  if (material.boardSizes.length > 0) {
    return material.boardSizes.map((size) => ({
      id: size.id,
      widthMm: size.widthMm,
      heightMm: size.heightMm,
      label: size.label,
      lot: size.lot,
      costPerBoardCents: size.costPerBoardCents,
    }));
  }
  const widthMm = material.boardWidthMm ?? pricing.defaultBoardWidthMm;
  const heightMm = material.boardHeightMm ?? pricing.defaultBoardHeightMm;
  return [
    {
      id: `${widthMm}x${heightMm}`,
      widthMm,
      heightMm,
      label: `Tablero ${widthMm} × ${heightMm} mm`,
    },
  ];
}

export function requireHardware(catalog: Catalog, id: string): HardwareSpec {
  const hardware = findHardware(catalog, id);
  if (!hardware) throw new CatalogError(`Herraje desconocido: ${id}`);
  return hardware;
}

export function createDefaultState(
  catalog: Catalog,
  archetypeId?: string
): ConfiguratorState {
  if (catalog.materials.length === 0) {
    throw new CatalogError("El catálogo no contiene materiales");
  }
  const availableArchetypes = listArchetypes(catalog);
  const archetype =
    (archetypeId ? findArchetype(catalog, archetypeId, { includeInactive: false }) : undefined) ??
    availableArchetypes[0] ??
    BUILT_IN_ARCHETYPES[0]!;
  const allowed = catalog.materials.filter((material) =>
    isMaterialAllowedForArchetype(material, archetype)
  );
  const pool = allowed.length > 0 ? allowed : catalog.materials;
  const primary =
    pool.find((material) => material.id === archetype.defaultPrimaryMaterialId) ?? pool[0]!;
  const secondary =
    pool.find(
      (material) =>
        material.id === archetype.defaultSecondaryMaterialId && material.id !== primary.id
    ) ??
    pool.find((material) => material.id !== primary.id) ??
    primary;
  const hardware = catalog.hardware[0];
  if (!hardware) throw new CatalogError("El catálogo no contiene herrajes");
  const selectedHardware =
    catalog.hardware.find((item) => item.id === archetype.defaultHardwareId) ?? hardware;
  const backPanelMaterial =
    pool.find((material) => material.id === archetype.defaultBackPanelMaterialId) ?? primary;

  const { defaults, limits } = archetype;
  const heightLeftCm = clampNumber(
    defaults.heightLeftCm,
    limits.minHeightCm,
    limits.maxHeightCm
  );
  const heightRightCm =
    archetype.geometry === "flat_bench"
      ? heightLeftCm
      : clampNumber(defaults.heightRightCm, limits.minHeightCm, limits.maxHeightCm);

  return {
    schemaVersion: "2.0.0",
    archetype: archetype.id,
    units: "cm",
    dimensions: {
      widthCm: clampNumber(defaults.widthCm, limits.minWidthCm, limits.maxWidthCm),
      depthCm: clampNumber(defaults.depthCm, limits.minDepthCm, limits.maxDepthCm),
      heightLeftCm,
      heightRightCm,
    },
    topCompartment: {
      enabled: defaults.topCompartmentEnabled,
      heightCm: clampNumber(
        defaults.topCompartmentHeightCm,
        limits.minTopCompartmentHeightCm,
        limits.maxTopCompartmentHeightCm
      ),
    },
    interior: {
      shelvesCount: Math.round(
        clampNumber(defaults.shelvesCount, limits.minShelves, limits.maxShelves)
      ),
      verticalDivisionsPerShelf: Math.round(
        clampNumber(
          defaults.verticalDivisionsPerShelf,
          limits.minVerticalDivisionsPerShelf,
          limits.maxVerticalDivisionsPerShelf
        )
      ),
      drawersCount: Math.round(
        clampNumber(defaults.drawersCount, limits.minDrawers, limits.maxDrawers)
      ),
      drawerGapMm: clampNumber(
        defaults.drawerGapMm,
        limits.minDrawerGapMm,
        limits.maxDrawerGapMm
      ),
    },
    materials: {
      primaryId: primary.id,
      secondaryId: secondary.id,
      hardwareId: selectedHardware.id,
    },
    backPanel: {
      enabled: archetype.backPanelRequired,
      materialId: backPanelMaterial.id,
      thicknessMode: defaults.backPanelThicknessMode,
      thicknessMm: clampNumber(defaults.backPanelThicknessMm, 0.5, 50),
    },
    doors: {
      mode: defaults.defaultDoorMode,
      opening: defaults.defaultDoorOpening,
    },
    viewport: {
      mode: "wizard",
      stepIndex: 0,
      showDimensions: true,
      showHumanScale: false,
      humanHeightCm: 175,
      openFactor: 0,
      openDoorsFactor: 0,
    },
  };
}
