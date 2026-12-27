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
  LayoutDimensions,
  LayoutParams,
  MaterialSpec,
  ValidationIssue,
} from "./schema";
import {
  getDeclaredMenuSteps,
  getFurnitureTypeDefinition,
  getWizardStepId,
  resolveMenuSteps,
  type MenuStepSpec,
  type ResolvedMenuStep,
} from "./furnitureTypes";
import type { ValidationResult } from "./validation";

export type WizardStepStatus = "ok" | "warning" | "error";

export interface WizardStepsOptions {
  /** Menú declarativo alternativo (p. ej. pasos administrados en Odoo). */
  steps?: readonly MenuStepSpec[];
  /** Catálogo con `furnitureTypes[]` que puede sobrescribir pasos/campos del tipo. */
  catalog?: Pick<Catalog, "furnitureTypes">;
}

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
  const typeDefinition = getFurnitureTypeDefinition(archetype.typeCode);
  if (!typeDefinition) return state;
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
    state.params.topCompartment.heightCm,
    limits.minTopCompartmentHeightCm,
    limits.maxTopCompartmentHeightCm
  );
  const shelvesCount = Math.round(
    clampNumber(state.params.interior.shelvesCount, limits.minShelves, limits.maxShelves)
  );
  const verticalDivisionsPerShelf = Math.round(
    clampNumber(
      state.params.interior.verticalDivisionsPerShelf,
      limits.minVerticalDivisionsPerShelf,
      limits.maxVerticalDivisionsPerShelf
    )
  );
  const drawersCount = Math.round(
    clampNumber(state.params.interior.drawersCount, limits.minDrawers, limits.maxDrawers)
  );
  const drawerGapMm = clampNumber(
    state.params.interior.drawerGapMm,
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
  const backPanel = state.params.backPanel ?? {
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
  const doorMode = state.params.doors?.mode ?? "none";
  const doorOpening = state.params.doors?.opening ?? "left";

  if (typeDefinition.code !== "under_stairs_cabinet" && typeDefinition.code !== "bench") {
    const layoutDimensions = state.dimensions as LayoutDimensions;
    const params = state.params as LayoutParams;
    const interior = params.interior;
    const layoutHeight = clampNumber(
      layoutDimensions.heightCm ?? heightLeftCm,
      limits.minHeightCm,
      limits.maxHeightCm
    );
    const doorStyle = params.doors?.style ?? "hinged";
    const isCorner = typeDefinition.code === "corner_cabinet";
    const dimensions: LayoutDimensions = {
      ...layoutDimensions,
      widthCm,
      depthCm,
      heightLeftCm: layoutHeight,
      heightRightCm: layoutHeight,
      heightCm: layoutHeight,
      ...(isCorner
        ? {
            runACm: clampNumber(
              layoutDimensions.runACm ?? widthCm,
              limits.minWidthCm,
              limits.maxWidthCm
            ),
            runBCm: clampNumber(
              layoutDimensions.runBCm ?? widthCm,
              limits.minWidthCm,
              limits.maxWidthCm
            ),
            depthACm: clampNumber(
              layoutDimensions.depthACm ?? depthCm,
              limits.minDepthCm,
              limits.maxDepthCm
            ),
            depthBCm: clampNumber(
              layoutDimensions.depthBCm ?? depthCm,
              limits.minDepthCm,
              limits.maxDepthCm
            ),
            angleDeg: clampNumber(layoutDimensions.angleDeg ?? 90, 45, 135),
          }
        : {}),
    };
    return {
      ...state,
      schemaVersion: "3.0.0",
      type: typeDefinition.code,
      dimensions,
      params: {
        topCompartment: { ...params.topCompartment, heightCm: topHeightCm },
        interior: {
          ...interior,
          shelvesCount,
          verticalDivisionsPerShelf,
          drawersCount,
          drawerGapMm,
          columnsCount: Math.round(clampNumber(interior.columnsCount, 1, 12)),
          rowsCount: Math.round(clampNumber(interior.rowsCount, 1, 12)),
          cubbiesCount: Math.round(clampNumber(interior.cubbiesCount, 0, 64)),
          drawersPerColumn: Math.round(clampNumber(interior.drawersPerColumn, 1, 8)),
          openShelvesCount: Math.round(clampNumber(interior.openShelvesCount, 0, 12)),
          nicheHeightCm: clampNumber(interior.nicheHeightCm, 5, 200),
          shoeLevels: Math.round(clampNumber(interior.shoeLevels, 1, 8)),
          benchHeightCm: clampNumber(interior.benchHeightCm, 20, 100),
          pedestalDrawers: Math.round(clampNumber(interior.pedestalDrawers, 1, 6)),
          kneeSpaceWidthCm: clampNumber(interior.kneeSpaceWidthCm, 30, 300),
          kneeSpaceHeightCm: clampNumber(interior.kneeSpaceHeightCm, 30, 150),
          legHeightCm: clampNumber(interior.legHeightCm, 0, 100),
          plinthHeightCm: clampNumber(interior.plinthHeightCm, 0, 50),
        },
        backPanel: {
          enabled: backPanelEnabled,
          materialId: backPanelMaterialId,
          thicknessMode: backPanel.thicknessMode,
          thicknessMm: backPanelThicknessMm,
        },
        doors: { mode: doorMode, opening: doorOpening, style: doorStyle },
        bays: (params.bays ?? []).map((bay) => ({
          ...bay,
          widthCm: clampNumber(bay.widthCm, 20, 300),
        })),
      },
      materials: { ...state.materials, primaryId, secondaryId, hardwareId },
    } as ConfiguratorState;
  }

  return {
    ...state,
    schemaVersion: "3.0.0",
    type: typeDefinition.code,
    dimensions: { ...state.dimensions, widthCm, depthCm, heightLeftCm, heightRightCm },
    params: {
      topCompartment: { ...state.params.topCompartment, heightCm: topHeightCm },
      interior: {
        ...state.params.interior,
        shelvesCount,
        verticalDivisionsPerShelf,
        drawersCount,
        drawerGapMm,
      },
      backPanel: {
        enabled: backPanelEnabled,
        materialId: backPanelMaterialId,
        thicknessMode: backPanel.thicknessMode,
        thicknessMm: backPanelThicknessMm,
      },
      doors: { mode: doorMode, opening: doorOpening },
    },
    materials: { ...state.materials, primaryId, secondaryId, hardwareId },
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

/**
 * Pasos visibles del asistente para el tipo del estado, ya ordenados y con las
 * condiciones evaluadas.
 */
export function getWizardSteps(
  state: ConfiguratorState,
  options: WizardStepsOptions = {}
): ResolvedMenuStep[] {
  const declared = options.steps ?? getDeclaredMenuSteps(state.type, options.catalog);
  return resolveMenuSteps(declared, state);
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
  const clamped = clampStateToArchetype(state, catalog, archetype);
  const withArchetype: ConfiguratorState = {
    ...clamped,
    archetype: archetype.id,
    viewport: {
      ...clamped.viewport,
      humanHeightCm: clampNumber(clamped.viewport.humanHeightCm, 100, 230),
      openFactor: clampNumber(clamped.viewport.openFactor, 0, 1),
      openDoorsFactor: clampNumber(clamped.viewport.openDoorsFactor ?? 0, 0, 1),
    },
  };
  const steps = getWizardSteps(withArchetype, { catalog });
  return {
    ...withArchetype,
    viewport: {
      ...withArchetype.viewport,
      stepId: getWizardStepId(steps, withArchetype.viewport.stepId),
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Mapeo dinámico de validación a pasos y campos del menú                    */
/* -------------------------------------------------------------------------- */

const ISSUE_CODE_STEP_HINTS: Record<string, string> = {
  TOP_COMPARTMENT_TOO_TALL: "maletero",
  WIDTH_TOO_SMALL: "dimensiones",
  SLOPE_NOT_SET: "dimensiones",
  NO_INTERIOR_SPACE: "dimensiones",
  LOW_SIDE_TOO_LOW: "dimensiones",
  BENCH_MUST_BE_FLAT: "dimensiones",
  DRAWER_TOO_NARROW: "interior",
  DRAWER_EXCEEDS_SLOPE: "interior",
  DRAWER_TOO_SHORT: "interior",
  SHELVES_TOO_TIGHT: "interior",
  VERTICAL_DIVISIONS_TOO_TIGHT: "interior",
  UNKNOWN_MATERIAL: "materiales",
  UNKNOWN_HARDWARE: "materiales",
  MATERIAL_TYPE_NOT_ALLOWED: "materiales",
  MATERIAL_COLOR_NOT_ALLOWED: "materiales",
  BACK_PANEL_REQUIRED: "materiales",
};

function normalizeFieldKey(field: string): string {
  return field.replace(/\[\d+\]/g, "[]");
}

/** Compara la clave de una incidencia con la clave declarada de un campo. */
export function fieldKeyMatches(issueField: string | undefined, fieldKey: string): boolean {
  if (!issueField) return false;
  return normalizeFieldKey(issueField) === normalizeFieldKey(fieldKey);
}

export function getFieldIssues(
  issues: readonly ValidationIssue[],
  fieldKey: string
): ValidationIssue[] {
  return issues.filter((issue) => fieldKeyMatches(issue.field, fieldKey));
}

function issueMatchesStepField(issue: ValidationIssue, step: ResolvedMenuStep): boolean {
  return Boolean(
    issue.field && step.fields.some((field) => fieldKeyMatches(issue.field, field.key))
  );
}

function issueMatchesDeclaredStepField(
  issue: ValidationIssue,
  step: ResolvedMenuStep
): boolean {
  return Boolean(
    issue.field &&
      step.declaredFieldKeys.some((fieldKey) => fieldKeyMatches(issue.field, fieldKey))
  );
}

/** Devuelve el paso del menú donde debe mostrarse una incidencia. */
export function issueStepId(
  issue: ValidationIssue,
  steps: readonly ResolvedMenuStep[]
): string {
  if (steps.length === 0) return "";
  const field = issue.field;
  if (field) {
    const byField = steps.find(
      (step) =>
        issueMatchesStepField(issue, step) || issueMatchesDeclaredStepField(issue, step)
    );
    if (byField) return byField.id;
  }
  if (
    field === "archetype" ||
    issue.code === "UNKNOWN_ARCHETYPE" ||
    issue.code === "ARCHETYPE_TYPE_MISMATCH"
  ) {
    const archetypeStep = steps.find((step) => step.presentation === "archetype");
    if (archetypeStep) return archetypeStep.id;
  }
  if (field?.startsWith("viewport.")) {
    const summaryStep = steps.find((step) => step.presentation === "summary");
    if (summaryStep) return summaryStep.id;
  }
  const hintedId = ISSUE_CODE_STEP_HINTS[issue.code];
  if (hintedId) {
    const hinted = steps.find((step) => step.id === hintedId);
    if (hinted) return hinted.id;
  }
  return (
    steps.find((step) => step.presentation === "summary")?.id ??
    steps[steps.length - 1]!.id
  );
}

/** Alias histórico del mapeo de incidencias a pasos. */
export function issueStep(
  issue: ValidationIssue,
  steps: readonly ResolvedMenuStep[]
): string {
  return issueStepId(issue, steps);
}

export function getStepIssues(
  validation: ValidationResult,
  stepId: string,
  steps: readonly ResolvedMenuStep[]
): ValidationIssue[] {
  return validation.issues.filter((issue) => issueStepId(issue, steps) === stepId);
}

/** Incidencias del paso que no pertenecen a un campo visible concreto. */
export function getUnassignedStepIssues(
  step: ResolvedMenuStep,
  stepIssues: readonly ValidationIssue[]
): ValidationIssue[] {
  return stepIssues.filter((issue) => !issueMatchesStepField(issue, step));
}

export function getStepStatuses(
  validation: ValidationResult,
  steps: readonly ResolvedMenuStep[]
): Record<string, WizardStepStatus> {
  const statuses: Record<string, WizardStepStatus> = {};
  for (const step of steps) {
    const issues = getStepIssues(validation, step.id, steps);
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
  stepId: string,
  steps: readonly ResolvedMenuStep[]
): boolean {
  return getStepIssues(validation, stepId, steps).some(
    (issue) => issue.severity === "error"
  );
}

export function getStepIndex(steps: readonly ResolvedMenuStep[], stepId: string): number {
  const index = steps.findIndex((step) => step.id === stepId);
  return index >= 0 ? index : 0;
}
