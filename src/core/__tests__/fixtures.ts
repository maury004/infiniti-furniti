import type { Catalog, ConfiguratorState } from "../schema";

export const testCatalog: Catalog = {
  version: "test-1",
  currency: "EUR",
  product: { id: 1, name: "Mueble a medida", taxIds: [] },
  materials: [
    {
      id: "mel-white-18",
      code: "mel-white-18",
      label: "Melamina blanca 18 mm",
      type: "melamine",
      typeLabel: "Melamina",
      thicknessMm: 18,
      pricePerM2Cents: 2800,
      densityKgM3: 680,
      colorHex: "#F2EFE8",
      roughness: 0.55,
      metalness: 0,
      hasTexture: false,
    },
    {
      id: "mel-oak-18",
      code: "mel-oak-18",
      label: "Roble natural 18 mm",
      type: "melamine",
      thicknessMm: 18,
      pricePerM2Cents: 3900,
      densityKgM3: 700,
      colorHex: "#B88A5A",
      roughness: 0.62,
      metalness: 0,
    },
  ],
  hardware: [
    {
      id: "kit-drawer",
      label: "Kit de cajón premium",
      colorHex: "#2B2B2B",
      unitPriceCents: 2500,
      weightKg: 1.2,
    },
  ],
  pricing: {
    marginPct: 20,
    edgeBandingPricePerMeterCents: 250,
    defaultBoardWidthMm: 2400,
    defaultBoardHeightMm: 3050,
    kerfMm: 4,
    minRemnantWidthMm: 150,
    minRemnantHeightMm: 150,
  },
  offcuts: [],
};

export function makeState(overrides: Partial<ConfiguratorState> = {}): ConfiguratorState {
  return {
    schemaVersion: "2.0.0",
    archetype: "under_stairs_cabinet",
    units: "cm",
    dimensions: { widthCm: 120, depthCm: 45, heightLeftCm: 180, heightRightCm: 100 },
    topCompartment: { enabled: false, heightCm: 35 },
    interior: { shelvesCount: 2, drawersCount: 2, drawerGapMm: 4 },
    materials: {
      primaryId: "mel-white-18",
      secondaryId: "mel-oak-18",
      hardwareId: "kit-drawer",
    },
    viewport: {
      mode: "wizard",
      stepIndex: 0,
      showDimensions: true,
      showHumanScale: false,
      humanHeightCm: 175,
      openFactor: 0,
    },
    ...overrides,
  };
}
