import type { ReactNode } from "react";
import {
  activeArchetypes,
  applyArchetypeDefaults,
  findArchetype,
  findFurnitureTypeSeed,
  findMaterial,
  getStepIndex,
  getStepIssues,
  getStepStatuses,
  getUnassignedStepIssues,
  getWizardStepId,
  getWizardSteps,
  listArchetypes,
  listArchetypesForType,
  listFurnitureTypes,
  stepHasBlockingErrors,
  type ArchetypeSpec,
  type Catalog,
  type ConfiguratorState,
  type MaterialListSummary,
  type ResolvedMenuStep,
  type ValidationIssue,
  type ValidationResult,
  type WizardStepStatus,
} from "../core";
import { FieldRenderer, IssueList, type ControlsOnChange } from "./Fields";
import { MaterialSummary } from "./MaterialSummary";
import { formatLengthCm, formatNumber } from "./format";

interface ControlsProps {
  catalog: Catalog;
  config: ConfiguratorState;
  validation: ValidationResult;
  materialSummary: MaterialListSummary | null;
  detailedMaterials: boolean;
  onChange: ControlsOnChange;
  onChangeType?: () => void;
  onChangeModel?: () => void;
}

const STATUS_LABEL: Record<WizardStepStatus, string> = {
  ok: "Correcto",
  warning: "Aviso",
  error: "Error",
};

function SectionTitle({ children, kicker }: { children: ReactNode; kicker?: string }) {
  return (
    <header className="section-title">
      {kicker && <span className="kicker">{kicker}</span>}
      <h2>{children}</h2>
    </header>
  );
}

function ArchetypeSection({
  catalog,
  config,
  archetype,
  onChange,
  onChangeType,
  onChangeModel,
}: {
  catalog: Catalog;
  config: ConfiguratorState;
  archetype: ArchetypeSpec;
  onChange: ControlsOnChange;
  onChangeType?: () => void;
  onChangeModel?: () => void;
}) {
  const typeInfo =
    listFurnitureTypes(catalog).find((type) => type.code === config.type) ??
    findFurnitureTypeSeed(config.type);
  const typeArchetypes = listArchetypesForType(catalog, config.type);
  const available =
    typeArchetypes.length > 0
      ? typeArchetypes
      : listArchetypes(catalog).filter((item) => item.typeCode === config.type);
  const limitedTypes = archetype.allowedMaterialTypeIds;
  const limitedColors = archetype.allowedColorIds;

  return (
    <div className="stack">
      <div className="archetype-step-head">
        <div>
          <span className="kicker">Tipo de mueble</span>
          <strong>{typeInfo?.label ?? config.type}</strong>
        </div>
        <div className="archetype-step-actions">
          {onChangeType && (
            <button type="button" className="btn btn--ghost btn--small" onClick={onChangeType}>
              Cambiar tipo
            </button>
          )}
          {onChangeModel && (
            <button type="button" className="btn btn--ghost btn--small" onClick={onChangeModel}>
              Cambiar modelo
            </button>
          )}
        </div>
      </div>
      <div
        className="choice-grid"
        role="radiogroup"
        aria-label={`Modelos de ${typeInfo?.label ?? config.type}`}
      >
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
                  onChange((draft) => applyArchetypeDefaults(draft, catalog, item.id))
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
                  {item.geometry === "flat_bench"
                    ? "Altura uniforme"
                    : item.geometry === "sloped_cabinet"
                      ? "Cubierta inclinada"
                      : `${typeInfo?.label ?? "Módulo"} configurable`}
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
          : archetype.geometry === "flat_bench"
            ? "El banco mantiene la misma altura en ambos lados; el interior puede llevar repisas o cajones."
            : "Configura las medidas, los módulos interiores, las puertas y los materiales; la geometría y el despiece se recalculan en tiempo real."}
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

function ViewSection({ config, onChange }: Pick<ControlsProps, "config" | "onChange">) {
  const { viewport, units } = config;
  return (
    <div className="stack">
      <label className="toggle-field">
        <span className="toggle-field__text">
          <span className="toggle-field__label">Mostrar cotas</span>
          <span className="field-hint">Ancho, fondo y alturas sobre la escena 3D</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={viewport.showDimensions}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              viewport: { ...draft.viewport, showDimensions: event.target.checked },
            }))
          }
        />
      </label>
      <label className="toggle-field">
        <span className="toggle-field__text">
          <span className="toggle-field__label">Silueta humana de referencia</span>
          <span className="field-hint">Figura de escala junto al mueble</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={viewport.showHumanScale}
          onChange={(event) =>
            onChange((draft) => ({
              ...draft,
              viewport: { ...draft.viewport, showHumanScale: event.target.checked },
            }))
          }
        />
      </label>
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
  materialSummary,
  detailedMaterials,
  steps,
  onChange,
  onGoToStep,
}: Pick<
  ControlsProps,
  "catalog" | "config" | "validation" | "onChange" | "materialSummary" | "detailedMaterials"
> & {
  archetype: ArchetypeSpec;
  steps: readonly ResolvedMenuStep[];
  onGoToStep: (stepId: string) => void;
}) {
  const { dimensions, params } = config;
  const { interior } = params;
  const statuses = getStepStatuses(validation, steps);
  const primary = findMaterial(catalog, config.materials.primaryId);
  const secondary = findMaterial(catalog, config.materials.secondaryId);
  const hardware = catalog.hardware.find((item) => item.id === config.materials.hardwareId);
  const backMaterial = findMaterial(catalog, config.params.backPanel.materialId);
  const backThickness = config.params.backPanel.enabled
    ? config.params.backPanel.thicknessMode === "same"
      ? primary?.thicknessMm ?? 18
      : config.params.backPanel.thicknessMm
    : 0;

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
            {formatLengthCm(dimensions.widthCm, config.units)} ·{" "}
            {formatLengthCm(dimensions.depthCm, config.units)} ·{" "}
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
              ? ` · ${Math.max(1, interior.verticalDivisionsPerShelf + 1)} columna(s)`
              : ""}
          </dd>
        </div>
        <div>
          <dt>Puertas</dt>
          <dd>
            {(config.params.doors?.mode ?? "none") === "none"
              ? "No"
              : `Sí · por división ${
                  (config.params.doors?.mode ?? "none") === "horizontal" ? "horizontal" : "vertical"
                } · apertura ${
                  (
                    {
                      left: "izquierda",
                      right: "derecha",
                      up: "arriba",
                      down: "abajo",
                    } as const
                  )[config.params.doors?.opening ?? "left"]
                }`}
          </dd>
        </div>
        <div>
          <dt>Maletero</dt>
          <dd>
            {config.params.topCompartment.enabled
              ? `Sí (${formatLengthCm(config.params.topCompartment.heightCm, config.units)})`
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
            {config.params.backPanel.enabled
              ? `Sí · ${backMaterial?.label ?? config.params.backPanel.materialId} · ${formatNumber(
                  backThickness,
                  2
                )} mm`
              : "No"}
          </dd>
        </div>
      </dl>

      {materialSummary && (
        <MaterialSummary
          summary={materialSummary}
          units={config.units}
          detailed={detailedMaterials}
        />
      )}

      <div className="review-steps" aria-label="Estado de los pasos">
        {steps.map((item, index) => {
          const status = statuses[item.id] ?? "ok";
          const issues = getStepIssues(validation, item.id, steps);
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
              {index < steps.length - 1 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => onGoToStep(item.id)}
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

function StepFields({
  step,
  stepIssues,
  catalog,
  config,
  archetype,
  onChange,
}: {
  step: ResolvedMenuStep;
  stepIssues: readonly ValidationIssue[];
  catalog: Catalog;
  config: ConfiguratorState;
  archetype: ArchetypeSpec;
  onChange: ControlsOnChange;
}) {
  return (
    <div className="stack dynamic-fields">
      {step.fields.map((field) => (
        <FieldRenderer
          key={field.key}
          field={field}
          config={config}
          catalog={catalog}
          archetype={archetype}
          issues={stepIssues}
          onChange={onChange}
        />
      ))}
      <IssueList issues={getUnassignedStepIssues(step, stepIssues)} step />
      {step.note && <p className="note">{step.note}</p>}
    </div>
  );
}

function StepContent({
  step,
  steps,
  stepIssues,
  validation,
  catalog,
  config,
  archetype,
  materialSummary,
  detailedMaterials,
  onChange,
  onGoToStep,
  onChangeType,
  onChangeModel,
}: {
  step: ResolvedMenuStep;
  steps: readonly ResolvedMenuStep[];
  stepIssues: readonly ValidationIssue[];
  validation: ValidationResult;
  catalog: Catalog;
  config: ConfiguratorState;
  archetype: ArchetypeSpec;
  materialSummary: MaterialListSummary | null;
  detailedMaterials: boolean;
  onChange: ControlsOnChange;
  onGoToStep: (stepId: string) => void;
  onChangeType?: () => void;
  onChangeModel?: () => void;
}) {
  if (step.presentation === "archetype") {
    return (
      <div className="stack">
        <ArchetypeSection
          catalog={catalog}
          config={config}
          archetype={archetype}
          onChange={onChange}
          onChangeType={onChangeType}
          onChangeModel={onChangeModel}
        />
        <IssueList issues={stepIssues} step />
        {step.note && <p className="note">{step.note}</p>}
      </div>
    );
  }
  if (step.presentation === "summary") {
    return (
      <ReviewSection
        catalog={catalog}
        config={config}
        archetype={archetype}
        validation={validation}
        materialSummary={materialSummary}
        detailedMaterials={detailedMaterials}
        steps={steps}
        onChange={onChange}
        onGoToStep={onGoToStep}
      />
    );
  }
  return (
    <StepFields
      step={step}
      stepIssues={stepIssues}
      catalog={catalog}
      config={config}
      archetype={archetype}
      onChange={onChange}
    />
  );
}

export function Controls({
  catalog,
  config,
  validation,
  materialSummary,
  detailedMaterials,
  onChange,
  onChangeType,
  onChangeModel,
}: ControlsProps) {
  const mode = config.viewport.mode;
  const steps = getWizardSteps(config, { catalog });
  const archetype =
    findArchetype(catalog, config.archetype, { includeInactive: true }) ??
    activeArchetypes(catalog)[0]!;
  const statuses = getStepStatuses(validation, steps);

  const setStepId = (stepId: string) => {
    onChange((draft) => ({ ...draft, viewport: { ...draft.viewport, stepId } }));
  };

  if (steps.length === 0) {
    return (
      <div className="controls-body">
        <div className="expert-section">
          <SectionTitle kicker="Menú">Sin pasos visibles</SectionTitle>
          <p className="note">
            El tipo de mueble {config.type} no tiene pasos visibles con la configuración actual.
          </p>
        </div>
      </div>
    );
  }

  if (mode === "expert") {
    return (
      <div className="controls-body">
        {steps.map((step, index) => {
          const stepIssues = getStepIssues(validation, step.id, steps);
          return (
            <section
              className="expert-section"
              key={step.id}
              data-step-id={step.id}
            >
              <SectionTitle kicker={String(index + 1).padStart(2, "0")}>{step.title}</SectionTitle>
              {step.hint && <p className="section-hint">{step.hint}</p>}
              <StepContent
                step={step}
                steps={steps}
                stepIssues={stepIssues}
                validation={validation}
                catalog={catalog}
                config={config}
                archetype={archetype}
                materialSummary={materialSummary}
                detailedMaterials={detailedMaterials}
                onChange={onChange}
                onGoToStep={setStepId}
                onChangeType={onChangeType}
                onChangeModel={onChangeModel}
              />
            </section>
          );
        })}
      </div>
    );
  }

  const currentStepId = getWizardStepId(steps, config.viewport.stepId);
  const currentIndex = getStepIndex(steps, currentStepId);
  const step = steps[currentIndex]!;
  const stepIssues = getStepIssues(validation, step.id, steps);
  const isLast = currentIndex === steps.length - 1;
  const blocked = !isLast && stepHasBlockingErrors(validation, step.id, steps);

  return (
    <div className="controls-body">
      <nav className="step-dots" aria-label="Pasos del asistente">
        {steps.map((item, index) => {
          const status = statuses[item.id] ?? "ok";
          return (
            <button
              key={item.id}
              type="button"
              className={`step-dot${index === currentIndex ? " step-dot--active" : ""}${
                index < currentIndex ? " step-dot--done" : ""
              } step-dot--${status}`}
              data-status={status}
              data-step-id={item.id}
              title={`${item.title}: ${STATUS_LABEL[status]}`}
              aria-current={index === currentIndex ? "step" : undefined}
              aria-label={`Paso ${index + 1}: ${item.title}`}
              onClick={() => setStepId(item.id)}
            >
              {index + 1}
            </button>
          );
        })}
      </nav>
      <SectionTitle kicker={`Paso ${currentIndex + 1} de ${steps.length}`}>
        {step.title}
      </SectionTitle>
      <p className="section-hint">{step.hint}</p>
      <div className="wizard-step" data-current-step={step.id}>
        <StepContent
          step={step}
          steps={steps}
          stepIssues={stepIssues}
          validation={validation}
          catalog={catalog}
          config={config}
          archetype={archetype}
          materialSummary={materialSummary}
          detailedMaterials={detailedMaterials}
          onChange={onChange}
          onGoToStep={setStepId}
          onChangeType={onChangeType}
          onChangeModel={onChangeModel}
        />
      </div>
      <div className="wizard-nav">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => setStepId(steps[currentIndex - 1]!.id)}
          disabled={currentIndex === 0}
        >
          ← Anterior
        </button>
        {!isLast ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setStepId(steps[currentIndex + 1]!.id)}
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
