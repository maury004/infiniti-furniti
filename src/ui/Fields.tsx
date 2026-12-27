import { useEffect, useId, useState, type ReactNode } from "react";
import {
  applyMenuFieldChange,
  evaluateCondition,
  getFieldIssues,
  getMenuValue,
  listBoardSizes,
  listDrawerTypes,
  listMaterialColors,
  listMaterialTypes,
  listMaterialsForArchetype,
  materialColorLabel,
  materialTypeLabel,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
  type FieldSpec,
  type ValidationIssue,
} from "../core";
import {
  cmToDisplay,
  displayToCm,
  formatLengthCm,
  formatNumber,
  type Units,
} from "./format";

export type ControlsOnChange = (updater: (draft: ConfiguratorState) => ConfiguratorState) => void;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function editable(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",");
}

function parseLocalNumber(raw: string): number {
  return Number(raw.replace(",", "."));
}

export function IssueList({
  issues,
  step = false,
}: {
  issues: readonly ValidationIssue[];
  step?: boolean;
}) {
  if (issues.length === 0) return null;
  return (
    <ul className={`issues${step ? " step-issues" : ""}`} aria-live="polite">
      {issues.map((issue, index) => (
        <li
          key={`${issue.code}-${issue.field ?? "general"}-${index}`}
          className={`issue issue--${issue.severity}`}
        >
          <span className="issue__badge">
            {issue.severity === "error" ? "Error" : "Aviso"}
          </span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}

function NumberInput({
  id,
  value,
  min,
  max,
  step,
  unitLabel,
  onChange,
  disabled,
}: {
  id: string;
  value: number;
  min?: number;
  max?: number;
  step: number;
  unitLabel: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState(() => editable(value));

  useEffect(() => {
    setText(editable(value));
  }, [value]);

  return (
    <div className="input-wrap">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={text}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => {
          const raw = event.target.value;
          setText(raw);
          if (raw.trim() === "") return;
          const parsed = parseLocalNumber(raw);
          if (Number.isFinite(parsed) && parsed > 0) onChange(parsed);
          else if (Number.isFinite(parsed) && (min ?? 0) <= 0 && parsed >= 0) onChange(parsed);
        }}
        onBlur={() => setText(editable(value))}
      />
      <span className="unit" aria-hidden="true">
        {unitLabel}
      </span>
    </div>
  );
}

function FieldLabel({
  htmlFor,
  label,
  hint,
  valueReadout,
}: {
  htmlFor?: string;
  label: string;
  hint?: string;
  valueReadout?: string;
}) {
  return (
    <div className="dim-field__row">
      <label htmlFor={htmlFor}>
        {label}
        {hint && <span className="field-hint">{hint}</span>}
      </label>
      {valueReadout !== undefined && (
        <span className="value-readout">{valueReadout}</span>
      )}
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
  minLabel,
  maxLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  minLabel?: string;
  maxLabel?: string;
}) {
  const safeMax = Math.max(max, min);
  return (
    <>
      <input
        className="range"
        type="range"
        aria-label={`${label} (deslizador)`}
        min={min}
        max={safeMax}
        step={step}
        disabled={disabled}
        value={clamp(value, min, safeMax)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {(minLabel || maxLabel) && (
        <div className="dim-field__scale" aria-hidden="true">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </>
  );
}

function resolveMin(field: FieldSpec, archetype: ArchetypeSpec): number | undefined {
  return field.minLimit !== undefined ? archetype.limits[field.minLimit] : field.min;
}

function resolveMax(field: FieldSpec, archetype: ArchetypeSpec): number | undefined {
  return field.maxLimit !== undefined ? archetype.limits[field.maxLimit] : field.max;
}

function fieldUnitLabel(field: FieldSpec, units: Units): string {
  if (field.unit === "cm") return units;
  if (field.unit === "mm") return "mm";
  if (field.unit === "percent") return "%";
  return field.unit ?? "";
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`stepper-field${disabled ? " stepper-field--disabled" : ""}`}>
      <div className="stepper-field__text">
        <span className="stepper-field__label">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      <div className="stepper" role="group" aria-label={label}>
        <button
          type="button"
          className="stepper__btn"
          onClick={() => onChange(clamp(value - 1, min, max))}
          disabled={disabled || value <= min}
          aria-label={`Quitar ${label.toLowerCase()}`}
        >
          −
        </button>
        <output className="stepper__value" aria-live="polite">
          {value}
        </output>
        <button
          type="button"
          className="stepper__btn"
          onClick={() => onChange(clamp(value + 1, min, max))}
          disabled={disabled || value >= max}
          aria-label={`Añadir ${label.toLowerCase()}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`toggle-field${disabled ? " toggle-field--disabled" : ""}`}>
      <span className="toggle-field__text">
        <span className="toggle-field__label">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function FieldFrame({
  disabled,
  hasError,
  children,
}: {
  disabled: boolean;
  hasError: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`dim-field dynamic-field${disabled ? " is-disabled" : ""}${
        hasError ? " has-error" : ""
      }`}
    >
      {children}
    </div>
  );
}

export interface FieldRendererProps {
  field: FieldSpec & { enabled?: boolean };
  config: ConfiguratorState;
  catalog: Catalog;
  archetype: ArchetypeSpec;
  /** Incidencias del paso; el renderizador filtra las de este campo. */
  issues: readonly ValidationIssue[];
  onChange: ControlsOnChange;
}

/**
 * Renderizador genérico de campos del menú dinámico. No conoce tipos de mueble
 * concretos: interpreta `kind`, opciones, condiciones y límites declarados.
 */
export function FieldRenderer({
  field,
  config,
  catalog,
  archetype,
  issues,
  onChange,
}: FieldRendererProps) {
  const id = useId();
  const currentValue = getMenuValue(config, field.key);
  const fieldIssues = getFieldIssues(issues, field.key);
  const hasError = fieldIssues.some((issue) => issue.severity === "error");

  const lockedByArchetype =
    field.lockedWhenArchetypeFlag === "backPanelRequired" && archetype.backPanelRequired;
  const enabled =
    field.enabled ??
    (field.enabledWhen ? evaluateCondition(field.enabledWhen, config) : true);
  const disabled = lockedByArchetype || !enabled;
  const required =
    Boolean(field.required) ||
    (field.requiredWhen ? evaluateCondition(field.requiredWhen, config) : false);
  const hint =
    lockedByArchetype && field.lockedWhenArchetypeFlag === "backPanelRequired"
      ? "Requerido por este arquetipo"
      : field.hint;

  const setValue = (value: unknown) => {
    onChange((draft) => applyMenuFieldChange(draft, field, value));
  };

  let control: ReactNode = null;

  if (field.kind === "number") {
    if (field.unit === "cm") {
      const valueCm = Number(currentValue ?? 0);
      const minCm = resolveMin(field, archetype) ?? 0;
      const maxCm = resolveMax(field, archetype) ?? Math.max(valueCm, minCm + 100);
      const min = cmToDisplay(minCm, config.units);
      const max = cmToDisplay(maxCm, config.units);
      const display = cmToDisplay(valueCm, config.units);
      const step = config.units === "mm" ? 10 : 1;
      control = (
        <FieldFrame disabled={disabled} hasError={hasError}>
          <FieldLabel htmlFor={id} label={field.label} hint={hint} />
          <div className="dim-field__row">
            <span className="field-hint">
              {formatLengthCm(minCm, config.units)} – {formatLengthCm(maxCm, config.units)}
            </span>
            <NumberInput
              id={id}
              value={display}
              min={min}
              max={max}
              step={step}
              unitLabel={config.units}
              disabled={disabled}
              onChange={(value) => setValue(displayToCm(value, config.units))}
            />
          </div>
          <RangeControl
            label={field.label}
            value={display}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(value) => setValue(displayToCm(value, config.units))}
            minLabel={formatLengthCm(minCm, config.units)}
            maxLabel={formatLengthCm(maxCm, config.units)}
          />
        </FieldFrame>
      );
    } else {
      const percent = field.unit === "percent";
      const stored = Number(currentValue ?? 0);
      const storedMin = resolveMin(field, archetype) ?? 0;
      const storedMax = resolveMax(field, archetype) ?? Math.max(stored, storedMin + 1);
      const factor = percent ? 100 : 1;
      const display = stored * factor;
      const min = storedMin * factor;
      const max = storedMax * factor;
      const step = (field.step ?? (percent ? 0.05 : 1)) * factor;
      const readout = percent ? `${Math.round(display)} %` : undefined;
      control = (
        <FieldFrame disabled={disabled} hasError={hasError}>
          <FieldLabel htmlFor={id} label={field.label} hint={hint} valueReadout={readout} />
          <div className="dim-field__row">
            {!percent && (
              <span className="field-hint">
                {formatNumber(storedMin)} – {formatNumber(storedMax)} {fieldUnitLabel(field, config.units)}
              </span>
            )}
            {percent && <span className="field-hint">Solo vista previa 3D</span>}
            <NumberInput
              id={id}
              value={display}
              min={min}
              max={max}
              step={step}
              unitLabel={fieldUnitLabel(field, config.units)}
              disabled={disabled}
              onChange={(value) => setValue(value / factor)}
            />
          </div>
          <RangeControl
            label={field.label}
            value={display}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(value) => setValue(value / factor)}
          />
        </FieldFrame>
      );
    }
  } else if (field.kind === "integer") {
    const min = Math.round(resolveMin(field, archetype) ?? 0);
    const max = Math.round(resolveMax(field, archetype) ?? Math.max(Number(currentValue ?? 0), min + 1));
    const value = Math.round(Number(currentValue ?? min));
    control = (
      <div className={`dynamic-field${hasError ? " has-error" : ""}`}>
        <Stepper
          label={field.label}
          hint={hint}
          value={clamp(value, min, max)}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(next) => setValue(next)}
        />
      </div>
    );
  } else if (field.kind === "toggle") {
    control = (
      <div className={`dynamic-field${hasError ? " has-error" : ""}`}>
        <Toggle
          label={field.label}
          hint={hint}
          checked={Boolean(currentValue)}
          disabled={disabled}
          onChange={(checked) => setValue(checked)}
        />
      </div>
    );
  } else if (field.kind === "segmented") {
    const options = field.options ?? [];
    if (field.multiple) {
      const selectedValues = Array.isArray(currentValue)
        ? currentValue.map((item) => String(item))
        : [];
      const toggleValue = (value: string) => {
        const next = selectedValues.includes(value)
          ? selectedValues.filter((item) => item !== value)
          : [...selectedValues, value];
        setValue(options.map((option) => option.value).filter((item) => next.includes(item)));
      };
      control = (
        <FieldFrame disabled={disabled} hasError={hasError}>
          <FieldLabel
            label={field.label}
            hint={hint}
            valueReadout={
              selectedValues.length > 0
                ? options
                    .filter((option) => selectedValues.includes(option.value))
                    .map((option) => option.label)
                    .join(", ")
                : "Ninguno"
            }
          />
          <div className="segmented" role="group" aria-label={field.label}>
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented__btn${
                  selectedValues.includes(option.value) ? " segmented__btn--active" : ""
                }`}
                aria-label={option.ariaLabel ?? option.label}
                aria-pressed={selectedValues.includes(option.value)}
                disabled={disabled}
                onClick={() => toggleValue(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </FieldFrame>
      );
    } else {
      const selected = String(currentValue ?? options[0]?.value ?? "");
      const activeOption = options.find((option) => option.value === selected);
      control = (
        <FieldFrame disabled={disabled} hasError={hasError}>
          <FieldLabel label={field.label} hint={hint} valueReadout={activeOption?.label} />
          <div className="segmented" role="group" aria-label={field.label}>
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented__btn${
                  selected === option.value ? " segmented__btn--active" : ""
                }`}
                aria-label={option.ariaLabel ?? option.label}
                aria-pressed={selected === option.value}
                disabled={disabled}
                onClick={() => setValue(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </FieldFrame>
      );
    }
  } else if (field.kind === "select") {
    const allowedMaterials =
      field.optionsSource === "allowedMaterials"
        ? listMaterialsForArchetype(catalog, archetype)
        : [];
    const drawerTypeOptions =
      field.optionsSource === "drawerTypes"
        ? listDrawerTypes(catalog).map((drawerType) => ({
            value: drawerType.id,
            label: drawerType.label,
          }))
        : [];
    const options =
      drawerTypeOptions.length > 0
        ? drawerTypeOptions
        : allowedMaterials.length > 0
          ? allowedMaterials.map((material) => ({
              value: material.id,
              label: `${material.label} · ${materialTypeLabel(catalog, material)} · ${
                materialColorLabel(catalog, material) ?? material.colorHex.toUpperCase()
              }`,
            }))
          : (field.options ?? []).map((option) => ({
              value: option.value,
              label: option.label,
            }));
    const selected = String(currentValue ?? options[0]?.value ?? "");
    control = (
      <FieldFrame disabled={disabled} hasError={hasError}>
        <FieldLabel htmlFor={id} label={field.label} hint={hint} />
        <select
          id={id}
          className="select-input"
          value={selected}
          disabled={disabled}
          required={required}
          onChange={(event) => setValue(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FieldFrame>
    );
  } else if (field.kind === "material") {
    const allowedMaterials =
      field.optionsSource === "allMaterials"
        ? catalog.materials
        : listMaterialsForArchetype(catalog, archetype);
    const selectedId = String(currentValue ?? "");
    const allowedTypeLabels = archetype.allowedMaterialTypeIds.map(
      (id) =>
        listMaterialTypes(catalog).find((type) => type.id === id || type.code === id)?.label ?? id
    );
    const allowedColorLabels = archetype.allowedColorIds.map(
      (id) =>
        listMaterialColors(catalog).find((color) => color.id === id || color.code === id)?.label ?? id
    );
    control = (
      <div className={`dynamic-field${hasError ? " has-error" : ""}`}>
        <fieldset className="fieldset">
          <legend>{field.label}</legend>
          {hint && <p className="field-hint">{hint}</p>}
          {field.showFilterNote &&
            (allowedTypeLabels.length > 0 || allowedColorLabels.length > 0) && (
              <p className="note materials-filter-note" role="status">
                Filtrado por arquetipo:{" "}
                {allowedTypeLabels.length > 0 ? `tipos ${allowedTypeLabels.join(", ")}` : ""}
                {allowedTypeLabels.length > 0 && allowedColorLabels.length > 0 ? " · " : ""}
                {allowedColorLabels.length > 0
                  ? `colores ${allowedColorLabels.join(", ")}`
                  : ""}
                .
              </p>
            )}
          {allowedMaterials.length === 0 ? (
            <p className="issue issue--error">
              <span className="issue__badge">Error</span>
              <span>El arquetipo no tiene materiales permitidos con el catálogo actual.</span>
            </p>
          ) : (
            <div className="material-list" role="radiogroup" aria-label={field.label}>
              {allowedMaterials.map((material) => {
                const active = selectedId === material.id;
                const hasTexture = material.hasTexture ?? Boolean(material.textureUrl);
                const typeLabel = materialTypeLabel(catalog, material);
                const colorLabel = materialColorLabel(catalog, material);
                const colorHex = material.colorHex.toUpperCase();
                const boardSizes = listBoardSizes(material, catalog.pricing);
                return (
                  <label
                    key={material.id}
                    className={`material-option${active ? " material-option--active" : ""}`}
                  >
                    <input
                      type="radio"
                      name={`field-${id}`}
                      value={material.id}
                      checked={active}
                      disabled={disabled}
                      onChange={() => setValue(material.id)}
                    />
                    <span
                      className="material-swatch"
                      role="img"
                      aria-label={`Color ${colorLabel ? `${colorLabel} ` : ""}${colorHex}${
                        hasTexture ? " con textura" : ""
                      }`}
                      title={`${colorLabel ? `${colorLabel} · ` : ""}${colorHex}${
                        hasTexture ? " · textura PBR" : ""
                      }`}
                      data-color={colorHex}
                      data-texture={hasTexture ? "true" : "false"}
                      style={{
                        backgroundColor: material.colorHex,
                        ...(material.textureUrl
                          ? { backgroundImage: `url("${material.textureUrl}")` }
                          : {}),
                      }}
                    />
                    <span className="material-option__body">
                      <strong>{material.label}</strong>
                      <span className="material-option__meta">
                        {typeLabel} · {material.thicknessMm} mm ·{" "}
                        <span
                          className="material-color-code"
                          title={`Color PBR ${colorHex}`}
                        >
                          {colorHex}
                        </span>
                        {colorLabel && <span className="material-badge">{colorLabel}</span>}
                        {hasTexture && <span className="material-badge">Textura</span>}
                      </span>
                      {boardSizes.length > 0 && (
                        <span className="material-option__board">
                          {boardSizes.length === 1
                            ? `Tablero ${boardSizes[0]!.widthMm} × ${boardSizes[0]!.heightMm} mm${
                                boardSizes[0]!.lot ? ` · ${boardSizes[0]!.lot}` : ""
                              }`
                            : `Tableros disponibles: ${boardSizes
                                .map(
                                  (size) =>
                                    `${size.label ? `${size.label} · ` : ""}${size.widthMm} × ${
                                      size.heightMm
                                    } mm${size.lot ? ` (${size.lot})` : ""}`
                                )
                                .join(" | ")}`}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>
      </div>
    );
  } else if (field.kind === "hardware") {
    const selectedId = String(currentValue ?? "");
    control = (
      <div className={`dynamic-field${hasError ? " has-error" : ""}`}>
        <fieldset className="fieldset">
          <legend>{field.label}</legend>
          {hint && <p className="field-hint">{hint}</p>}
          <div className="material-list" role="radiogroup" aria-label={field.label}>
            {catalog.hardware.map((item) => {
              const active = selectedId === item.id;
              return (
                <label
                  key={item.id}
                  className={`material-option${active ? " material-option--active" : ""}`}
                >
                  <input
                    type="radio"
                    name={`field-${id}`}
                    value={item.id}
                    checked={active}
                    disabled={disabled}
                    onChange={() => setValue(item.id)}
                  />
                  <span
                    className="material-swatch material-swatch--hardware"
                    style={{ backgroundColor: item.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="material-option__body">
                    <strong>{item.label}</strong>
                    <span className="material-option__meta">
                      {formatNumber(item.weightKg, 2)} kg · {item.uom === "m" ? "por metro" : "por unidad"}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
    );
  } else if (field.kind === "repeatable") {
    const rawItems = currentValue;
    const items = Array.isArray(rawItems)
      ? (rawItems as Array<Record<string, unknown>>)
      : [];
    const itemFields = field.itemFields ?? [];
    const addItem = () => {
      const fallback =
        field.defaultItem ??
        (items.length > 0
          ? { ...(items[items.length - 1] ?? {}) }
          : Object.fromEntries(
              itemFields.map((itemField) => [
                itemField.key,
                itemField.kind === "toggle" ? false : itemField.min ?? 0,
              ])
            ));
      setValue([...items, fallback]);
    };
    const removeItem = (index: number) => {
      setValue(items.filter((_, itemIndex) => itemIndex !== index));
    };
    control = (
      <div className={`dynamic-field${hasError ? " has-error" : ""}`}>
        <fieldset className="fieldset repeatable-field">
          <legend>{field.label}</legend>
          {hint && <p className="field-hint">{hint}</p>}
          {items.map((_, index) => (
            <div className="repeatable-item" key={`${field.key}-${index}`}>
              <div className="repeatable-item__head">
                <strong>
                  {field.itemLabel ? `${field.itemLabel} ${index + 1}` : `Elemento ${index + 1}`}
                </strong>
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  disabled={disabled}
                  onClick={() => removeItem(index)}
                >
                  Quitar
                </button>
              </div>
              <div className="stack">
                {itemFields.map((itemField) => (
                  <FieldRenderer
                    key={`${field.key}-${index}-${itemField.key}`}
                    field={{
                      ...itemField,
                      key: `${field.key}[${index}].${itemField.key}`,
                    }}
                    config={config}
                    catalog={catalog}
                    archetype={archetype}
                    issues={issues}
                    onChange={onChange}
                  />
                ))}
              </div>
            </div>
          ))}
          {items.length === 0 && <p className="note">Sin elementos todavía.</p>}
          <button
            type="button"
            className="btn btn--ghost btn--small"
            disabled={disabled}
            onClick={addItem}
          >
            + Añadir {field.itemLabel?.toLowerCase() ?? "elemento"}
          </button>
        </fieldset>
      </div>
    );
  } else {
    control = (
      <FieldFrame disabled={disabled} hasError={hasError}>
        <FieldLabel label={field.label} hint={hint} />
        <p className="note">Tipo de campo no soportado por el renderizador: {field.kind}.</p>
      </FieldFrame>
    );
  }

  return (
    <>
      {control}
      {fieldIssues.length > 0 && (
        <div className="field-issues">
          <IssueList issues={fieldIssues} />
        </div>
      )}
    </>
  );
}

/** Ayuda para saber si un campo está habilitado en el estado. */
export function isFieldEnabled(field: FieldSpec, config: ConfiguratorState): boolean {
  return field.enabledWhen ? evaluateCondition(field.enabledWhen, config) : true;
}
