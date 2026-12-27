import type { Catalog, ConfiguratorState } from "../schema";
import { evaluateCondition, isValidCondition } from "./conditions";
import {
  FIELD_KINDS,
  type FieldKind,
  type FieldSpec,
  type MenuStepSpec,
  type ResolvedFieldSpec,
  type ResolvedMenuStep,
} from "./menuTypes";
import { getValueAtPath, setValuesAtPaths } from "./paths";
import { getFurnitureTypeDefinition } from "./registry";

function resolveField(field: FieldSpec, state: ConfiguratorState): ResolvedFieldSpec | null {
  if (
    field.visibleWhen !== undefined &&
    !evaluateCondition(field.visibleWhen, state)
  ) {
    return null;
  }
  return {
    ...field,
    enabled:
      field.enabledWhen === undefined
        ? true
        : evaluateCondition(field.enabledWhen, state),
    required:
      Boolean(field.required) ||
      (field.requiredWhen !== undefined &&
        evaluateCondition(field.requiredWhen, state)),
  };
}

function sortSteps(steps: readonly MenuStepSpec[]): MenuStepSpec[] {
  return steps
    .map((step, index) => ({ step, index }))
    .sort((a, b) => {
      const sa = a.step.sequence;
      const sb = b.step.sequence;
      if (sa === undefined || sb === undefined) return a.index - b.index;
      if (sa !== sb) return sa - sb;
      return a.index - b.index;
    })
    .map(({ step }) => step);
}

/**
 * Evalúa pasos, condiciones y campos visibles de un menú declarativo. Los
 * pasos fijos (`start`/`end`) nunca se ocultan y los pasos sin campos visibles
 * se omiten automáticamente.
 */
export function resolveMenuSteps(
  declaredSteps: readonly MenuStepSpec[],
  state: ConfiguratorState
): ResolvedMenuStep[] {
  const resolved: ResolvedMenuStep[] = [];
  for (const step of sortSteps(declaredSteps)) {
    const presentation = step.presentation ?? "fields";
    const fixed = step.fixedMode === "start" || step.fixedMode === "end";
    const conditionsOk =
      step.visibleWhen === undefined || evaluateCondition(step.visibleWhen, state);
    const stepVisible = fixed || (step.visible !== false && conditionsOk);
    if (!stepVisible) continue;

    const fields: ResolvedFieldSpec[] = [];
    for (const field of step.fields) {
      const resolvedField = resolveField(field, state);
      if (resolvedField) fields.push(resolvedField);
    }
    if (!fixed && presentation === "fields" && fields.length === 0) continue;

    resolved.push({
      ...step,
      presentation,
      visible: true,
      fields,
      declaredFieldKeys: step.fields.map((field) => field.key),
    });
  }
  return resolved;
}

/**
 * Pasos declarados del tipo: prioriza el menú administrado en Odoo (catálogo
 * `furnitureTypes[]`) y usa la semilla del contrato core como respaldo.
 */
export function getDeclaredMenuSteps(
  typeCode: string,
  catalog?: Pick<Catalog, "furnitureTypes">
): readonly MenuStepSpec[] {
  const override = catalog?.furnitureTypes?.find(
    (type) => type.code === typeCode && type.active !== false && type.steps.length > 0
  );
  if (override) return override.steps;
  return getFurnitureTypeDefinition(typeCode)?.defaultSteps ?? [];
}

export function getWizardStepId(steps: readonly ResolvedMenuStep[], requestedId: string): string {
  if (steps.some((step) => step.id === requestedId)) return requestedId;
  return (
    steps.find((step) => step.presentation === "fields" && !step.fixedMode)?.id ??
    steps[0]?.id ??
    requestedId
  );
}

/** Lee el valor actual de un campo del menú desde el estado. */
export function getMenuValue(state: unknown, key: string): unknown {
  return getValueAtPath(state, key);
}

/** Cambia un campo del menú respetando sus rutas espejo (p. ej. altura de banco). */
export function applyMenuFieldChange(
  state: ConfiguratorState,
  field: Pick<FieldSpec, "key" | "mirrorTo">,
  value: unknown
): ConfiguratorState {
  const entries: Array<readonly [string, unknown]> = [[field.key, value]];
  for (const mirror of field.mirrorTo ?? []) {
    entries.push([mirror, value]);
  }
  return setValuesAtPaths(state, entries);
}

export interface MenuValidationIssue {
  code: string;
  message: string;
  stepId?: string;
  fieldKey?: string;
}

function validateFieldSpec(
  field: FieldSpec,
  options: { allowedKeys: readonly string[]; relative: boolean },
  context: { stepId: string; fieldKey?: string },
  issues: MenuValidationIssue[]
): void {
  const fieldKey = options.relative ? context.fieldKey ?? field.key : field.key;
  if (!options.relative && !options.allowedKeys.includes(field.key)) {
    issues.push({
      code: "UNKNOWN_FIELD_KEY",
      message: `El campo ${field.key} no pertenece al contrato del tipo.`,
      stepId: context.stepId,
      fieldKey: field.key,
    });
  }
  if (!FIELD_KINDS.includes(field.kind as FieldKind)) {
    issues.push({
      code: "UNKNOWN_FIELD_KIND",
      message: `Tipo de campo no soportado: ${String(field.kind)}.`,
      stepId: context.stepId,
      fieldKey,
    });
  }
  if (field.visibleWhen !== undefined && !isValidCondition(field.visibleWhen)) {
    issues.push({
      code: "INVALID_CONDITION",
      message: `Condición de visibilidad inválida en ${fieldKey}.`,
      stepId: context.stepId,
      fieldKey,
    });
  }
  if (field.enabledWhen !== undefined && !isValidCondition(field.enabledWhen)) {
    issues.push({
      code: "INVALID_CONDITION",
      message: `Condición de habilitación inválida en ${fieldKey}.`,
      stepId: context.stepId,
      fieldKey,
    });
  }
  if (field.requiredWhen !== undefined && !isValidCondition(field.requiredWhen)) {
    issues.push({
      code: "INVALID_CONDITION",
      message: `Condición de obligatoriedad inválida en ${fieldKey}.`,
      stepId: context.stepId,
      fieldKey,
    });
  }
  for (const subField of field.itemFields ?? []) {
    validateFieldSpec(
      subField,
      { allowedKeys: options.allowedKeys, relative: true },
      { stepId: context.stepId, fieldKey: `${fieldKey}[].${subField.key}` },
      issues
    );
  }
}

/**
 * Segunda barrera de validación para menús administrados desde Odoo/BFF:
 * claves permitidas, duplicados, condiciones y pasos fijos.
 */
export function validateMenuSteps(
  typeCode: string,
  steps: readonly MenuStepSpec[]
): MenuValidationIssue[] {
  const definition = getFurnitureTypeDefinition(typeCode);
  if (!definition) {
    return [
      {
        code: "UNKNOWN_FURNITURE_TYPE",
        message: `Tipo de mueble no implementado en el core: ${typeCode}.`,
      },
    ];
  }

  const issues: MenuValidationIssue[] = [];
  const stepIds = new Set<string>();
  for (const step of steps) {
    if (!step.id || !step.title) {
      issues.push({
        code: "INVALID_STEP",
        message: "Cada paso requiere id y título.",
        stepId: step.id,
      });
    }
    if (stepIds.has(step.id)) {
      issues.push({
        code: "DUPLICATE_STEP_ID",
        message: `Paso duplicado: ${step.id}.`,
        stepId: step.id,
      });
    }
    stepIds.add(step.id);

    if (
      step.visibleWhen !== undefined &&
      !isValidCondition(step.visibleWhen)
    ) {
      issues.push({
        code: "INVALID_CONDITION",
        message: `Condición de visibilidad inválida en el paso ${step.id}.`,
        stepId: step.id,
      });
    }
    const fixed = step.fixedMode === "start" || step.fixedMode === "end";
    if (fixed && (step.visible === false || step.visibleWhen !== undefined)) {
      issues.push({
        code: "FIXED_STEP_CANNOT_BE_HIDDEN",
        message: `El paso fijo ${step.id} no puede ocultarse ni condicionarse.`,
        stepId: step.id,
      });
    }

    const fieldKeys = new Set<string>();
    for (const field of step.fields) {
      if (fieldKeys.has(field.key)) {
        issues.push({
          code: "DUPLICATE_FIELD_KEY",
          message: `Campo duplicado ${field.key} en el paso ${step.id}.`,
          stepId: step.id,
          fieldKey: field.key,
        });
      }
      fieldKeys.add(field.key);
      validateFieldSpec(
        field,
        { allowedKeys: definition.allowedFieldKeys, relative: false },
        { stepId: step.id, fieldKey: field.key },
        issues
      );
    }
  }
  return issues;
}
