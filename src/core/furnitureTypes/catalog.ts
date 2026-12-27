import type { Catalog } from "../schema";
import type { FurnitureTypeCode } from "./codes";

export type FurnitureCategory = "Organización" | "Dormitorio" | "Trabajo" | "Especiales";

export interface FurnitureTypeCatalogSeed {
  code: FurnitureTypeCode;
  label: string;
  category: FurnitureCategory;
  description: string;
  longDescription: string;
  icon: string;
  order: number;
  capabilities: readonly string[];
}

/** Metadatos comerciales base por tipo; Odoo podrá sobrescribirlos en FIX-031. */
export const FURNITURE_TYPE_CATALOG_SEED: Record<FurnitureTypeCode, FurnitureTypeCatalogSeed> = {
  organizer: {
    code: "organizer",
    label: "Organizador",
    category: "Organización",
    description: "Estantes, cubos y grillas abiertas",
    longDescription: "Muebles de almacenamiento abierto con grillas y cubos configurables.",
    icon: "▦",
    order: 10,
    capabilities: ["Columnas y filas", "Repisas", "Cajones opcionales", "Puertas", "Fondo y zócalo"],
  },
  closet: {
    code: "closet",
    label: "Closet",
    category: "Dormitorio",
    description: "Clósets y vestidores por bahías",
    longDescription: "Clósets modulares con bahías repetibles, barras de colgar, cajones y puertas.",
    icon: "▥",
    order: 20,
    capabilities: ["Bahías repetibles", "Barras de colgar", "Repisas y cajones", "Zapatero", "Puertas batientes o corredizas"],
  },
  nightstand: {
    code: "nightstand",
    label: "Velador",
    category: "Dormitorio",
    description: "Mesas de noche con cajones y nicho",
    longDescription: "Veladores a medida con cajones, nicho abierto y soporte a piso o colgado.",
    icon: "▤",
    order: 30,
    capabilities: ["Cajones", "Nicho abierto", "Puerta opcional", "Patas o zócalo", "Pasacables"],
  },
  corner_cabinet: {
    code: "corner_cabinet",
    label: "Esquinero",
    category: "Especiales",
    description: "Muebles en L o diagonal para esquinas",
    longDescription: "Muebles esquineros en L o diagonal con tramos independientes y módulo de esquina.",
    icon: "◢",
    order: 40,
    capabilities: ["Dos tramos", "Ángulo configurable", "Módulo de esquina", "Repisas y cajones", "Puertas y frentes"],
  },
  desk: {
    code: "desk",
    label: "Escritorio",
    category: "Trabajo",
    description: "Escritorios rectos, con cajonera o altos",
    longDescription: "Escritorios a medida con tablero, soportes, hueco de piernas y cajonera opcional.",
    icon: "⌸",
    order: 50,
    capabilities: ["Tablero a medida", "Soportes laterales o patas", "Cajonera", "Hueco de piernas", "Pasacables"],
  },
  dresser: {
    code: "dresser",
    label: "Cómoda",
    category: "Dormitorio",
    description: "Cómodas de cajones para dormitorio",
    longDescription: "Cómodas con filas de cajones, tiradores y espejo opcional.",
    icon: "▤",
    order: 60,
    capabilities: ["Filas de cajones", "Tiradores", "Espejo opcional", "Patas o zócalo", "Fondo"],
  },
  shoe_rack: {
    code: "shoe_rack",
    label: "Zapatera",
    category: "Organización",
    description: "Zapateras abiertas, con banco o torre",
    longDescription: "Zapateras de niveles inclinados o rectos, con banco y puertas opcionales.",
    icon: "▥",
    order: 70,
    capabilities: ["Niveles inclinados", "Banco", "Puertas", "Torre vertical", "Fondo"],
  },
  vanity: {
    code: "vanity",
    label: "Peinadora",
    category: "Dormitorio",
    description: "Peinadoras con espejo y cajones",
    longDescription: "Peinadoras con tablero, espejo, cajones y accesorios de tocador.",
    icon: "◉",
    order: 80,
    capabilities: ["Espejo", "Cajones y nicho", "Tablero", "Iluminación opcional", "Soporte"],
  },
  under_stairs_cabinet: {
    code: "under_stairs_cabinet",
    label: "Bajo escalera",
    category: "Especiales",
    description: "Muebles con cubierta inclinada y maletero",
    longDescription: "Mueble bajo escalera con cubierta inclinada, maletero y cajones o puertas.",
    icon: "◺",
    order: 90,
    capabilities: ["Cubierta inclinada", "Maletero", "Repisas y divisiones", "Cajones", "Puertas y respaldo"],
  },
  bench: {
    code: "bench",
    label: "Banco",
    category: "Especiales",
    description: "Bancos y muebles de recibidor",
    longDescription: "Bancos recibidores con repisas, cajones y puertas opcionales.",
    icon: "▭",
    order: 100,
    capabilities: ["Altura uniforme", "Repisas", "Cajones", "Puertas", "Respaldo"],
  },
};

export interface CatalogFurnitureType extends FurnitureTypeCatalogSeed {
  activeArchetypeCount: number;
}

/** Tipos con al menos un arquetipo activo, en el orden del catálogo. */
export function listFurnitureTypes(catalog: Catalog): CatalogFurnitureType[] {
  const active = catalog.archetypes.filter((archetype) => archetype.active !== false);
  const counts = new Map<string, number>();
  for (const archetype of active) {
    counts.set(archetype.typeCode, (counts.get(archetype.typeCode) ?? 0) + 1);
  }
  return Object.values(FURNITURE_TYPE_CATALOG_SEED)
    .map((seed) => ({
      ...seed,
      activeArchetypeCount: counts.get(seed.code) ?? 0,
    }))
    .filter((type) => type.activeArchetypeCount > 0)
    .sort((a, b) => a.order - b.order);
}

export function listArchetypesForType(catalog: Catalog, typeCode: string) {
  return catalog.archetypes
    .filter((archetype) => archetype.active !== false && archetype.typeCode === typeCode)
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

export function findFurnitureTypeSeed(typeCode: string): FurnitureTypeCatalogSeed | undefined {
  return (FURNITURE_TYPE_CATALOG_SEED as Record<string, FurnitureTypeCatalogSeed | undefined>)[typeCode];
}
