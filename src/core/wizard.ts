import {
  BUILT_IN_ARCHETYPES,
  clampNumber,
  createDefaultState,
  findArchetype,
  findHardware,
  findMaterial,
  isMaterialAllowedForArchetype,
  listArchetypes,
  listMaterialsForArchetype,
} from "./catalog";
import type {
  ArchetypeSpec,
  Catalog,
  ConfiguratorState,
  MaterialSpec,
  ValidationIssue,
} from "./schema";
import type { ValidationResult } from "./validation";

export const WIZARD_STEP_IDS = [
  "arquetipo",
  "dimensiones",
  "maletero",
  "interior",
  "materiales",
  "resumen",
] as const;
export type WizardStepId = (typeof WIZARD_STEP_IDS)[number];
export type WizardStepStatus = "ok" | "warning" | "error";

export interface WizardStepDefinition {
  id: WizardStepId;
  title: string;
  hint: string;
}

export const WIZARD_STEPS: readonly WizardStepDefinition[] = [
  { id: "arquetipo", title: "Arquetipo", hint: "Tipo de mueble a medida." },
  { id: "dimensiones", title: "Dimensiones", hint: "Ancho, fondo y alturas." },
  { id: "maletero", title: "Maletero", hint: "Compartimento superior." },
  { id: "interior", title: "Interior", hint: "Repisas, divisiones verticales, cajones y holguras." },
  { id: "materiales", title: "Materiales", hint: "Tableros y herrajes." },
  { id: "resumen", title: "Resumen", hint: "Vista y comprobaciones." },
];

export function activeArchetypes(catalog: Catalog): ArchetypeSpec[] {
  const active = listArchetypes(catalog);
  return active.length > 0 ? active : BUILT_IN_ARCHETYPES;
}

function pickAllowedMaterial(
  catalog: Catalog,
  archetype: ArchetypeSpec,
  currentId: string,
  preferredId: string | undefined,
  excludeId?: string
): string {
  const allowed = listMaterialsForArchetype(catalog, archetype);
  const current = findMaterial(catalog, currentId);
  if (
    current &&
    current.id !== excludeId &&
    isMaterialAllowedForArchetype(current, archetype)
  ) {
    return current.id;
  }
  const preferred = preferredId ? findMaterial(catalog, preferredId) : undefined;
  if (
    preferred &&
    preferred.id !== excludeId &&
    isMaterialAllowedForArchetype(preferred, archetype)
  ) {
    return preferred.id;
  }
  const candidate: MaterialSpec | undefined =
    allowed.find((material) => material.id !== excludeId) ??
    allowed[0] ??
    catalog.materials.find((material) => material.id !== excludeId) ??
    catalog.materials[0];
  if (!candidate) return currentId;
  return candidate.id;
}

/**
 * Ajusta dimensiones, maletero, interior y materiales a los límites y
 * restricciones del arquetipo sin cargar los valores recomendados.
 */
export function clampStateToArchetype(
  state: ConfiguratorState,
  catalog: Catalog,
  archetype: ArchetypeSpec
): ConfiguratorState {
  const { limits } = archetype;
  const widthCm = clampNumber(
    state.dimensions.widthCm,
    limits.minWidthCm,
    limits.maxWidthCm
  );
  const depthCm = clampNumber(
    state.dimensions.depthCm,
    limits.minDepthCm,
    limits.maxDepthCm
  );
  const heightLeftCm = clampNumber(
    state.dimensions.heightLeftCm,
    limits.minHeightCm,
    limits.maxHeightCm
  );
  const heightRightCm =
    archetype.geometry === "flat_bench"
      ? heightLeftCm
      : clampNumber(
          state.dimensions.heightRightCm,
          limits.minHeightCm,
          limits.maxHeightCm
        );
  const topHeightCm = clampNumber(
    state.topCompartment.heightCm,
    limits.minTopCompartmentHeightCm,
    limits.maxTopCompartmentHeightCm
  );
  const shelvesCount = Math.round(
    clampNumber(state.interior.shelvesCount, limits.minShelves, limits.maxShelves)
  );
  const verticalDivisionsPerShelf = Math.round(
    clampNumber(
      state.interior.verticalDivisionsPerShelf,
      limits.minVerticalDivisionsPerShelf,
      limits.maxVerticalDivisionsPerShelf
    )
  );
  const drawersCount = Math.round(
    clampNumber(state.interior.drawersCount, limits.minDrawers, limits.maxDrawers)
  );
  const drawerGapMm = clampNumber(
    state.interior.drawerGapMm,
    limits.minDrawerGapMm,
    limits.maxDrawerGapMm
  );

  const primaryId = pickAllowedMaterial(
    catalog,
    archetype,
    state.materials.primaryId,
    archetype.defaultPrimaryMaterialId
  );
  const secondaryId = pickAllowedMaterial(
    catalog,
    archetype,
    state.materials.secondaryId,
    archetype.defaultSecondaryMaterialId,
    primaryId
  );
  const currentHardware = findHardware(catalog, state.materials.hardwareId);
  const preferredHardware = archetype.defaultHardwareId
    ? findHardware(catalog, archetype.defaultHardwareId)
    : undefined;
  const hardwareId =
    currentHardware?.id ?? preferredHardware?.id ?? catalog.hardware[0]?.id ?? state.materials.hardwareId;
  const backPanel = state.backPanel ?? {
    enabled: false,
    materialId: primaryId,
    thicknessMode: "custom" as const,
    thicknessMm: 3,
  };
  const backPanelMaterialId = pickAllowedMaterial(
    catalog,
    archetype,
    backPanel.materialId,
    archetype.defaultBackPanelMaterialId ?? primaryId
  );
  const backPanelEnabled = archetype.backPanelRequired ? true : Boolean(backPanel.enabled);
  const backPanelThicknessMm = clampNumber(backPanel.thicknessMm, 0.5, 50);
  const doorMode = state.doors?.mode ?? "none";
  const doorOpening = state.doors?.opening ?? "left";

  return {
    ...state,
    dimensions: { ...state.dimensions, widthCm, depthCm, heightLeftCm, heightRightCm },
    topCompartment: { ...state.topCompartment, heightCm: topHeightCm },
    interior: {
      ...state.interior,
      shelvesCount,
      verticalDivisionsPerShelf,
      drawersCount,
      drawerGapMm,
    },
    materials: { ...state.materials, primaryId, secondaryId, hardwareId },
    backPanel: {
      enabled: backPanelEnabled,
      materialId: backPanelMaterialId,
      thicknessMode: backPanel.thicknessMode,
      thicknessMm: backPanelThicknessMm,
    },
    doors: { mode: doorMode, opening: doorOpening },
  };
}

/**
 * Cambia de arquetipo conservando las medidas e interior actuales (ajustados a
 * los nuevos límites) y los materiales si siguen permitidos.
 */
export function switchArchetype(
  state: ConfiguratorState,
  catalog: Catalog,
  archetypeId: string
): ConfiguratorState {
  const archetype =
    findArchetype(catalog, archetypeId, { includeInactive: false }) ??
    findArchetype(catalog, archetypeId);
  if (!archetype) return state;
  return {
    ...clampStateToArchetype(state, catalog, archetype),
    archetype: archetype.id,
  };
}

/** Carga los valores recomendados del arquetipo conservando unidades y vista. */
export function applyArchetypeDefaults(
  state: ConfiguratorState,
  catalog: Catalog,
  archetypeId?: string
): ConfiguratorState {
  const recommended = createDefaultState(catalog, archetypeId ?? state.archetype);
  return {
    ...recommended,
    units: state.units,
    viewport: { ...state.viewport },
  };
}

/** Normaliza un estado persistido/importado frente al catálogo actual. */
export function normalizeStateForCatalog(
  state: ConfiguratorState,
  catalog: Catalog
): ConfiguratorState {
  const active = activeArchetypes(catalog);
  const archetype =
    findArchetype(catalog, state.archetype, { includeInactive: false }) ??
    active[0] ??
    BUILT_IN_ARCHETYPES[0]!;
  return {
    ...clampStateToArchetype(state, catalog, archetype),
    archetype: archetype.id,
    viewport: {
      ...state.viewport,
      humanHeightCm: clampNumber(state.viewport.humanHeightCm, 100, 230),
      openFactor: clampNumber(state.viewport.openFactor, 0, 1),
      openDoorsFactor: clampNumber(state.viewport.openDoorsFactor ?? 0, 0, 1),
      stepIndex: Math.round(clampNumber(state.viewport.stepIndex, 0, WIZARD_STEPS.length - 1)),
    },
  };
}

export function issueStep(issue: ValidationIssue): WizardStepId {
  const field = issue.field ?? "";
  if (field.startsWith("archetype") || issue.code === "UNKNOWN_ARCHETYPE") return "arquetipo";
  if (field.startsWith("topCompartment")) return "maletero";
  if (field.startsWith("dimensions")) return "dimensiones";
  if (field.startsWith("interior")) return "interior";
  if (field.startsWith("materials") || field.startsWith("backPanel")) return "materiales";
  if (field.startsWith("viewport")) return "resumen";
  switch (issue.code) {
    case "TOP_COMPARTMENT_TOO_TALL":
      return "maletero";
    case "WIDTH_TOO_SMALL":
    case "SLOPE_NOT_SET":
    case "NO_INTERIOR_SPACE":
    case "LOW_SIDE_TOO_LOW":
    case "BENCH_MUST_BE_FLAT":
      return "dimensiones";
    case "DRAWER_TOO_NARROW":
    case "DRAWER_EXCEEDS_SLOPE":
    case "DRAWER_TOO_SHORT":
    case "SHELVES_TOO_TIGHT":
      return "interior";
    case "UNKNOWN_MATERIAL":
    case "UNKNOWN_HARDWARE":
    case "MATERIAL_TYPE_NOT_ALLOWED":
    case "MATERIAL_COLOR_NOT_ALLOWED":
    case "BACK_PANEL_REQUIRED":
      return "materiales";
    default:
      return "resumen";
  }
}

export function getStepIssues(
  validation: ValidationResult,
  stepId: WizardStepId
): ValidationIssue[] {
  return validation.issues.filter((issue) => issueStep(issue) === stepId);
}

export function getStepStatuses(
  validation: ValidationResult
): Record<WizardStepId, WizardStepStatus> {
  const statuses = {} as Record<WizardStepId, WizardStepStatus>;
  for (const step of WIZARD_STEPS) {
    const issues = getStepIssues(validation, step.id);
    statuses[step.id] = issues.some((issue) => issue.severity === "error")
      ? "error"
      : issues.some((issue) => issue.severity === "warning")
        ? "warning"
        : "ok";
  }
  return statuses;
}

export function stepHasBlockingErrors(
  validation: ValidationResult,
  stepId: WizardStepId
): boolean {
  return getStepIssues(validation, stepId).some((issue) => issue.severity === "error");
}
