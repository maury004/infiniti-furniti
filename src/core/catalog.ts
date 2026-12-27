import {
  CatalogSchema,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
  type DrawerTypeSpec,
  type HardwareSpec,
  type BayConfig,
  type LayoutInteriorConfig,
  type MaterialColorSpec,
  type MaterialSpec,
  type MaterialTypeSpec,
  type PricingConfig,
} from "./schema";
import { getFurnitureTypeDefinition } from "./furnitureTypes";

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
    typeCode: "under_stairs_cabinet",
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
    typeCode: "bench",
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

export function listDrawerTypes(
  catalog: Catalog,
  options: { includeInactive?: boolean } = {}
): DrawerTypeSpec[] {
  const source = catalog.drawerTypes ?? [];
  return options.includeInactive ? source : source.filter((item) => item.active !== false);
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

function buildLayoutInterior(
  typeCode: string,
  archetype: ArchetypeSpec,
  base: {
    shelvesCount: number;
    verticalDivisionsPerShelf: number;
    drawersCount: number;
    drawerGapMm: number;
  }
): LayoutInteriorConfig {
  const code = archetype.code.toLowerCase();
  const isPedestal =
    code.includes("pedestal") || code.includes("cajonera") || code.includes("dresser");
  const isOrganizerShelf = typeCode === "organizer" && code.includes("shelf");
  const isOrganizer4x2 = typeCode === "organizer" && (code.includes("4x2") || code.includes("4x4"));
  const columnsCount =
    typeCode === "dresser"
      ? archetype.defaults.widthCm >= 110
        ? 2
        : 1
      : typeCode === "organizer"
        ? isOrganizer4x2
          ? 4
          : isOrganizerShelf
            ? 1
            : 3
        : typeCode === "shoe_rack"
          ? 2
          : 1;
  const rowsCount =
    typeCode === "organizer"
      ? isOrganizer4x2
        ? 2
        : isOrganizerShelf
          ? 1
          : 3
      : 2;
  const cubbiesCount = typeCode === "organizer" ? columnsCount * rowsCount : 0;
  const drawersPerColumn =
    typeCode === "dresser"
      ? Math.max(1, Math.min(8, Math.ceil(base.drawersCount / columnsCount)))
      : Math.max(1, Math.min(8, base.drawersCount || 3));
  return {
    ...base,
    columnsCount,
    rowsCount,
    cubbiesCount,
    drawersPerColumn,
    openShelvesCount: 0,
    nicheEnabled:
      typeCode === "nightstand"
        ? code.includes("nicho") || code.includes("2")
        : typeCode === "vanity"
          ? code.includes("nicho")
          : false,
    nicheHeightCm: 18,
    shoeLevels: 4,
    shoeTilted: code.includes("inclin") || code.includes("tilt"),
    benchEnabled: code.includes("bench") || code.includes("banco"),
    benchHeightCm: 45,
    towerEnabled: code.includes("tower") || code.includes("torre"),
    cornerModuleEnabled: true,
    cornerPostEnabled: true,
    mirrorEnabled: code.includes("mirror") || code.includes("espejo"),
    lightEnabled: typeCode === "vanity" && (code.includes("mirror") || code.includes("espejo")),
    pedestalEnabled: isPedestal,
    pedestalSide: code.includes("left") || code.includes("izq") ? "left" : "right",
    pedestalDrawers: 3,
    modestyPanelEnabled: typeCode === "desk" || typeCode === "vanity",
    cableGrommetEnabled: typeCode === "desk" || typeCode === "vanity" || code.includes("float") || code.includes("colgado"),
    kneeSpaceWidthCm: Math.max(35, Math.min(120, archetype.defaults.widthCm - 50)),
    kneeSpaceHeightCm: 65,
    supportType:
      typeCode === "desk" || typeCode === "vanity"
        ? isPedestal
          ? "pedestal"
          : "sides"
        : typeCode === "nightstand" && (code.includes("float") || code.includes("colgado"))
          ? "sides"
          : typeCode === "dresser"
            ? "legs"
            : "sides",
    legHeightCm: typeCode === "dresser" || code.includes("leg") || code.includes("pata") ? 15 : 0,
    plinthHeightCm: 8,
    wallMounted: code.includes("float") || code.includes("colgado") || code.includes("pared"),
    hangingRodEnabled: typeCode === "closet",
    slideDoorsEnabled: code.includes("slide") || code.includes("corred"),
    hingedDoorsEnabled: !(code.includes("slide") || code.includes("corred")),
  };
}

function buildClosetBays(widthCm: number, archetype: ArchetypeSpec): BayConfig[] {
  const code = archetype.code.toLowerCase();
  const count = code.includes("3") || code.includes("open") || code.includes("abierto") ? 3 : 2;
  const bayWidth = Math.max(30, Math.floor((widthCm / count) * 10) / 10);
  const moduleSets: BayConfig["modules"][] =
    count === 2
      ? [
          ["shelf", "hang", "drawers"],
          ["shelf", "hang"],
        ]
      : code.includes("open") || code.includes("abierto")
        ? [
            ["shelf", "hang", "hang"],
            ["shelf", "hang", "drawers"],
            ["shelf", "shoe", "drawers"],
          ]
        : [
            ["shelf", "hang", "drawers"],
            ["shelf", "hang", "shoe"],
            ["shelf", "hang"],
          ];
  return Array.from({ length: count }, (_, index) => ({
    id: `bay-${index + 1}`,
    widthCm: bayWidth,
    modules: [...(moduleSets[index] ?? moduleSets[0]!)],
  }));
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
  const activeDrawerTypes = (catalog.drawerTypes ?? []).filter((item) => item.active !== false);
  const selectedDrawerType =
    activeDrawerTypes.find((item) => item.slideHardwareId === selectedHardware.id) ??
    activeDrawerTypes.find((item) => item.id === archetype.defaultDrawerTypeId) ??
    activeDrawerTypes[0];
  const backPanelMaterial =
    pool.find((material) => material.id === archetype.defaultBackPanelMaterialId) ?? primary;

  const { defaults, limits } = archetype;
  const typeDefinition = getFurnitureTypeDefinition(archetype.typeCode);
  if (!typeDefinition) {
    throw new CatalogError(`Tipo de mueble no implementado en el core: ${archetype.typeCode}`);
  }
  const heightLeftCm = clampNumber(
    defaults.heightLeftCm,
    limits.minHeightCm,
    limits.maxHeightCm
  );
  const heightRightCm =
    archetype.geometry === "flat_bench"
      ? heightLeftCm
      : clampNumber(defaults.heightRightCm, limits.minHeightCm, limits.maxHeightCm);

  const widthCm = clampNumber(defaults.widthCm, limits.minWidthCm, limits.maxWidthCm);
  const depthCm = clampNumber(defaults.depthCm, limits.minDepthCm, limits.maxDepthCm);

  if (typeDefinition.code !== "under_stairs_cabinet" && typeDefinition.code !== "bench") {
    const layoutHeight = clampNumber(
      defaults.heightLeftCm,
      limits.minHeightCm,
      limits.maxHeightCm
    );
    const interior = {
      ...buildLayoutInterior(typeDefinition.code, archetype, {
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
      }),
      ...(selectedDrawerType ? { drawerTypeId: selectedDrawerType.id } : {}),
    };
    const isCorner = typeDefinition.code === "corner_cabinet";
    const doorStyle = archetype.code.toLowerCase().includes("slide") ||
      archetype.code.toLowerCase().includes("corred")
      ? ("sliding" as const)
      : ("hinged" as const);
    const layoutState = {
      schemaVersion: "3.0.0" as const,
      type: typeDefinition.code,
      archetype: archetype.id,
      units: "cm" as const,
      dimensions: {
        widthCm,
        depthCm,
        heightLeftCm: layoutHeight,
        heightRightCm: layoutHeight,
        heightCm: layoutHeight,
        ...(isCorner
          ? {
              runACm: widthCm,
              runBCm: widthCm,
              depthACm: depthCm,
              depthBCm: depthCm,
              angleDeg: archetype.code.toLowerCase().includes("diag") ? 45 : 90,
            }
          : {}),
      },
      params: {
        topCompartment: {
          enabled: defaults.topCompartmentEnabled,
          heightCm: clampNumber(
            defaults.topCompartmentHeightCm,
            limits.minTopCompartmentHeightCm,
            limits.maxTopCompartmentHeightCm
          ),
        },
        interior,
        backPanel: {
          enabled: archetype.backPanelRequired,
          materialId: backPanelMaterial.id,
          thicknessMode: defaults.backPanelThicknessMode,
          thicknessMm: clampNumber(defaults.backPanelThicknessMm, 0.5, 50),
        },
        doors: {
          mode: defaults.defaultDoorMode,
          opening: defaults.defaultDoorOpening,
          style: doorStyle,
        },
        bays:
          typeDefinition.code === "closet" ? buildClosetBays(widthCm, archetype) : [],
      },
      materials: {
        primaryId: primary.id,
        secondaryId: secondary.id,
        hardwareId: selectedHardware.id,
      },
      viewport: {
        mode: "wizard" as const,
        stepId: "arquetipo",
        showDimensions: true,
        showHumanScale: false,
        humanHeightCm: 175,
        openFactor: 0,
        openDoorsFactor: 0,
      },
    };
    return layoutState as ConfiguratorState;
  }

  return {
    schemaVersion: "3.0.0",
    type: typeDefinition.code,
    archetype: archetype.id,
    units: "cm",
    dimensions: {
      widthCm: clampNumber(defaults.widthCm, limits.minWidthCm, limits.maxWidthCm),
      depthCm: clampNumber(defaults.depthCm, limits.minDepthCm, limits.maxDepthCm),
      heightLeftCm,
      heightRightCm,
    },
    params: {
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
        ...(selectedDrawerType ? { drawerTypeId: selectedDrawerType.id } : {}),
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
    },
    materials: {
      primaryId: primary.id,
      secondaryId: secondary.id,
      hardwareId: selectedHardware.id,
    },
    viewport: {
      mode: "wizard",
      stepId: "arquetipo",
      showDimensions: true,
      showHumanScale: false,
      humanHeightCm: 175,
      openFactor: 0,
      openDoorsFactor: 0,
    },
  };
}

/**
 * Estado inicial para «Personalizar desde cero»: usa el primer arquetipo
 * activo del tipo como contrato comercial y parte de una configuración válida.
 */
export function createCustomStateForType(
  catalog: Catalog,
  typeCode: string
): ConfiguratorState {
  const archetype = listArchetypes(catalog).find(
    (candidate) => candidate.typeCode === typeCode
  );
  if (!archetype) {
    throw new CatalogError(`El tipo de mueble no tiene arquetipos activos: ${typeCode}`);
  }
  return createDefaultState(catalog, archetype.id);
}
