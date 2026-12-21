import type { Catalog, ConfiguratorState, Theme } from "../schema";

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
      boardWidthMm: 2400,
      boardHeightMm: 3050,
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
      boardWidthMm: 1220,
      boardHeightMm: 2440,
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
  edgeBands: [
    {
      id: "pvc-white-22",
      code: "pvc-white-22",
      label: "Canto PVC blanco 22 mm",
      colorHex: "#F2EFE8",
      thicknessMm: 0.4,
      pricePerMeterCents: 250,
    },
    {
      id: "abs-graphite-22",
      code: "abs-graphite-22",
      label: "Canto ABS grafito 22 mm",
      colorHex: "#3A3D42",
      thicknessMm: 1,
      pricePerMeterCents: 500,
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

export const testTheme: Theme = {
  version: "test-theme-1",
  colors: {
    primary: "#0F6B5C",
    secondary: "#E9A23B",
    light: "#EEF4F2",
    surface: "#FFFFFF",
    dark: "#101828",
    bodyColor: "#1F2A28",
    bodyBg: "#FFFFFF",
    menu: "#FFFFFF",
    footer: "#EEF4F2",
    danger: "#B42318",
    warning: "#B54708",
    success: "#067647",
    info: "#0BA5EC",
  },
  fonts: {
    sans: '"Inter", "Odoo Unicode Support Noto", sans-serif',
    headings: '"Fraunces", Georgia, serif',
    monospace: 'ui-monospace, "Cascadia Mono", Consolas, monospace',
  },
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
