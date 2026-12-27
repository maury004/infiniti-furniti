/**
 * Catálogo de tipos de mueble y blueprints previstos para el configurador.
 * Los tipos marcados en IMPLEMENTED_FURNITURE_TYPE_CODES son los que ya
 * tienen contrato de estado/geometría en esta versión del core.
 */
export const FURNITURE_TYPE_CODES = [
  "under_stairs_cabinet",
  "bench",
  "organizer",
  "closet",
  "nightstand",
  "corner_cabinet",
  "desk",
  "dresser",
  "shoe_rack",
  "vanity",
] as const;

export type FurnitureTypeCode = (typeof FURNITURE_TYPE_CODES)[number];

export const IMPLEMENTED_FURNITURE_TYPE_CODES = [
  "under_stairs_cabinet",
  "bench",
  "organizer",
  "closet",
  "nightstand",
  "corner_cabinet",
  "desk",
  "dresser",
  "shoe_rack",
  "vanity",
] as const;

export type ImplementedFurnitureTypeCode =
  (typeof IMPLEMENTED_FURNITURE_TYPE_CODES)[number];

export const FURNITURE_BLUEPRINTS = [
  "sloped_cabinet",
  "flat_bench",
  "box_layout",
  "desk",
  "modular_closet",
  "corner_cabinet",
] as const;

export type FurnitureBlueprint = (typeof FURNITURE_BLUEPRINTS)[number];

/** Blueprint técnico que corresponde a cada tipo de mueble. */
export const FURNITURE_TYPE_BLUEPRINT: Record<FurnitureTypeCode, FurnitureBlueprint> = {
  under_stairs_cabinet: "sloped_cabinet",
  bench: "flat_bench",
  organizer: "box_layout",
  closet: "modular_closet",
  nightstand: "box_layout",
  corner_cabinet: "corner_cabinet",
  desk: "desk",
  dresser: "box_layout",
  shoe_rack: "box_layout",
  vanity: "desk",
};

export function isImplementedFurnitureType(
  code: string
): code is ImplementedFurnitureTypeCode {
  return (IMPLEMENTED_FURNITURE_TYPE_CODES as readonly string[]).includes(code);
}
