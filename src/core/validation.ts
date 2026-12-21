import { findHardware, findMaterial } from "./catalog";
import { computeInteriorBounds, drawerMinWidthMm, drawerMinimumStackMm } from "./geometry";
import type { Catalog, ConfiguratorState, ValidationIssue } from "./schema";

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

const RANGES = {
  widthCm: [40, 400],
  depthCm: [20, 100],
  heightCm: [30, 300],
  topCompartmentHeightCm: [15, 80],
  humanHeightCm: [100, 230],
  drawerGapMm: [3, 20],
} as const;

export function validateConfig(state: ConfiguratorState, catalog: Catalog): ValidationResult {
  const issues: ValidationIssue[] = [];
  const add = (code: string, message: string, field?: string, severity: "error" | "warning" = "error") => {
    issues.push({ code, message, field, severity });
  };

  const inRange = (value: number, [min, max]: readonly [number, number], field: string, label: string) => {
    if (!Number.isFinite(value) || value < min || value > max) {
      add("OUT_OF_RANGE", `${label} debe estar entre ${min} y ${max}.`, field);
    }
  };

  const { widthCm, depthCm, heightLeftCm, heightRightCm } = state.dimensions;
  inRange(widthCm, RANGES.widthCm, "dimensions.widthCm", "El ancho");
  inRange(depthCm, RANGES.depthCm, "dimensions.depthCm", "El fondo");
  inRange(heightLeftCm, RANGES.heightCm, "dimensions.heightLeftCm", "La altura izquierda");
  inRange(heightRightCm, RANGES.heightCm, "dimensions.heightRightCm", "La altura derecha");

  if (state.archetype === "custom_bench" && Math.abs(heightLeftCm - heightRightCm) > 0.01) {
    add(
      "BENCH_MUST_BE_FLAT",
      "El banco debe tener la misma altura a izquierda y derecha.",
      "dimensions.heightRightCm"
    );
  }

  const primary = findMaterial(catalog, state.materials.primaryId);
  const secondary = findMaterial(catalog, state.materials.secondaryId);
  const hardware = findHardware(catalog, state.materials.hardwareId);
  if (!primary) add("UNKNOWN_MATERIAL", `Material principal desconocido: ${state.materials.primaryId}`, "materials.primaryId");
  if (!secondary) add("UNKNOWN_MATERIAL", `Material secundario desconocido: ${state.materials.secondaryId}`, "materials.secondaryId");
  if (!hardware) add("UNKNOWN_HARDWARE", `Herraje desconocido: ${state.materials.hardwareId}`, "materials.hardwareId");

  inRange(state.interior.drawerGapMm, RANGES.drawerGapMm, "interior.drawerGapMm", "La holgura entre frentes");
  inRange(state.viewport.humanHeightCm, RANGES.humanHeightCm, "viewport.humanHeightCm", "La altura humana de referencia");

  if (state.topCompartment.enabled) {
    inRange(state.topCompartment.heightCm, RANGES.topCompartmentHeightCm, "topCompartment.heightCm", "El maletero superior");
  }

  if (!primary || !secondary) {
    return finalize(issues);
  }

  const primaryThickness = primary.thicknessMm;
  const secondaryThickness = secondary.thicknessMm;
  const W = Math.round(widthCm * 10);
  const hL = Math.round(heightLeftCm * 10);
  const hR = Math.round(heightRightCm * 10);

  if (W - 2 * primaryThickness < 100) {
    add("WIDTH_TOO_SMALL", "El ancho interior es demasiado pequeño para el espesor del material.", "dimensions.widthCm");
  }
  if (state.archetype === "under_stairs_cabinet" && hL === hR) {
    add("SLOPE_NOT_SET", "El armario bajo escalera aún no tiene inclinación; se mostrará como mueble recto.", undefined, "warning");
  }
  if (hL < 30 * 10 || hR < 30 * 10) {
    return finalize(issues);
  }

  const bounds = computeInteriorBounds(state, catalog);
  if (bounds.availableHeightMm < 100) {
    add("NO_INTERIOR_SPACE", "No hay altura interior suficiente con estas medidas.", "dimensions.heightLeftCm");
  }

  if (state.topCompartment.enabled) {
    const compBottom =
      bounds.topCompartmentBaseTopYmm !== null ? bounds.topCompartmentBaseTopYmm - primaryThickness : 0;
    if (compBottom < bounds.bottomYmm + 80) {
      add(
        "TOP_COMPARTMENT_TOO_TALL",
        "El maletero superior deja demasiado poco espacio para el cuerpo inferior.",
        "topCompartment.heightCm"
      );
    }
  }

  const drawer = bounds.drawer;
  if (drawer.count > 0) {
    if (drawer.widthMm < drawerMinWidthMm()) {
      add(
        "DRAWER_TOO_NARROW",
        "El frente de cajón es demasiado estrecho para la holgura indicada.",
        "interior.drawerGapMm"
      );
    }
    const minStack = drawerMinimumStackMm(drawer.count, drawer.gapMm);
    if (drawer.availableHeightMm < minStack) {
      add(
        "DRAWER_EXCEEDS_SLOPE",
        `Los ${drawer.count} cajones no caben bajo la inclinación disponible (${Math.round(drawer.availableHeightMm)} mm disponibles, ${minStack} mm mínimos).`,
        "interior.drawersCount"
      );
    } else if (drawer.heightMm < 120) {
      add(
        "DRAWER_TOO_SHORT",
        "La altura de los frentes de cajón es inferior a 120 mm.",
        "interior.drawersCount"
      );
    }
  }

  if (state.interior.shelvesCount > 0) {
    const needed = state.interior.shelvesCount * (primaryThickness + 40);
    if (bounds.availableHeightMm < needed) {
      add(
        "SHELVES_TOO_TIGHT",
        "Las repisas quedan demasiado juntas bajo la cubierta.",
        "interior.shelvesCount",
        "warning"
      );
    }
  }

  const slopeGap = Math.abs(hL - hR);
  if (state.archetype === "under_stairs_cabinet" && slopeGap > 0 && secondaryThickness > 0 && hR > hL + 0) {
    // La cubierta sigue la pendiente; solo avisamos si el lado derecho queda por debajo del mínimo útil.
    if (Math.min(hL, hR) - primaryThickness < 100) {
      add("LOW_SIDE_TOO_LOW", "El lado más bajo queda demasiado próximo a la base.", "dimensions.heightRightCm");
    }
  }

  return finalize(issues);
}

function finalize(issues: ValidationIssue[]): ValidationResult {
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  return { valid: errors.length === 0, issues, errors, warnings };
}
