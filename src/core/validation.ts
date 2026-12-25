import { findArchetype, findHardware, findMaterial } from "./catalog";
import { computeInteriorBounds, drawerMinWidthMm, drawerMinimumStackMm } from "./geometry";
import type {
  ArchetypeLimits,
  Catalog,
  ConfiguratorState,
  MaterialSpec,
  ValidationIssue,
} from "./schema";

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

const FALLBACK_LIMITS: ArchetypeLimits = {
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
};

const HUMAN_HEIGHT_RANGE = [100, 230] as const;

export function validateConfig(state: ConfiguratorState, catalog: Catalog): ValidationResult {
  const issues: ValidationIssue[] = [];
  const add = (
    code: string,
    message: string,
    field?: string,
    severity: "error" | "warning" = "error"
  ) => {
    issues.push({ code, message, field, severity });
  };

  const archetype = findArchetype(catalog, state.archetype);
  if (!archetype) {
    add("UNKNOWN_ARCHETYPE", `Arquetipo desconocido: ${state.archetype}`, "archetype");
  }
  const limits = archetype?.limits ?? FALLBACK_LIMITS;

  const inRange = (
    value: number,
    min: number,
    max: number,
    field: string,
    label: string,
    suffix = ""
  ) => {
    if (!Number.isFinite(value) || value < min || value > max) {
      add("OUT_OF_RANGE", `${label} debe estar entre ${min} y ${max}${suffix}.`, field);
    }
  };

  const { widthCm, depthCm, heightLeftCm, heightRightCm } = state.dimensions;
  inRange(widthCm, limits.minWidthCm, limits.maxWidthCm, "dimensions.widthCm", "El ancho");
  inRange(depthCm, limits.minDepthCm, limits.maxDepthCm, "dimensions.depthCm", "El fondo");
  inRange(
    heightLeftCm,
    limits.minHeightCm,
    limits.maxHeightCm,
    "dimensions.heightLeftCm",
    "La altura izquierda"
  );
  inRange(
    heightRightCm,
    limits.minHeightCm,
    limits.maxHeightCm,
    "dimensions.heightRightCm",
    "La altura derecha"
  );

  if (archetype?.geometry === "flat_bench" && Math.abs(heightLeftCm - heightRightCm) > 0.01) {
    add(
      "BENCH_MUST_BE_FLAT",
      "El banco debe tener la misma altura a izquierda y derecha.",
      "dimensions.heightRightCm"
    );
  }

  const primary = findMaterial(catalog, state.materials.primaryId);
  const secondary = findMaterial(catalog, state.materials.secondaryId);
  const hardware = findHardware(catalog, state.materials.hardwareId);
  if (!primary) {
    add(
      "UNKNOWN_MATERIAL",
      `Material principal desconocido: ${state.materials.primaryId}`,
      "materials.primaryId"
    );
  }
  if (!secondary) {
    add(
      "UNKNOWN_MATERIAL",
      `Material secundario desconocido: ${state.materials.secondaryId}`,
      "materials.secondaryId"
    );
  }
  if (!hardware) {
    add(
      "UNKNOWN_HARDWARE",
      `Herraje desconocido: ${state.materials.hardwareId}`,
      "materials.hardwareId"
    );
  }

  const checkMaterialAllowed = (material: MaterialSpec, field: string, roleLabel: string) => {
    if (!archetype) return;
    if (
      archetype.allowedMaterialTypeIds.length > 0 &&
      !archetype.allowedMaterialTypeIds.includes(material.type)
    ) {
      add(
        "MATERIAL_TYPE_NOT_ALLOWED",
        `${roleLabel} (${material.label}) no usa un tipo de material permitido por el arquetipo.`,
        field
      );
    }
    if (
      archetype.allowedColorIds.length > 0 &&
      (!material.colorId || !archetype.allowedColorIds.includes(material.colorId))
    ) {
      add(
        "MATERIAL_COLOR_NOT_ALLOWED",
        `${roleLabel} (${material.label}) no usa un color permitido por el arquetipo.`,
        field
      );
    }
  };
  if (primary) checkMaterialAllowed(primary, "materials.primaryId", "El material principal");
  if (secondary) {
    checkMaterialAllowed(secondary, "materials.secondaryId", "El material secundario");
  }

  const backPanel = state.backPanel;
  if (archetype?.backPanelRequired && !backPanel.enabled) {
    add(
      "BACK_PANEL_REQUIRED",
      "Este arquetipo requiere respaldo trasero; actívalo en el paso Materiales.",
      "backPanel.enabled"
    );
  }
  if (backPanel.enabled) {
    const backMaterial = findMaterial(catalog, backPanel.materialId);
    if (!backMaterial) {
      add(
        "UNKNOWN_MATERIAL",
        `Material de respaldo desconocido: ${backPanel.materialId}`,
        "backPanel.materialId"
      );
    } else {
      checkMaterialAllowed(backMaterial, "backPanel.materialId", "El material del respaldo");
    }
    if (backPanel.thicknessMode === "custom") {
      inRange(
        backPanel.thicknessMm,
        0.5,
        50,
        "backPanel.thicknessMm",
        "El espesor del respaldo",
        " mm"
      );
    }
  }

  inRange(
    state.interior.drawerGapMm,
    limits.minDrawerGapMm,
    limits.maxDrawerGapMm,
    "interior.drawerGapMm",
    "La holgura entre frentes",
    " mm"
  );
  inRange(
    state.interior.shelvesCount,
    limits.minShelves,
    limits.maxShelves,
    "interior.shelvesCount",
    "El número de repisas"
  );
  inRange(
    state.interior.verticalDivisionsPerShelf,
    limits.minVerticalDivisionsPerShelf,
    limits.maxVerticalDivisionsPerShelf,
    "interior.verticalDivisionsPerShelf",
    "El número de divisiones verticales por división horizontal"
  );
  inRange(
    state.interior.drawersCount,
    limits.minDrawers,
    limits.maxDrawers,
    "interior.drawersCount",
    "El número de cajones"
  );
  inRange(
    state.viewport.humanHeightCm,
    HUMAN_HEIGHT_RANGE[0],
    HUMAN_HEIGHT_RANGE[1],
    "viewport.humanHeightCm",
    "La altura humana de referencia"
  );

  if (state.topCompartment.enabled) {
    inRange(
      state.topCompartment.heightCm,
      limits.minTopCompartmentHeightCm,
      limits.maxTopCompartmentHeightCm,
      "topCompartment.heightCm",
      "El maletero superior"
    );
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
    add(
      "WIDTH_TOO_SMALL",
      "El ancho interior es demasiado pequeño para el espesor del material.",
      "dimensions.widthCm"
    );
  }
  if (archetype?.geometry === "sloped_cabinet" && hL === hR) {
    add(
      "SLOPE_NOT_SET",
      "El armario bajo escalera aún no tiene inclinación; se mostrará como mueble recto.",
      undefined,
      "warning"
    );
  }
  if (hL < 30 * 10 || hR < 30 * 10) {
    return finalize(issues);
  }

  const bounds = computeInteriorBounds(state, catalog);
  if (bounds.availableHeightMm < 100) {
    add(
      "NO_INTERIOR_SPACE",
      "No hay altura interior suficiente con estas medidas.",
      "dimensions.heightLeftCm"
    );
  }

  if (state.topCompartment.enabled) {
    const compBottom =
      bounds.topCompartmentBaseTopYmm !== null
        ? bounds.topCompartmentBaseTopYmm - primaryThickness
        : 0;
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
        `Los ${drawer.count} cajones no caben bajo la inclinación disponible (${Math.round(
          drawer.availableHeightMm
        )} mm disponibles, ${minStack} mm mínimos).`,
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
    const divisions = state.interior.verticalDivisionsPerShelf;
    if (divisions > 0) {
      const compartmentWidth = (bounds.innerWidthMm - divisions * primaryThickness) / (divisions + 1);
      if (compartmentWidth < 80) {
        add(
          "VERTICAL_DIVISIONS_TOO_TIGHT",
          "Las divisiones verticales dejan compartimentos demasiado estrechos.",
          "interior.verticalDivisionsPerShelf",
          "warning"
        );
      }
    }
  }

  const slopeGap = Math.abs(hL - hR);
  if (
    archetype?.geometry === "sloped_cabinet" &&
    slopeGap > 0 &&
    secondaryThickness > 0 &&
    hR > hL + 0
  ) {
    // La cubierta sigue la pendiente; solo avisamos si el lado derecho queda por debajo del mínimo útil.
    if (Math.min(hL, hR) - primaryThickness < 100) {
      add(
        "LOW_SIDE_TOO_LOW",
        "El lado más bajo queda demasiado próximo a la base.",
        "dimensions.heightRightCm"
      );
    }
  }

  return finalize(issues);
}

function finalize(issues: ValidationIssue[]): ValidationResult {
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  return { valid: errors.length === 0, issues, errors, warnings };
}
