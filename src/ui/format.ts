import type { ConfiguratorState, MaterialType } from "../core";

export type Units = ConfiguratorState["units"];

export function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("es-ES", { maximumFractionDigits }).format(value);
}

export function cmToDisplay(cm: number, units: Units): number {
  return units === "mm" ? Math.round(cm * 10) : Math.round(cm * 10) / 10;
}

export function displayToCm(value: number, units: Units): number {
  return units === "mm" ? value / 10 : value;
}

export function formatLengthCm(cm: number, units: Units): string {
  if (units === "mm") return `${Math.round(cm * 10)} mm`;
  return `${formatNumber(cm, 1)} cm`;
}

export function formatKg(kg: number): string {
  return `${formatNumber(kg, 2)} kg`;
}

export const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  melamine: "Melamina",
  textured_melamine: "Melamina texturizada",
  plywood: "Contrachapado",
  mdf_lacquered: "MDF lacado",
  solid_wood: "Madera maciza",
};

export const ARCHETYPE_LABELS: Record<ConfiguratorState["archetype"], string> = {
  under_stairs_cabinet: "Armario bajo escalera",
  custom_bench: "Banco / mueble bajo",
};
