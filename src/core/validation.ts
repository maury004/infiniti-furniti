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
  } else if (state.type !== archetype.typeCode) {
    add(
      "ARCHETYPE_TYPE_MISMATCH",
      `El arquetipo ${archetype.code} pertenece al tipo ${archetype.typeCode}, pero el estado es ${state.type}.`,
      "archetype"
    );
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

  const backPanel = state.params.backPanel;
  if (archetype?.backPanelRequired && !backPanel.enabled) {
    add(
      "BACK_PANEL_REQUIRED",
      "Este arquetipo requiere respaldo trasero; actívalo en el paso Materiales.",
      "params.backPanel.enabled"
    );
  }
  if (backPanel.enabled) {
    const backMaterial = findMaterial(catalog, backPanel.materialId);
    if (!backMaterial) {
      add(
        "UNKNOWN_MATERIAL",
        `Material de respaldo desconocido: ${backPanel.materialId}`,
        "params.backPanel.materialId"
      );
    } else {
      checkMaterialAllowed(backMaterial, "params.backPanel.materialId", "El material del respaldo");
    }
    if (backPanel.thicknessMode === "custom") {
      inRange(
        backPanel.thicknessMm,
        0.5,
        50,
        "params.backPanel.thicknessMm",
        "El espesor del respaldo",
        " mm"
      );
    }
  }

  inRange(
    state.params.interior.drawerGapMm,
    limits.minDrawerGapMm,
    limits.maxDrawerGapMm,
    "params.interior.drawerGapMm",
    "La holgura entre frentes",
    " mm"
  );
  inRange(
    state.params.interior.shelvesCount,
    limits.minShelves,
    limits.maxShelves,
    "params.interior.shelvesCount",
    "El número de repisas"
  );
  inRange(
    state.params.interior.verticalDivisionsPerShelf,
    limits.minVerticalDivisionsPerShelf,
    limits.maxVerticalDivisionsPerShelf,
    "params.interior.verticalDivisionsPerShelf",
    "El número de divisiones verticales por división horizontal"
  );
  inRange(
    state.params.interior.drawersCount,
    limits.minDrawers,
    limits.maxDrawers,
    "params.interior.drawersCount",
    "El número de cajones"
  );
  inRange(
    state.viewport.humanHeightCm,
    HUMAN_HEIGHT_RANGE[0],
    HUMAN_HEIGHT_RANGE[1],
    "viewport.humanHeightCm",
    "La altura humana de referencia"
  );

  if (state.params.topCompartment.enabled) {
    inRange(
      state.params.topCompartment.heightCm,
      limits.minTopCompartmentHeightCm,
      limits.maxTopCompartmentHeightCm,
      "params.topCompartment.heightCm",
      "El maletero superior"
    );
  }

  const layoutParams = "bays" in state.params ? state.params : null;
  if (layoutParams) {
    const layoutDimensions = state.dimensions as typeof state.dimensions & {
      heightCm?: number;
      runACm?: number;
      runBCm?: number;
      depthACm?: number;
      depthBCm?: number;
      angleDeg?: number;
    };
    const heightCmValue = layoutDimensions.heightCm ?? heightLeftCm;
    if (layoutDimensions.heightCm !== undefined) {
      inRange(
        layoutDimensions.heightCm,
        limits.minHeightCm,
        limits.maxHeightCm,
        "dimensions.heightCm",
        "La altura"
      );
    }
    const interior = layoutParams.interior;
    if (state.type === "organizer") {
      if (interior.columnsCount < 1 || interior.columnsCount > 8) {
        add("OUT_OF_RANGE", "Las columnas deben estar entre 1 y 8.", "params.interior.columnsCount");
      }
      if (interior.rowsCount < 1 || interior.rowsCount > 8) {
        add("OUT_OF_RANGE", "Las filas deben estar entre 1 y 8.", "params.interior.rowsCount");
      }
      if (widthCm / interior.columnsCount < 15) {
        add("CUBBY_TOO_NARROW", "Cada columna necesita al menos 15 cm de ancho.", "params.interior.columnsCount");
      }
      if (heightCmValue / interior.rowsCount < 15) {
        add("CUBBY_TOO_LOW", "Cada fila necesita al menos 15 cm de alto.", "params.interior.rowsCount");
      }
    }
    if (state.type === "closet") {
      const bays = layoutParams.bays ?? [];
      if (bays.length === 0) {
        add("CLOSET_BAYS_REQUIRED", "El closet necesita al menos una bahía.", "params.bays");
      } else {
        let total = 0;
        for (const bay of bays) {
          total += bay.widthCm;
          if (bay.widthCm < 30) {
            add("BAY_TOO_NARROW", "Cada bahía debe medir al menos 30 cm de ancho.", "params.bays");
            break;
          }
          if (bay.widthCm > 200) {
            add("BAY_TOO_WIDE", "Cada bahía puede medir como máximo 200 cm de ancho.", "params.bays");
            break;
          }
        }
        if (total > widthCm + 0.01) {
          add(
            "CLOSET_BAYS_SUM_EXCEEDS_WIDTH",
            `La suma de bahías (${Math.round(total * 10) / 10} cm) supera el ancho total (${widthCm} cm).`,
            "params.bays"
          );
        }
      }
    }
    if (state.type === "desk" || state.type === "vanity") {
      if (heightCmValue < 60) {
        add("DESK_TOO_LOW", "La superficie de trabajo debe quedar a al menos 60 cm de alto.", "dimensions.heightCm");
      }
      if (interior.kneeSpaceHeightCm < 55) {
        add(
          "KNEE_SPACE_TOO_LOW",
          "El hueco de piernas debe tener al menos 55 cm de alto.",
          "params.interior.kneeSpaceHeightCm"
        );
      }
      if (interior.kneeSpaceHeightCm > heightCmValue - (secondary?.thicknessMm ?? 18) / 10) {
        add(
          "KNEE_SPACE_EXCEEDS_HEIGHT",
          "El hueco de piernas no puede superar la altura bajo el tablero.",
          "params.interior.kneeSpaceHeightCm"
        );
      }
      if (interior.kneeSpaceWidthCm < 35) {
        add(
          "KNEE_SPACE_TOO_NARROW",
          "El hueco de piernas debe tener al menos 35 cm de ancho.",
          "params.interior.kneeSpaceWidthCm"
        );
      }
      if (interior.kneeSpaceWidthCm > widthCm) {
        add(
          "KNEE_SPACE_TOO_WIDE",
          "El hueco de piernas no puede superar el ancho total.",
          "params.interior.kneeSpaceWidthCm"
        );
      }
      if (interior.supportType === "pedestal") {
        if (widthCm < 90) {
          add(
            "DESK_TOO_NARROW_FOR_PEDESTAL",
            "La cajonera integrada requiere al menos 90 cm de ancho total.",
            "dimensions.widthCm"
          );
        }
        const pedestalWidth = Math.min(45, Math.max(35, widthCm * 0.35));
        if (interior.kneeSpaceWidthCm > widthCm - pedestalWidth) {
          add(
            "KNEE_SPACE_TOO_WIDE_FOR_PEDESTAL",
            "El hueco de piernas deja sin espacio a la cajonera.",
            "params.interior.kneeSpaceWidthCm"
          );
        }
      }
      if (interior.supportType === "legs") {
        if (interior.legHeightCm <= 0 || interior.legHeightCm >= heightCmValue) {
          add(
            "LEG_HEIGHT_INVALID",
            "El alto de patas debe ser positivo y menor que la altura total.",
            "params.interior.legHeightCm"
          );
        }
      }
    }
    if (state.type === "dresser") {
      if (interior.columnsCount > 0 && widthCm / interior.columnsCount < 30) {
        add("DRAWER_TOO_NARROW", "Cada columna de cajones necesita al menos 30 cm de ancho.", "params.interior.columnsCount");
      }
      if (interior.drawersPerColumn > 0 && heightCmValue / interior.drawersPerColumn < 12) {
        add("DRAWER_TOO_SHORT", "Cada cajón necesita al menos 12 cm de alto.", "params.interior.drawersPerColumn");
      }
    }
    if (state.type === "shoe_rack") {
      if (interior.shoeLevels > 0 && heightCmValue / interior.shoeLevels < 12) {
        add(
          "SHOE_LEVEL_TOO_TIGHT",
          "Los niveles de calzado necesitan al menos 12 cm de alto cada uno.",
          "params.interior.shoeLevels"
        );
      }
      if (interior.benchEnabled && interior.benchHeightCm > heightCmValue) {
        add(
          "BENCH_TOO_TALL",
          "El banco superior no puede superar la altura total del mueble.",
          "params.interior.benchHeightCm"
        );
      }
    }
    if (state.type === "corner_cabinet") {
      const runA = layoutDimensions.runACm ?? widthCm;
      const runB = layoutDimensions.runBCm ?? widthCm;
      const depthA = layoutDimensions.depthACm ?? depthCm;
      const depthB = layoutDimensions.depthBCm ?? depthCm;
      const angle = layoutDimensions.angleDeg ?? 90;
      inRange(runA, limits.minWidthCm, limits.maxWidthCm, "dimensions.runACm", "El tramo A");
      inRange(runB, limits.minWidthCm, limits.maxWidthCm, "dimensions.runBCm", "El tramo B");
      inRange(depthA, limits.minDepthCm, limits.maxDepthCm, "dimensions.depthACm", "El fondo A");
      inRange(depthB, limits.minDepthCm, limits.maxDepthCm, "dimensions.depthBCm", "El fondo B");
      if (angle < 45 || angle > 135) {
        add("CORNER_ANGLE_INVALID", "El ángulo del esquinero debe estar entre 45° y 135°.", "dimensions.angleDeg");
      }
      if (depthA > runA || depthB > runB) {
        add(
          "CORNER_DEPTH_EXCEEDS_RUN",
          "El fondo de un tramo no puede superar su longitud.",
          "dimensions.depthACm"
        );
      }
    }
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
      "dimensions.heightLeftCm",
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

  if (state.params.topCompartment.enabled) {
    const compBottom =
      bounds.topCompartmentBaseTopYmm !== null
        ? bounds.topCompartmentBaseTopYmm - primaryThickness
        : 0;
    if (compBottom < bounds.bottomYmm + 80) {
      add(
        "TOP_COMPARTMENT_TOO_TALL",
        "El maletero superior deja demasiado poco espacio para el cuerpo inferior.",
        "params.topCompartment.heightCm"
      );
    }
  }

  const drawer = bounds.drawer;
  if (drawer.count > 0) {
    if (drawer.widthMm < drawerMinWidthMm()) {
      add(
        "DRAWER_TOO_NARROW",
        "El frente de cajón es demasiado estrecho para la holgura indicada.",
        "params.interior.drawerGapMm"
      );
    }
    const minStack = drawerMinimumStackMm(drawer.count, drawer.gapMm);
    if (drawer.availableHeightMm < minStack) {
      add(
        "DRAWER_EXCEEDS_SLOPE",
        `Los ${drawer.count} cajones no caben bajo la inclinación disponible (${Math.round(
          drawer.availableHeightMm
        )} mm disponibles, ${minStack} mm mínimos).`,
        "params.interior.drawersCount"
      );
    } else if (drawer.heightMm < 120) {
      add(
        "DRAWER_TOO_SHORT",
        "La altura de los frentes de cajón es inferior a 120 mm.",
        "params.interior.drawersCount"
      );
    }
  }

  if (state.params.interior.shelvesCount > 0) {
    const needed = state.params.interior.shelvesCount * (primaryThickness + 40);
    if (bounds.availableHeightMm < needed) {
      add(
        "SHELVES_TOO_TIGHT",
        "Las repisas quedan demasiado juntas bajo la cubierta.",
        "params.interior.shelvesCount",
        "warning"
      );
    }
    const divisions = state.params.interior.verticalDivisionsPerShelf;
    if (divisions > 0) {
      const compartmentWidth = (bounds.innerWidthMm - divisions * primaryThickness) / (divisions + 1);
      if (compartmentWidth < 80) {
        add(
          "VERTICAL_DIVISIONS_TOO_TIGHT",
          "Las divisiones verticales dejan compartimentos demasiado estrechos.",
          "params.interior.verticalDivisionsPerShelf",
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
