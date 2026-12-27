import type { ArchetypeLimits } from "../schema";
import type { Condition } from "./conditions";

export type FieldKind =
  | "number"
  | "integer"
  | "toggle"
  | "segmented"
  | "select"
  | "material"
  | "hardware"
  | "repeatable";

export type FieldOptionsSource =
  | "static"
  | "allowedMaterials"
  | "allMaterials"
  | "hardware"
  | "drawerTypes";

export interface FieldOption {
  value: string;
  label: string;
  ariaLabel?: string;
}

/**
 * Metadatos declarativos de un campo del menú de un tipo de mueble.
 * `key` debe pertenecer a `allowedFieldKeys` del contrato del tipo.
 */
export interface FieldSpec {
  key: string;
  label: string;
  hint?: string;
  kind: FieldKind;
  /** Unidad de presentación: longitud (`cm`/`mm`), porcentaje 0–1 o sin unidad. */
  unit?: string;
  required?: boolean;
  options?: readonly FieldOption[];
  optionsSource?: FieldOptionsSource;
  /** Para `segmented`: permite seleccionar varios valores (valor del estado: string[]). */
  multiple?: boolean;
  itemFields?: readonly FieldSpec[];
  itemLabel?: string;
  defaultItem?: Record<string, unknown>;
  min?: number;
  max?: number;
  step?: number;
  minLimit?: keyof ArchetypeLimits;
  maxLimit?: keyof ArchetypeLimits;
  visibleWhen?: Condition;
  enabledWhen?: Condition;
  requiredWhen?: Condition;
  /** Rutas que reciben el mismo valor al editar este campo (p. ej. altura de un banco). */
  mirrorTo?: readonly string[];
  /** Campos bloqueados por una bandera del arquetipo (p. ej. respaldo obligatorio). */
  lockedWhenArchetypeFlag?: "backPanelRequired";
  showFilterNote?: boolean;
}

export type MenuStepPresentation = "fields" | "archetype" | "summary";
export type FixedStepMode = "start" | "end";

export interface MenuStepSpec {
  id: string;
  title: string;
  hint: string;
  sequence?: number;
  fixedMode?: FixedStepMode;
  optional?: boolean;
  visible?: boolean;
  visibleWhen?: Condition;
  presentation?: MenuStepPresentation;
  fields: readonly FieldSpec[];
  note?: string;
}

export interface ResolvedFieldSpec extends FieldSpec {
  enabled: boolean;
  required: boolean;
}

export interface ResolvedMenuStep
  extends Omit<MenuStepSpec, "fields" | "presentation" | "visible"> {
  presentation: MenuStepPresentation;
  visible: true;
  fields: ResolvedFieldSpec[];
  /** Claves declaradas en el paso, incluidas las ocultas por condiciones. */
  declaredFieldKeys: readonly string[];
}

export const FIELD_KINDS: readonly FieldKind[] = [
  "number",
  "integer",
  "toggle",
  "segmented",
  "select",
  "material",
  "hardware",
  "repeatable",
];
