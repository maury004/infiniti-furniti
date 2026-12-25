import { useEffect, useId, useState, type ReactNode } from "react";
import {
  WIZARD_STEPS,
  activeArchetypes,
  applyArchetypeDefaults,
  findArchetype,
  findMaterial,
  getStepIssues,
  getStepStatuses,
  listArchetypes,
  listBoardSizes,
  listMaterialColors,
  listMaterialTypes,
  listMaterialsForArchetype,
  materialColorLabel,
  materialTypeLabel,
  stepHasBlockingErrors,
  switchArchetype,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
  type ValidationIssue,
  type ValidationResult,
  type WizardStepStatus,
} from "../core";
import {
  cmToDisplay,
  displayToCm,
  formatLengthCm,
  formatMoney,
  formatNumber,
  type Units,
} from "./format";

interface ControlsProps {
  catalog: Catalog;
  config: ConfiguratorState;
  validation: ValidationResult;
  onChange: (updater: (draft: ConfiguratorState) => ConfiguratorState) => void;
}

const STATUS_LABEL: Record<WizardStepStatus, string> = {
  ok: "Correcto",
  warning: "Aviso",
  error: "Error",
};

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
        }}
        onBlur={() => setText(editable(value))}
      />
      <span className="unit" aria-hidden="true">
        {unitLabel}
      </span>
    </div>
  );
}

function DimensionField({
  label,
  hint,
  valueCm,
  minCm,
  maxCm,
  units,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  valueCm: number;
  minCm: number;
  maxCm: number;
  units: Units;
  onChange: (valueCm: number) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const unitLabel = units;
  const display = cmToDisplay(valueCm, units);
  const min = cmToDisplay(minCm, units);
  const max = cmToDisplay(maxCm, units);
  const step = units === "mm" ? 10 : 1;

  return (
    <div className="dim-field">
      <div className="dim-field__row">
        <label htmlFor={id}>{label}</label>
        <NumberInput
          id={id}
          value={display}
          min={min}
          max={max}
          step={step}
          unitLabel={unitLabel}
          disabled={disabled}
          onChange={(value) => onChange(displayToCm(value, units))}
        />
      </div>
      <input
        className="range"
        type="range"
        aria-label={`${label} (deslizador)`}
        min={min}
        max={max}
        step={step}
        value={clamp(display, min, max)}
        disabled={disabled}
        onChange={(event) => onChange(displayToCm(Number(event.target.value), units))}
      />
      <div className="dim-field__scale" aria-hidden="true">
        <span>{formatLengthCm(minCm, units)}</span>
        {hint && <span className="dim-field__hint">{hint}</span>}
        <span>{formatLengthCm(maxCm, units)}</span>
      </div>
    </div>
  );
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

function SectionTitle({ children, kicker }: { children: ReactNode; kicker?: string }) {
  return (
    <header className="section-title">
      {kicker && <span className="kicker">{kicker}</span>}
      <h2>{children}</h2>
    </header>
  );
}

function IssueList({ issues, step }: { issues: ValidationIssue[]; step?: boolean }) {
  if (issues.length === 0) return null;
  return (
    <ul className={`issues${step ? " step-issues" : ""}`} aria-live="polite">
      {issues.map((issue, index) => (
        <li
          key={`${issue.code}-${issue.field ?? "general"}-${index}`}
          className={`issue issue--${issue.severity}`}
        >
          <span className="issue__badge">{issue.severity === "error" ? "Error" : "Aviso"}</span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}

function ArchetypeSection({
  catalog,
  config,
  archetype,
  onChange,
}: {
  catalog: Catalog;
  config: ConfiguratorState;
  archetype: ArchetypeSpec;
  onChange: ControlsProps["onChange"];
}) {
  const archetypes = listArchetypes(catalog);
  const available = archetypes.length > 0 ? archetypes : activeArchetypes(catalog);
  const limitedTypes = archetype.allowedMaterialTypeIds;
  const limitedColors = archetype.allowedColorIds;

  return (
    <div className="stack">
      <div className="choice-grid" role="radiogroup" aria-label="Arquetipo de mueble">
        {available.map((item) => {
          const active = config.archetype === item.id;
          const defaults = item.defaults;
          const dimensions =
            Math.abs(defaults.heightLeftCm - defaults.heightRightCm) > 0.01
              ? `${formatNumber(defaults.widthCm)} × ${formatNumber(
                  defaults.depthCm
                )} × ${formatNumber(defaults.heightLeftCm)} / ${formatNumber(
                  defaults.heightRightCm
                )} cm`
              : `${formatNumber(defaults.widthCm)} × ${formatNumber(
                  defaults.depthCm
                )} × ${formatNumber(defaults.heightLeftCm)} cm`;
          return (
            <label
              key={item.id}
              className={`choice-card${active ? " choice-card--active" : ""}`}
            >
              <input
                type="radio"
                name="archetype"
                value={item.id}
                checked={active}
                onChange={() =>
                  onChange((draft) => switchArchetype(draft, catalog, item.id))
                }
              />
              {item.referenceImageDataUrl ? (
                <img
                  className="choice-card__image"
                  src={item.referenceImageDataUrl}
                  alt={`Referencia visual de ${item.label}`}
                />
              ) : (
                <span className="choice-card__icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="choice-card__body">
                <strong>{item.label}</strong>
                <span>
                  {item.description ||
                    "Arquetipo parametrizable desde el módulo interno de Odoo."}
                </span>
                <span className="choice-card__meta">
                  {dimensions} ·{" "}
                  {item.geometry === "flat_bench" ? "Altura uniforme" : "Cubierta inclinada"}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <div className="archetype-actions">
        <button
          type="button"
          className="btn btn--ghost btn--small"
          onClick={() =>
            onChange((draft) => applyArchetypeDefaults(draft, catalog, draft.archetype))
          }
        >
          Cargar valores recomendados
        </button>
        <span className="note">
          Límites: ancho {formatNumber(archetype.limits.minWidthCm)}–
          {formatNumber(archetype.limits.maxWidthCm)} cm · fondo{" "}
          {formatNumber(archetype.limits.minDepthCm)}–{formatNumber(archetype.limits.maxDepthCm)} cm
          · alto {formatNumber(archetype.limits.minHeightCm)}–
          {formatNumber(archetype.limits.maxHeightCm)} cm
        </span>
      </div>
      <p className="note">
        {archetype.geometry === "sloped_cabinet"
          ? "La cubierta sigue la pendiente entre la altura izquierda y la derecha. Los cajones se apilan bajo la zona más baja."
          : "El banco mantiene la misma altura en ambos lados; el interior puede llevar repisas o cajones."}
        {(limitedTypes.length > 0 || limitedColors.length > 0) && (
          <>
            {" "}
            Este arquetipo filtra los materiales disponibles
            {limitedTypes.length > 0 ? " por tipo" : ""}
            {limitedTypes.length > 0 && limitedColors.length > 0 ? " y" : ""}
            {limitedColors.length > 0 ? " por color" : ""}.
          </>
        )}
      </p>
    </div>
  );
}

function DimensionsSection({
  config,
  archetype,
  onChange,
}: Pick<ControlsProps, "config" | "onChange"> & { archetype: ArchetypeSpec }) {
  const { units, dimensions } = config;
  const isFlat = archetype.geometry === "flat_bench";
  const { limits } = archetype;
  const setDimension = (key: keyof typeof dimensions, valueCm: number) => {
    onChange((draft) => {
      const nextDimensions = { ...draft.dimensions, [key]: valueCm };
      if (isFlat && (key === "heightLeftCm" || key === "heightRightCm")) {
        nextDimensions.heightLeftCm = valueCm;
        nextDimensions.heightRightCm = valueCm;
      }
      return { ...draft, dimensions: nextDimensions };
    });
  };

  return (
    <div className="stack">
      <DimensionField
        label="Ancho total"
        valueCm={dimensions.widthCm}
        minCm={limits.minWidthCm}
        maxCm={limits.maxWidthCm}
        units={units}
        onChange={(value) => setDimension("widthCm", value)}
      />
      <DimensionField
        label="Fondo"
        valueCm={dimensions.depthCm}
        minCm={limits.minDepthCm}
        maxCm={limits.maxDepthCm}
        units={units}
        onChange={(value) => setDimension("depthCm", value)}
      />
      {isFlat ? (
        <DimensionField
          label="Alto"
          hint="Misma altura en ambos lados"
          valueCm={dimensions.heightLeftCm}
          minCm={limits.minHeightCm}
          maxCm={limits.maxHeightCm}
          units={units}
          onChange={(value) => setDimension("heightLeftCm", value)}
        />
      ) : (
        <>
          <DimensionField
            label="Alto lado izquierdo"
            valueCm={dimensions.heightLeftCm}
            minCm={limits.minHeightCm}
            maxCm={limits.maxHeightCm}
            units={units}
            onChange={(value) => setDimension("heightLeftCm", value)}
          />
          <DimensionField
            label="Alto lado derecho"
            hint={
              dimensions.heightLeftCm > dimensions.heightRightCm
                ? "Lado bajo: ahí se apilan los cajones"
                : dimensions.heightLeftCm < dimensions.heightRightCm
                  ? "Lado bajo a la izquierda"
                  : "Sin pendiente"
            }
            valueCm={dimensions.heightRightCm}
            minCm={limits.minHeightCm}
            maxCm={limits.maxHeightCm}
            units={units}
            onChange={(value) => setDimension("heightRightCm", value)}
          />
        </>
      )}
      <p className="note">
        Medidas en {units === "cm" ? "centímetros" : "milímetros"}. La geometría interna trabaja en
        milímetros y los frentes de cajón respetan la zona más baja de la cubierta.
      </p>
    </div>
  );
}

function TopCompartmentSection({
  config,
  archetype,
  onChange,
}: Pick<ControlsProps, "config" | "onChange"> & { archetype: ArchetypeSpec }) {
  const { topCompartment, units } = config;
  const { limits } = archetype;
  const displayValue = cmToDisplay(topCompartment.heightCm, units);
  const min = cmToDisplay(limits.minTopCompartmentHeightCm, units);
  const max = cmToDisplay(limits.maxTopCompartmentHeightCm, units);
  const step = units === "mm" ? 10 : 1;
  const id = useId();

  return (
    <div className="stack">
      <Toggle
        label="Añadir maletero superior"
        hint="Cierra la cuña superior con una base propia y una tapa inclinada."
        checked={topCompartment.enabled}
        onChange={(enabled) =>
          onChange((draft) => ({ ...draft, topCompartment: { ...draft.topCompartment, enabled } }))
        }
      />
      <div className={`dim-field${topCompartment.enabled ? "" : " is-disabled"}`}>
        <div className="dim-field__row">
          <label htmlFor={id}>Alto del maletero</label>
          <NumberInput
            id={id}
            value={displayValue}
            min={min}
            max={max}
            step={step}
            unitLabel={units}
            disabled={!topCompartment.enabled}
            onChange={(value) =>
              onChange((draft) => ({
                ...draft,
                topCompartment: {
                  ...draft.topCompartment,
                  heightCm: displayToCm(value, units),
                },
              }))
            }
          />
        </div>
        <input
          className="range"
          type="range"
          aria-label="Alto del maletero (deslizador)"
          min={min}
          max={max}
          step={step}
          disabled={!topCompartment.enabled}
          value={clamp(displayValue, min, max)}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              topCompartment: {
                ...draft.topCompartment,
                heightCm: displayToCm(Number(event.target.value), units),
              },
            }))
          }
        />
        <div className="dim-field__scale" aria-hidden="true">
          <span>{formatLengthCm(limits.minTopCompartmentHeightCm, units)}</span>
          <span>{formatLengthCm(limits.maxTopCompartmentHeightCm, units)}</span>
        </div>
      </div>
      <p className="note">
        El maletero ocupa la parte alta de la cuña. Si se queda sin hueco útil para el cuerpo
        inferior, la validación lo marcará como error.
      </p>
    </div>
  );
}

function InteriorSection({
  config,
  catalog,
  archetype,
  onChange,
}: Pick<ControlsProps, "config" | "catalog" | "onChange"> & { archetype: ArchetypeSpec }) {
  const { interior, viewport } = config;
  const { limits } = archetype;
  const hardware = catalog.hardware.find((h) => h.id === config.materials.hardwareId);
  const gapRangeMax = Math.max(limits.minDrawerGapMm, limits.maxDrawerGapMm);

  return (
    <div className="stack">
      <Stepper
        label="Repisas"
        hint="Balda horizontal en el cuerpo principal"
        value={interior.shelvesCount}
        min={limits.minShelves}
        max={limits.maxShelves}
        onChange={(value) =>
          onChange((draft) => ({ ...draft, interior: { ...draft.interior, shelvesCount: value } }))
        }
      />
      <Stepper
        label="Divisiones verticales por división horizontal"
        hint="Se aplican al nivel inferior (con o sin cajones), a cada vano entre repisas y al maletero"
        value={interior.verticalDivisionsPerShelf}
        min={limits.minVerticalDivisionsPerShelf}
        max={limits.maxVerticalDivisionsPerShelf}
        onChange={(value) =>
          onChange((draft) => ({
            ...draft,
            interior: { ...draft.interior, verticalDivisionsPerShelf: value },
          }))
        }
      />
      <Stepper
        label="Cajones"
        hint={
          hardware
            ? `${interior.drawersCount} fila(s) × ${
                Math.max(1, interior.verticalDivisionsPerShelf + 1)
              } columna(s) × ${hardware.label}`
            : "Un kit de herraje por cajón"
        }
        value={interior.drawersCount}
        min={limits.minDrawers}
        max={limits.maxDrawers}
        onChange={(value) =>
          onChange((draft) => ({ ...draft, interior: { ...draft.interior, drawersCount: value } }))
        }
      />
      <div className="dim-field">
        <div className="dim-field__row">
          <label>Puertas</label>
          <span className="value-readout">
            {(config.doors?.mode ?? "none") === "none"
              ? "Sin puertas"
              : (config.doors?.mode ?? "none") === "horizontal"
                ? "Por división horizontal"
                : "Por división vertical"}
          </span>
        </div>
        <div className="segmented" role="group" aria-label="Puertas del mueble">
          {(
            [
              { id: "none", label: "Sin puertas", aria: "Sin puertas" },
              { id: "horizontal", label: "Horizontal", aria: "Puertas por división horizontal" },
              { id: "vertical", label: "Vertical", aria: "Puertas por división vertical" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              className={`segmented__btn${
                (config.doors?.mode ?? "none") === option.id ? " segmented__btn--active" : ""
              }`}
              aria-label={option.aria}
              aria-pressed={(config.doors?.mode ?? "none") === option.id}
              onClick={() =>
                onChange((draft) => ({
                  ...draft,
                  doors: {
                    mode: option.id,
                    opening: draft.doors?.opening ?? "left",
                  },
                }))
              }
            >
              {option.label}
            </button>
          ))}
        </div>
        {(config.doors?.mode ?? "none") !== "none" && (
          <>
            <div className="dim-field__row">
              <label>Sentido de apertura</label>
              <span className="value-readout">
                {(
                  {
                    left: "Izquierda",
                    right: "Derecha",
                    up: "Arriba",
                    down: "Abajo",
                  } as const
                )[config.doors?.opening ?? "left"]}
              </span>
            </div>
            <div
              className="segmented"
              role="group"
              aria-label="Sentido de apertura de puertas"
            >
              {(
                [
                  { id: "left", label: "Izquierda" },
                  { id: "right", label: "Derecha" },
                  { id: "up", label: "Arriba" },
                  { id: "down", label: "Abajo" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`segmented__btn${
                    (config.doors?.opening ?? "left") === option.id
                      ? " segmented__btn--active"
                      : ""
                  }`}
                  aria-label={`Apertura de puerta ${option.label.toLowerCase()}`}
                  aria-pressed={(config.doors?.opening ?? "left") === option.id}
                  onClick={() =>
                    onChange((draft) => ({
                      ...draft,
                      doors: {
                        mode: draft.doors?.mode ?? "none",
                        opening: option.id,
                      },
                    }))
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="note">
          Por división horizontal se añade una puerta por cada nivel libre de cajones; por división
          vertical, una puerta por columna desde encima de los cajones. Las puertas nunca se
          superponen a un cajón, usan el tablero secundario y su animación se abre hacia el sentido
          elegido (izquierda/derecha o arriba/abajo).
        </p>
      </div>
      <div className="dim-field">
        <div className="dim-field__row">
          <label htmlFor="drawer-gap">Holgura entre frentes</label>
          <NumberInput
            id="drawer-gap"
            value={interior.drawerGapMm}
            min={limits.minDrawerGapMm}
            max={limits.maxDrawerGapMm}
            step={0.5}
            unitLabel="mm"
            onChange={(value) =>
              onChange((draft) => ({ ...draft, interior: { ...draft.interior, drawerGapMm: value } }))
            }
          />
        </div>
        <input
          className="range"
          type="range"
          aria-label="Holgura entre frentes (deslizador)"
          min={limits.minDrawerGapMm}
          max={gapRangeMax}
          step={0.5}
          value={clamp(interior.drawerGapMm, limits.minDrawerGapMm, gapRangeMax)}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              interior: { ...draft.interior, drawerGapMm: Number(event.target.value) },
            }))
          }
        />
        <div className="dim-field__scale" aria-hidden="true">
          <span>{formatNumber(limits.minDrawerGapMm)} mm</span>
          <span>Holgura entre frentes</span>
          <span>{formatNumber(limits.maxDrawerGapMm)} mm</span>
        </div>
      </div>

      <div className="dim-field">
        <div className="dim-field__row">
          <label htmlFor="open-factor">Abrir cajones (vista)</label>
          <span className="value-readout">{Math.round(viewport.openFactor * 100)} %</span>
        </div>
        <input
          id="open-factor"
          className="range"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={viewport.openFactor}
          disabled={interior.drawersCount === 0}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              viewport: { ...draft.viewport, openFactor: Number(event.target.value) },
            }))
          }
        />
      </div>
      <div className={`dim-field${(config.doors?.mode ?? "none") === "none" ? " is-disabled" : ""}`}>
        <div className="dim-field__row">
          <label htmlFor="open-doors-factor">Abrir puertas (vista)</label>
          <span className="value-readout">
            {Math.round((viewport.openDoorsFactor ?? 0) * 100)} %
          </span>
        </div>
        <input
          id="open-doors-factor"
          className="range"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={viewport.openDoorsFactor ?? 0}
          disabled={(config.doors?.mode ?? "none") === "none"}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              viewport: { ...draft.viewport, openDoorsFactor: Number(event.target.value) },
            }))
          }
        />
        <p className="note">
          Solo afecta a la animación de la escena 3D; no cambia medidas, despiece ni precio.
        </p>
      </div>
      <p className="note">
        Cada cajón consume un kit de herraje y la holgura se descuenta del ancho del frente. Las
        divisiones verticales crean tableros en cada división horizontal (espacio inferior, vanos
        entre repisas y maletero superior) y se incluyen en el despiece y en los componentes. La
        validación bloquea holguras fuera de {formatNumber(limits.minDrawerGapMm)}–
        {formatNumber(limits.maxDrawerGapMm)} mm o cajones que no caben bajo la cubierta.
      </p>
    </div>
  );
}

function MaterialsSection({
  catalog,
  config,
  archetype,
  onChange,
}: Pick<ControlsProps, "catalog" | "config" | "onChange"> & { archetype: ArchetypeSpec }) {
  const { currency } = catalog;
  const primary = findMaterial(catalog, config.materials.primaryId);
  const secondary = findMaterial(catalog, config.materials.secondaryId);
  const allowedMaterials = listMaterialsForArchetype(catalog, archetype);
  const allowedTypeLabels = archetype.allowedMaterialTypeIds.map(
    (id) =>
      listMaterialTypes(catalog).find((type) => type.id === id || type.code === id)?.label ?? id
  );
  const allowedColorLabels = archetype.allowedColorIds.map(
    (id) =>
      listMaterialColors(catalog).find((color) => color.id === id || color.code === id)?.label ?? id
  );

  const renderMaterialGroup = (kind: "primaryId" | "secondaryId", legend: string, selectedId: string) => (
    <fieldset className="fieldset">
      <legend>{legend}</legend>
      {allowedMaterials.length === 0 ? (
        <p className="issue issue--error">
          <span className="issue__badge">Error</span>
          <span>El arquetipo no tiene materiales permitidos con el catálogo actual.</span>
        </p>
      ) : (
        <div className="material-list" role="radiogroup" aria-label={legend}>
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
                  name={`material-${kind}`}
                  value={material.id}
                  checked={active}
                  onChange={() =>
                    onChange((draft) => ({
                      ...draft,
                      materials: { ...draft.materials, [kind]: material.id },
                    }))
                  }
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
                    {formatMoney(material.pricePerM2Cents, currency)}/m² ·{" "}
                    <span className="material-color-code" title={`Color PBR ${colorHex}`}>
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
  );

  return (
    <div className="stack">
      {(allowedTypeLabels.length > 0 || allowedColorLabels.length > 0) && (
        <p className="note materials-filter-note" role="status">
          Filtrado por arquetipo:{" "}
          {allowedTypeLabels.length > 0 ? `tipos ${allowedTypeLabels.join(", ")}` : ""}
          {allowedTypeLabels.length > 0 && allowedColorLabels.length > 0 ? " · " : ""}
          {allowedColorLabels.length > 0 ? `colores ${allowedColorLabels.join(", ")}` : ""}.
        </p>
      )}
      {renderMaterialGroup(
        "primaryId",
        "Tablero principal (laterales, base, repisas)",
        config.materials.primaryId
      )}
      {renderMaterialGroup(
        "secondaryId",
        "Tablero secundario (cubierta y frentes)",
        config.materials.secondaryId
      )}
      <fieldset className="fieldset back-panel-fieldset">
        <legend>Respaldo trasero</legend>
        <Toggle
          label="Incluir respaldo"
          hint={
            archetype.backPanelRequired
              ? "Requerido por este arquetipo"
              : "Opcional: fondo trasero del mueble"
          }
          checked={config.backPanel.enabled}
          disabled={archetype.backPanelRequired}
          onChange={(enabled) =>
            onChange((draft) => ({
              ...draft,
              backPanel: { ...draft.backPanel, enabled },
            }))
          }
        />
        {config.backPanel.enabled && (
          <div className="stack back-panel-config">
            <div className="dim-field">
              <div className="dim-field__row">
                <label htmlFor="back-panel-material">Color y tipo de material</label>
              </div>
              <select
                id="back-panel-material"
                className="select-input"
                value={config.backPanel.materialId}
                onChange={(event) =>
                  onChange((draft) => ({
                    ...draft,
                    backPanel: { ...draft.backPanel, materialId: event.target.value },
                  }))
                }
              >
                {allowedMaterials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {`${material.label} · ${materialTypeLabel(catalog, material)} · ${
                      materialColorLabel(catalog, material) ?? material.colorHex.toUpperCase()
                    }`}
                  </option>
                ))}
              </select>
            </div>
            <div className="dim-field">
              <div className="dim-field__row">
                <label>Espesor del respaldo</label>
                <span className="value-readout">
                  {formatNumber(
                    config.backPanel.thicknessMode === "same"
                      ? primary?.thicknessMm ?? 18
                      : config.backPanel.thicknessMm,
                    2
                  )}{" "}
                  mm
                </span>
              </div>
              <div className="segmented" role="group" aria-label="Espesor del respaldo">
                <button
                  type="button"
                  className={`segmented__btn${
                    config.backPanel.thicknessMode === "same" ? " segmented__btn--active" : ""
                  }`}
                  aria-pressed={config.backPanel.thicknessMode === "same"}
                  onClick={() =>
                    onChange((draft) => ({
                      ...draft,
                      backPanel: { ...draft.backPanel, thicknessMode: "same" },
                    }))
                  }
                >
                  Igual al mueble ({formatNumber(primary?.thicknessMm ?? 18, 2)} mm)
                </button>
                <button
                  type="button"
                  className={`segmented__btn${
                    config.backPanel.thicknessMode === "custom" ? " segmented__btn--active" : ""
                  }`}
                  aria-pressed={config.backPanel.thicknessMode === "custom"}
                  onClick={() =>
                    onChange((draft) => ({
                      ...draft,
                      backPanel: {
                        ...draft.backPanel,
                        thicknessMode: "custom",
                        thicknessMm: draft.backPanel.thicknessMm || 3,
                      },
                    }))
                  }
                >
                  Personalizado
                </button>
              </div>
            </div>
            {config.backPanel.thicknessMode === "custom" && (
              <div className="dim-field">
                <div className="dim-field__row">
                  <label htmlFor="back-panel-thickness">Espesor personalizado</label>
                  <NumberInput
                    id="back-panel-thickness"
                    value={config.backPanel.thicknessMm}
                    min={0.5}
                    max={50}
                    step={0.5}
                    unitLabel="mm"
                    onChange={(value) =>
                      onChange((draft) => ({
                        ...draft,
                        backPanel: { ...draft.backPanel, thicknessMm: value },
                      }))
                    }
                  />
                </div>
                <p className="note">
                  Habitual para respaldos: 3 mm. Rango permitido 0,5–50 mm.
                </p>
              </div>
            )}
          </div>
        )}
      </fieldset>
      <fieldset className="fieldset">
        <legend>Herraje de cajones</legend>
        <div className="material-list" role="radiogroup" aria-label="Herraje de cajones">
          {catalog.hardware.map((item) => {
            const active = config.materials.hardwareId === item.id;
            return (
              <label
                key={item.id}
                className={`material-option${active ? " material-option--active" : ""}`}
              >
                <input
                  type="radio"
                  name="hardware"
                  value={item.id}
                  checked={active}
                  onChange={() =>
                    onChange((draft) => ({
                      ...draft,
                      materials: { ...draft.materials, hardwareId: item.id },
                    }))
                  }
                />
                <span
                  className="material-swatch material-swatch--hardware"
                  style={{ backgroundColor: item.colorHex }}
                  aria-hidden="true"
                />
                <span className="material-option__body">
                  <strong>{item.label}</strong>
                  <span className="material-option__meta">
                    {formatMoney(item.unitPriceCents, currency)} / kit ·{" "}
                    {formatNumber(item.weightKg, 2)} kg
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="note">
        {primary && secondary
          ? `Cubierta y frentes en ${secondary.label}; estructura en ${primary.label}. El precio final se recalcula en el servidor con el catálogo de Odoo.`
          : "Selecciona materiales del catálogo para calcular el precio."}
      </p>
    </div>
  );
}

function ViewSection({ config, onChange }: Pick<ControlsProps, "config" | "onChange">) {
  const { viewport, units } = config;
  return (
    <div className="stack">
      <Toggle
        label="Mostrar cotas"
        hint="Ancho, fondo y alturas sobre la escena 3D"
        checked={viewport.showDimensions}
        onChange={(showDimensions) =>
          onChange((draft) => ({ ...draft, viewport: { ...draft.viewport, showDimensions } }))
        }
      />
      <Toggle
        label="Silueta humana de referencia"
        hint="Figura de escala junto al mueble"
        checked={viewport.showHumanScale}
        onChange={(showHumanScale) =>
          onChange((draft) => ({ ...draft, viewport: { ...draft.viewport, showHumanScale } }))
        }
      />
      <div className={`dim-field${viewport.showHumanScale ? "" : " is-disabled"}`}>
        <div className="dim-field__row">
          <label htmlFor="human-height">Estatura de referencia</label>
          <span className="value-readout">{formatLengthCm(viewport.humanHeightCm, units)}</span>
        </div>
        <input
          id="human-height"
          className="range"
          type="range"
          min={100}
          max={230}
          step={1}
          disabled={!viewport.showHumanScale}
          value={viewport.humanHeightCm}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              viewport: { ...draft.viewport, humanHeightCm: Number(event.target.value) },
            }))
          }
        />
      </div>
    </div>
  );
}

function IssuesList({ validation }: { validation: ValidationResult }) {
  if (validation.issues.length === 0) {
    return (
      <p className="issues-empty" role="status">
        Todo correcto: la configuración es válida y puede añadirse al carrito.
      </p>
    );
  }
  return <IssueList issues={validation.issues} />;
}

function ReviewSection({
  catalog,
  config,
  archetype,
  validation,
  onChange,
  onGoToStep,
}: Pick<ControlsProps, "catalog" | "config" | "validation" | "onChange"> & {
  archetype: ArchetypeSpec;
  onGoToStep: (index: number) => void;
}) {
  const { dimensions, interior } = config;
  const statuses = getStepStatuses(validation);
  const primary = findMaterial(catalog, config.materials.primaryId);
  const secondary = findMaterial(catalog, config.materials.secondaryId);
  const hardware = catalog.hardware.find((item) => item.id === config.materials.hardwareId);
  const backMaterial = findMaterial(catalog, config.backPanel.materialId);
  const backThickness = config.backPanel.enabled
    ? config.backPanel.thicknessMode === "same"
      ? primary?.thicknessMm ?? 18
      : config.backPanel.thicknessMm
    : 0;
  const stepCount = WIZARD_STEPS.length;

  return (
    <div className="stack">
      <dl className="quick-facts">
        <div>
          <dt>Arquetipo</dt>
          <dd>{archetype.label}</dd>
        </div>
        <div>
          <dt>Medidas</dt>
          <dd>
            {formatLengthCm(dimensions.widthCm, config.units)} ×{" "}
            {formatLengthCm(dimensions.depthCm, config.units)} ×{" "}
            {formatLengthCm(dimensions.heightLeftCm, config.units)}
            {dimensions.heightLeftCm !== dimensions.heightRightCm
              ? ` / ${formatLengthCm(dimensions.heightRightCm, config.units)}`
              : ""}
          </dd>
        </div>
        <div>
          <dt>Interior</dt>
          <dd>
            {interior.shelvesCount} repisas · {interior.verticalDivisionsPerShelf} div. vert./nivel ·{" "}
            {interior.drawersCount} filas de cajón
            {interior.drawersCount > 0
              ? ` × ${Math.max(1, interior.verticalDivisionsPerShelf + 1)} columna(s)`
              : ""}
          </dd>
        </div>
        <div>
          <dt>Puertas</dt>
          <dd>
            {(config.doors?.mode ?? "none") === "none"
              ? "No"
              : `Sí · por división ${
                  (config.doors?.mode ?? "none") === "horizontal" ? "horizontal" : "vertical"
                } · apertura ${
                  (
                    {
                      left: "izquierda",
                      right: "derecha",
                      up: "arriba",
                      down: "abajo",
                    } as const
                  )[config.doors?.opening ?? "left"]
                }`}
          </dd>
        </div>
        <div>
          <dt>Maletero</dt>
          <dd>
            {config.topCompartment.enabled
              ? `Sí (${formatLengthCm(config.topCompartment.heightCm, config.units)})`
              : "No"}
          </dd>
        </div>
        <div className="quick-facts__wide">
          <dt>Materiales</dt>
          <dd>
            {primary?.label ?? config.materials.primaryId} ·{" "}
            {secondary?.label ?? config.materials.secondaryId} ·{" "}
            {hardware?.label ?? config.materials.hardwareId}
          </dd>
        </div>
        <div className="quick-facts__wide">
          <dt>Respaldo</dt>
          <dd>
            {config.backPanel.enabled
              ? `Sí · ${backMaterial?.label ?? config.backPanel.materialId} · ${formatNumber(
                  backThickness,
                  2
                )} mm`
              : "No"}
          </dd>
        </div>
      </dl>

      <div className="review-steps" aria-label="Estado de los pasos">
        {WIZARD_STEPS.map((item, index) => {
          const status = statuses[item.id];
          const issues = getStepIssues(validation, item.id);
          return (
            <div key={item.id} className={`review-step review-step--${status}`}>
              <span className="review-step__num" aria-hidden="true">
                {index + 1}
              </span>
              <span className="review-step__title">{item.title}</span>
              <span className="review-step__status">
                {STATUS_LABEL[status]}
                {issues.length > 1 ? ` (${issues.length})` : ""}
              </span>
              {index < stepCount - 1 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => onGoToStep(index)}
                  aria-label={`Ir al paso ${index + 1}: ${item.title}`}
                >
                  Ir al paso
                </button>
              )}
            </div>
          );
        })}
      </div>

      <ViewSection config={config} onChange={onChange} />
      <div className="issues-block">
        <h3>Comprobaciones</h3>
        <IssuesList validation={validation} />
      </div>
      <p className="note">
        Pulsa <strong>Añadir al carrito</strong> en la barra inferior. El servidor recalcula el
        despiece, el peso y el precio con el catálogo de Odoo antes de crear la línea del pedido.
      </p>
    </div>
  );
}

export function Controls({ catalog, config, validation, onChange }: ControlsProps) {
  const mode = config.viewport.mode;
  const stepIndex = clamp(config.viewport.stepIndex, 0, WIZARD_STEPS.length - 1);
  const archetype =
    findArchetype(catalog, config.archetype, { includeInactive: true }) ??
    activeArchetypes(catalog)[0]!;
  const statuses = getStepStatuses(validation);

  const setStep = (index: number) => {
    const next = clamp(index, 0, WIZARD_STEPS.length - 1);
    onChange((draft) => ({ ...draft, viewport: { ...draft.viewport, stepIndex: next } }));
  };

  if (mode === "expert") {
    return (
      <div className="controls-body">
        <div className="expert-section">
          <SectionTitle kicker="01">Arquetipo</SectionTitle>
          <ArchetypeSection catalog={catalog} config={config} archetype={archetype} onChange={onChange} />
          <IssueList issues={getStepIssues(validation, "arquetipo")} step />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="02">Dimensiones</SectionTitle>
          <DimensionsSection config={config} archetype={archetype} onChange={onChange} />
          <IssueList issues={getStepIssues(validation, "dimensiones")} step />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="03">Maletero superior</SectionTitle>
          <TopCompartmentSection config={config} archetype={archetype} onChange={onChange} />
          <IssueList issues={getStepIssues(validation, "maletero")} step />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="04">Interior</SectionTitle>
          <InteriorSection
            config={config}
            catalog={catalog}
            archetype={archetype}
            onChange={onChange}
          />
          <IssueList issues={getStepIssues(validation, "interior")} step />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="05">Materiales y herrajes</SectionTitle>
          <MaterialsSection
            catalog={catalog}
            config={config}
            archetype={archetype}
            onChange={onChange}
          />
          <IssueList issues={getStepIssues(validation, "materiales")} step />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="06">Vista y comprobaciones</SectionTitle>
          <ViewSection config={config} onChange={onChange} />
          <div className="issues-block">
            <IssuesList validation={validation} />
          </div>
        </div>
      </div>
    );
  }

  const step = WIZARD_STEPS[stepIndex]!;
  const currentIssues = getStepIssues(validation, step.id);
  const blocked = stepIndex < WIZARD_STEPS.length - 1 && stepHasBlockingErrors(validation, step.id);

  return (
    <div className="controls-body">
      <nav className="step-dots" aria-label="Pasos del asistente">
        {WIZARD_STEPS.map((item, index) => {
          const status = statuses[item.id];
          return (
            <button
              key={item.id}
              type="button"
              className={`step-dot${index === stepIndex ? " step-dot--active" : ""}${
                index < stepIndex ? " step-dot--done" : ""
              } step-dot--${status}`}
              data-status={status}
              title={`${item.title}: ${STATUS_LABEL[status]}`}
              aria-current={index === stepIndex ? "step" : undefined}
              aria-label={`Paso ${index + 1}: ${item.title}`}
              onClick={() => setStep(index)}
            >
              {index + 1}
            </button>
          );
        })}
      </nav>
      <SectionTitle kicker={`Paso ${stepIndex + 1} de ${WIZARD_STEPS.length}`}>
        {step.title}
      </SectionTitle>
      <p className="section-hint">{step.hint}</p>
      <div className="wizard-step">
        {stepIndex === 0 && (
          <ArchetypeSection catalog={catalog} config={config} archetype={archetype} onChange={onChange} />
        )}
        {stepIndex === 1 && (
          <DimensionsSection config={config} archetype={archetype} onChange={onChange} />
        )}
        {stepIndex === 2 && (
          <TopCompartmentSection config={config} archetype={archetype} onChange={onChange} />
        )}
        {stepIndex === 3 && (
          <InteriorSection
            config={config}
            catalog={catalog}
            archetype={archetype}
            onChange={onChange}
          />
        )}
        {stepIndex === 4 && (
          <MaterialsSection
            catalog={catalog}
            config={config}
            archetype={archetype}
            onChange={onChange}
          />
        )}
        {stepIndex === 5 && (
          <ReviewSection
            catalog={catalog}
            config={config}
            archetype={archetype}
            validation={validation}
            onChange={onChange}
            onGoToStep={setStep}
          />
        )}
        {stepIndex < 5 && currentIssues.length > 0 && (
          <div className="step-issues-block">
            <IssueList issues={currentIssues} step />
          </div>
        )}
      </div>
      <div className="wizard-nav">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => setStep(stepIndex - 1)}
          disabled={stepIndex === 0}
        >
          ← Anterior
        </button>
        {stepIndex < WIZARD_STEPS.length - 1 ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setStep(stepIndex + 1)}
            disabled={blocked}
            title={blocked ? "Corrige los errores de este paso para continuar" : undefined}
          >
            Siguiente →
          </button>
        ) : (
          <span className="wizard-nav__done">Revisa y añade al carrito</span>
        )}
      </div>
    </div>
  );
}
