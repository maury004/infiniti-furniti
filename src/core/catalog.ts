import {
  CatalogSchema,
  type Catalog,
  type ConfiguratorState,
  type HardwareSpec,
  type MaterialSpec,
  type PricingConfig,
} from "./schema";

export class CatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogError";
  }
}

export function parseCatalog(input: unknown): Catalog {
  return CatalogSchema.parse(input);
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

export function createDefaultState(catalog: Catalog): ConfiguratorState {
  const [primary, ...rest] = catalog.materials;
  if (!primary) throw new CatalogError("El catálogo no contiene materiales");
  const secondary = rest[0] ?? primary;
  const hardware = catalog.hardware[0];
  if (!hardware) throw new CatalogError("El catálogo no contiene herrajes");

  return {
    schemaVersion: "2.0.0",
    archetype: "under_stairs_cabinet",
    units: "cm",
    dimensions: {
      widthCm: 120,
      depthCm: 45,
      heightLeftCm: 180,
      heightRightCm: 100,
    },
    topCompartment: {
      enabled: false,
      heightCm: 35,
    },
    interior: {
      shelvesCount: 2,
      drawersCount: 2,
      drawerGapMm: 4,
    },
    materials: {
      primaryId: primary.id,
      secondaryId: secondary.id,
      hardwareId: hardware.id,
    },
    viewport: {
      mode: "wizard",
      stepIndex: 0,
      showDimensions: true,
      showHumanScale: false,
      humanHeightCm: 175,
      openFactor: 0,
    },
  };
}
