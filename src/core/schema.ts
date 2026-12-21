export type ArchetypeId = "under_stairs_cabinet" | "custom_bench";
export type UnitSystem = "cm" | "mm";

export interface MaterialSpec {
  id: string;
  code?: string;
  label: string;
  type: "melamine" | "textured_melamine" | "plywood" | "mdf_lacquered" | "solid_wood";
  thicknessMm: number;
  pricePerM2: number;
  densityKgM3: number;
  colorHex: string;
  roughness: number;
  metalness?: number;
  textureUrl?: string;
}

export interface ConfiguratorState {
  schemaVersion: "2.0.0";
  archetype: ArchetypeId;
  units: UnitSystem;
  dimensions: {
    widthCm: number;
    depthCm: number;
    heightLeftCm: number;
    heightRightCm: number;
  };
  topCompartment: {
    enabled: boolean;
    heightCm: number;
  };
  interior: {
    shelvesCount: number;
    drawersCount: number;
    drawerGapMm: number;
  };
  materials: {
    primary: MaterialSpec;
    secondary: MaterialSpec;
    hardware: { id: string; label: string; colorHex: string; unitPrice: number; weightKg: number };
  };
  viewport: {
    mode: "wizard" | "expert";
    stepIndex: number;
    showDimensions: boolean;
    showHumanScale: boolean;
    humanHeightCm: number;
    openFactor: number;
  };
}
