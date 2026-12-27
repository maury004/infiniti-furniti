import { getValueAtPath } from "./paths";

export type ConditionOperator =
  | "eq"
  | "neq"
  | "in"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "truthy";

export type FieldCondition = {
  field: string;
  op: ConditionOperator;
  value?: unknown;
};

export type Condition =
  | FieldCondition
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition };

const CONDITION_OPERATORS: readonly ConditionOperator[] = [
  "eq",
  "neq",
  "in",
  "gt",
  "gte",
  "lt",
  "lte",
  "truthy",
];

function isFieldCondition(condition: Condition): condition is FieldCondition {
  return "field" in condition && typeof condition.field === "string" && "op" in condition;
}

/**
 * Evalúa una condición declarativa sobre el estado. `undefined` equivale a
 * verdadero. Las condiciones mal formadas se consideran falsas.
 */
export function evaluateCondition(
  condition: Condition | undefined,
  state: unknown
): boolean {
  if (condition === undefined) return true;
  if (typeof condition !== "object" || condition === null) return false;

  if ("all" in condition) {
    return (
      Array.isArray(condition.all) &&
      condition.all.every((item) => evaluateCondition(item, state))
    );
  }
  if ("any" in condition) {
    return (
      Array.isArray(condition.any) &&
      condition.any.some((item) => evaluateCondition(item, state))
    );
  }
  if ("not" in condition) {
    return !evaluateCondition(condition.not, state);
  }
  if (!isFieldCondition(condition)) return false;

  const actual = getValueAtPath(state, condition.field);
  const expected = condition.value;

  switch (condition.op) {
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "in":
      return Array.isArray(expected) && expected.includes(actual);
    case "gt":
      return typeof actual === "number" && typeof expected === "number" && actual > expected;
    case "gte":
      return typeof actual === "number" && typeof expected === "number" && actual >= expected;
    case "lt":
      return typeof actual === "number" && typeof expected === "number" && actual < expected;
    case "lte":
      return typeof actual === "number" && typeof expected === "number" && actual <= expected;
    case "truthy":
      return Boolean(actual);
    default:
      return false;
  }
}

/** Valida estructuralmente una condición antes de guardarla (p. ej. desde Odoo/BFF). */
export function isValidCondition(input: unknown): input is Condition {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const candidate = input as Record<string, unknown>;

  if ("all" in candidate) {
    return (
      Array.isArray(candidate.all) &&
      candidate.all.every((item) => isValidCondition(item))
    );
  }
  if ("any" in candidate) {
    return (
      Array.isArray(candidate.any) &&
      candidate.any.every((item) => isValidCondition(item))
    );
  }
  if ("not" in candidate) {
    return isValidCondition(candidate.not);
  }
  if (typeof candidate.field !== "string" || candidate.field.trim() === "") return false;
  if (typeof candidate.op !== "string") return false;
  if (!CONDITION_OPERATORS.includes(candidate.op as ConditionOperator)) return false;
  if (candidate.op === "in" && !Array.isArray(candidate.value)) return false;
  if (candidate.op === "truthy" && candidate.value !== undefined) return false;
  return true;
}
