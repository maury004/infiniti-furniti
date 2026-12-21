import { CatalogSchema, type Catalog, type ConfiguratorState, type HardwareSpec, type MaterialSpec } from "./schema";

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
