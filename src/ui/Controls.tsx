import { useEffect, useId, useState, type ReactNode } from "react";
import { listBoardSizes, type Catalog, type ConfiguratorState, type ValidationResult } from "../core";
import {
  ARCHETYPE_LABELS,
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

const WIZARD_STEPS = [
  { id: "arquetipo", title: "Arquetipo", hint: "Tipo de mueble a medida." },
  { id: "dimensiones", title: "Dimensiones", hint: "Ancho, fondo y alturas." },
  { id: "maletero", title: "Maletero", hint: "Compartimento superior." },
  { id: "interior", title: "Interior", hint: "Repisas, cajones y holguras." },
  { id: "materiales", title: "Materiales", hint: "Tableros y herrajes." },
  { id: "resumen", title: "Resumen", hint: "Vista y comprobaciones." },
] as const;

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
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="stepper-field">
      <div className="stepper-field__text">
        <span className="stepper-field__label">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      <div className="stepper" role="group" aria-label={label}>
        <button
          type="button"
          className="stepper__btn"
          onClick={() => onChange(clamp(value - 1, min, max))}
          disabled={value <= min}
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
          disabled={value >= max}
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
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-field">
      <span className="toggle-field__text">
        <span className="toggle-field__label">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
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

function ArchetypeSection({ config, onChange }: Pick<ControlsProps, "config" | "onChange">) {
  const setArchetype = (archetype: ConfiguratorState["archetype"]) => {
    onChange((draft) => {
      if (archetype === "custom_bench") {
        return {
          ...draft,
          archetype,
          dimensions: { ...draft.dimensions, heightRightCm: draft.dimensions.heightLeftCm },
        };
      }
      return { ...draft, archetype };
    });
  };

  return (
    <div className="stack">
      <div className="choice-grid" role="radiogroup" aria-label="Arquetipo de mueble">
        {(["under_stairs_cabinet", "custom_bench"] as const).map((id) => {
          const active = config.archetype === id;
          return (
            <label key={id} className={`choice-card${active ? " choice-card--active" : ""}`}>
              <input
                type="radio"
                name="archetype"
                value={id}
                checked={active}
                onChange={() => setArchetype(id)}
              />
              <span className="choice-card__icon" aria-hidden="true">
                {id === "under_stairs_cabinet" ? "◺" : "▭"}
              </span>
              <span className="choice-card__body">
                <strong>{ARCHETYPE_LABELS[id]}</strong>
                <span>
                  {id === "under_stairs_cabinet"
                    ? "Aprovecha la pendiente con cubierta inclinada y frente escalonado."
                    : "Mueble recto de altura uniforme para recibidor, cama o vestidor."}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="note">
        {config.archetype === "under_stairs_cabinet"
          ? "La cubierta sigue la pendiente entre la altura izquierda y la derecha. Los cajones se apilan bajo la zona más baja."
          : "El banco mantiene la misma altura en ambos lados; el interior puede llevar repisas o cajones."}
      </p>
    </div>
  );
}

function DimensionsSection({ config, onChange }: Pick<ControlsProps, "config" | "onChange">) {
  const { units, dimensions } = config;
  const isBench = config.archetype === "custom_bench";
  const setDimension = (key: keyof typeof dimensions, valueCm: number) => {
    onChange((draft) => {
      const nextDimensions = { ...draft.dimensions, [key]: valueCm };
      if (isBench && (key === "heightLeftCm" || key === "heightRightCm")) {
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
        minCm={40}
        maxCm={400}
        units={units}
        onChange={(value) => setDimension("widthCm", value)}
      />
      <DimensionField
        label="Fondo"
        valueCm={dimensions.depthCm}
        minCm={20}
        maxCm={100}
        units={units}
        onChange={(value) => setDimension("depthCm", value)}
      />
      {isBench ? (
        <DimensionField
          label="Alto"
          hint="Misma altura en ambos lados"
          valueCm={dimensions.heightLeftCm}
          minCm={30}
          maxCm={300}
          units={units}
          onChange={(value) => setDimension("heightLeftCm", value)}
        />
      ) : (
        <>
          <DimensionField
            label="Alto lado izquierdo"
            valueCm={dimensions.heightLeftCm}
            minCm={30}
            maxCm={300}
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
            minCm={30}
            maxCm={300}
            units={units}
            onChange={(value) => setDimension("heightRightCm", value)}
          />
        </>
      )}
      <p className="note">
        Medidas en {units === "cm" ? "centímetros" : "milímetros"}. La geometría interna trabaja en milímetros y los
        frentes de cajón respetan la zona más baja de la cubierta.
      </p>
    </div>
  );
}

function TopCompartmentSection({ config, onChange }: Pick<ControlsProps, "config" | "onChange">) {
  const { topCompartment, units } = config;
  const displayValue = cmToDisplay(topCompartment.heightCm, units);
  const min = cmToDisplay(15, units);
  const max = cmToDisplay(80, units);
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
          <span>{formatLengthCm(15, units)}</span>
          <span>{formatLengthCm(80, units)}</span>
        </div>
      </div>
      <p className="note">
        El maletero ocupa la parte alta de la cuña. Si se queda sin hueco útil para el cuerpo inferior, la validación lo
        marcará como error.
      </p>
    </div>
  );
}

function InteriorSection({ config, catalog, onChange }: Pick<ControlsProps, "config" | "catalog" | "onChange">) {
  const { interior, viewport } = config;
  const hardware = catalog.hardware.find((h) => h.id === config.materials.hardwareId);

  return (
    <div className="stack">
      <Stepper
        label="Repisas"
        hint="Balda horizontal en el cuerpo principal"
        value={interior.shelvesCount}
        min={0}
        max={12}
        onChange={(value) =>
          onChange((draft) => ({ ...draft, interior: { ...draft.interior, shelvesCount: value } }))
        }
      />
      <Stepper
        label="Cajones"
        hint={
          hardware
            ? `${interior.drawersCount} × ${hardware.label}`
            : "Un kit de herraje por cajón"
        }
        value={interior.drawersCount}
        min={0}
        max={8}
        onChange={(value) =>
          onChange((draft) => ({ ...draft, interior: { ...draft.interior, drawersCount: value } }))
        }
      />
      <div className="dim-field">
        <div className="dim-field__row">
          <label htmlFor="drawer-gap">Holgura entre frentes</label>
          <NumberInput
            id="drawer-gap"
            value={interior.drawerGapMm}
            min={0}
            max={50}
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
          min={0}
          max={20}
          step={0.5}
          value={clamp(interior.drawerGapMm, 0, 20)}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              interior: { ...draft.interior, drawerGapMm: Number(event.target.value) },
            }))
          }
        />
        <div className="dim-field__scale" aria-hidden="true">
          <span>0 mm</span>
          <span>Mínimo 3 mm</span>
          <span>20 mm</span>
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
      <p className="note">
        Cada cajón consume un kit de herraje y la holgura se descuenta del ancho del frente. La validación bloquea
        holguras inferiores a 3 mm o cajones que no caben bajo la cubierta.
      </p>
    </div>
  );
}

function MaterialsSection({
  catalog,
  config,
  onChange,
}: Pick<ControlsProps, "catalog" | "config" | "onChange">) {
  const { currency } = catalog;
  const primary = catalog.materials.find((m) => m.id === config.materials.primaryId);
  const secondary = catalog.materials.find((m) => m.id === config.materials.secondaryId);

  const renderMaterialGroup = (kind: "primaryId" | "secondaryId", legend: string, selectedId: string) => (
    <fieldset className="fieldset">
      <legend>{legend}</legend>
      <div className="material-list" role="radiogroup" aria-label={legend}>
        {catalog.materials.map((material) => {
          const active = selectedId === material.id;
          const hasTexture = material.hasTexture ?? Boolean(material.textureUrl);
          const typeLabel = material.typeLabel ?? material.type;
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
                aria-label={`Color ${colorHex}${hasTexture ? " con textura" : ""}`}
                title={`${colorHex}${hasTexture ? " · textura PBR" : ""}`}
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
                              `${size.label ? `${size.label} · ` : ""}${size.widthMm} × ${size.heightMm} mm${
                                size.lot ? ` (${size.lot})` : ""
                              }`
                          )
                          .join(" | ")}`}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <div className="stack">
      {renderMaterialGroup("primaryId", "Tablero principal (laterales, base, repisas)", config.materials.primaryId)}
      {renderMaterialGroup("secondaryId", "Tablero secundario (cubierta y frentes)", config.materials.secondaryId)}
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
                    {formatMoney(item.unitPriceCents, currency)} / kit · {formatNumber(item.weightKg, 2)} kg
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
  return (
    <ul className="issues" aria-live="polite">
      {validation.issues.map((issue, index) => (
        <li key={`${issue.code}-${issue.field ?? "general"}-${index}`} className={`issue issue--${issue.severity}`}>
          <span className="issue__badge">{issue.severity === "error" ? "Error" : "Aviso"}</span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}

function ReviewSection({
  config,
  validation,
  onChange,
}: Pick<ControlsProps, "config" | "validation" | "onChange">) {
  const { dimensions, interior } = config;
  return (
    <div className="stack">
      <dl className="quick-facts">
        <div>
          <dt>Arquetipo</dt>
          <dd>{ARCHETYPE_LABELS[config.archetype]}</dd>
        </div>
        <div>
          <dt>Medidas</dt>
          <dd>
            {formatLengthCm(dimensions.widthCm, config.units)} × {formatLengthCm(dimensions.depthCm, config.units)} ×{" "}
            {formatLengthCm(dimensions.heightLeftCm, config.units)}
            {dimensions.heightLeftCm !== dimensions.heightRightCm
              ? ` / ${formatLengthCm(dimensions.heightRightCm, config.units)}`
              : ""}
          </dd>
        </div>
        <div>
          <dt>Interior</dt>
          <dd>
            {interior.shelvesCount} repisas · {interior.drawersCount} cajones
          </dd>
        </div>
        <div>
          <dt>Maletero</dt>
          <dd>{config.topCompartment.enabled ? `Sí (${config.topCompartment.heightCm} cm)` : "No"}</dd>
        </div>
      </dl>
      <ViewSection config={config} onChange={onChange} />
      <div className="issues-block">
        <h3>Comprobaciones</h3>
        <IssuesList validation={validation} />
      </div>
      <p className="note">
        Pulsa <strong>Añadir al carrito</strong> en la barra inferior. El servidor recalcula el despiece, el peso y el
        precio con el catálogo de Odoo antes de crear la línea del pedido.
      </p>
    </div>
  );
}

export function Controls({ catalog, config, validation, onChange }: ControlsProps) {
  const mode = config.viewport.mode;
  const stepIndex = clamp(config.viewport.stepIndex, 0, WIZARD_STEPS.length - 1);

  const setStep = (index: number) => {
    const next = clamp(index, 0, WIZARD_STEPS.length - 1);
    onChange((draft) => ({ ...draft, viewport: { ...draft.viewport, stepIndex: next } }));
  };

  if (mode === "expert") {
    return (
      <div className="controls-body">
        <div className="expert-section">
          <SectionTitle kicker="01">Arquetipo</SectionTitle>
          <ArchetypeSection config={config} onChange={onChange} />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="02">Dimensiones</SectionTitle>
          <DimensionsSection config={config} onChange={onChange} />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="03">Maletero superior</SectionTitle>
          <TopCompartmentSection config={config} onChange={onChange} />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="04">Interior</SectionTitle>
          <InteriorSection config={config} catalog={catalog} onChange={onChange} />
        </div>
        <div className="expert-section">
          <SectionTitle kicker="05">Materiales y herrajes</SectionTitle>
          <MaterialsSection catalog={catalog} config={config} onChange={onChange} />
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

  const step = WIZARD_STEPS[stepIndex];
  return (
    <div className="controls-body">
      <nav className="step-dots" aria-label="Pasos del asistente">
        {WIZARD_STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`step-dot${index === stepIndex ? " step-dot--active" : ""}${
              index < stepIndex ? " step-dot--done" : ""
            }`}
            aria-current={index === stepIndex ? "step" : undefined}
            aria-label={`Paso ${index + 1}: ${item.title}`}
            onClick={() => setStep(index)}
          >
            {index + 1}
          </button>
        ))}
      </nav>
      <SectionTitle kicker={`Paso ${stepIndex + 1} de ${WIZARD_STEPS.length}`}>{step.title}</SectionTitle>
      <p className="section-hint">{step.hint}</p>
      <div className="wizard-step">
        {stepIndex === 0 && <ArchetypeSection config={config} onChange={onChange} />}
        {stepIndex === 1 && <DimensionsSection config={config} onChange={onChange} />}
        {stepIndex === 2 && <TopCompartmentSection config={config} onChange={onChange} />}
        {stepIndex === 3 && <InteriorSection config={config} catalog={catalog} onChange={onChange} />}
        {stepIndex === 4 && <MaterialsSection catalog={catalog} config={config} onChange={onChange} />}
        {stepIndex === 5 && (
          <ReviewSection config={config} validation={validation} onChange={onChange} />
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
          <button type="button" className="btn btn--primary" onClick={() => setStep(stepIndex + 1)}>
            Siguiente →
          </button>
        ) : (
          <span className="wizard-nav__done">Revisa y añade al carrito</span>
        )}
      </div>
    </div>
  );
}
