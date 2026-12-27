import { lazy, Suspense, useMemo } from "react";
import {
  findFurnitureTypeSeed,
  listFurnitureTypes,
  solveGeometry,
  summarizeMaterials,
  validateConfig,
  type ConfiguratorState,
} from "../core";
import { archetypeLabel, formatLengthCm } from "./format";
import { CartBar } from "./CartBar";
import { Controls } from "./Controls";
import { Inspector } from "./Inspector";
import { TypeModelSelector } from "./TypeModelSelector";
import { useConfiguratorStore } from "./store";

const FurnitureScene = lazy(() =>
  import("../scene/FurnitureScene").then((module) => ({ default: module.FurnitureScene }))
);

export function ConfiguratorWorkspace() {
  const catalog = useConfiguratorStore((state) => state.catalog);
  const theme = useConfiguratorStore((state) => state.theme);
  const config = useConfiguratorStore((state) => state.config);
  const update = useConfiguratorStore((state) => state.update);
  const setConfig = useConfiguratorStore((state) => state.setConfig);
  const addToCart = useConfiguratorStore((state) => state.addToCart);
  const saveArchetype = useConfiguratorStore((state) => state.saveArchetype);
  const dismissCartFeedback = useConfiguratorStore((state) => state.dismissCartFeedback);
  const dismissSaveFeedback = useConfiguratorStore((state) => state.dismissSaveFeedback);
  const archetypeMode = useConfiguratorStore((state) => state.archetypeMode);
  const cartStatus = useConfiguratorStore((state) => state.cartStatus);
  const cartError = useConfiguratorStore((state) => state.cartError);
  const cartResult = useConfiguratorStore((state) => state.cartResult);
  const saveStatus = useConfiguratorStore((state) => state.saveStatus);
  const saveError = useConfiguratorStore((state) => state.saveError);
  const selection = useConfiguratorStore((state) => state.selection);
  const showModelSelection = useConfiguratorStore((state) => state.showModelSelection);
  const showTypeSelection = useConfiguratorStore((state) => state.showTypeSelection);
  const quote = useConfiguratorStore((state) => state.quote);
  const quoteStatus = useConfiguratorStore((state) => state.quoteStatus);
  const quoteError = useConfiguratorStore((state) => state.quoteError);

  const derived = useMemo(() => {
    if (!catalog || !config) return null;
    const validation = validateConfig(config, catalog);
    const model = solveGeometry(config, catalog);
    return { validation, model };
  }, [catalog, config]);
  const materialSummary = useMemo(() => {
    if (!catalog || !config || !derived) return null;
    return summarizeMaterials(derived.model, catalog, config);
  }, [catalog, config, derived]);

  if (!catalog) return null;
  if (selection) return <TypeModelSelector />;
  if (!config || !derived) return null;

  const { validation, model } = derived;
  const typeInfo =
    listFurnitureTypes(catalog).find((type) => type.code === config.type) ??
    findFurnitureTypeSeed(config.type);
  const units = config.units;
  const { dimensions } = config;

  return (
    <>
      <main className="workspace">
        <nav className="config-breadcrumb" aria-label="Tipo y modelo del mueble">
          <button type="button" onClick={showTypeSelection}>
            {typeInfo?.icon} {typeInfo?.label ?? config.type}
          </button>
          <span aria-hidden="true">?</span>
          <button type="button" onClick={() => showModelSelection(config.type)}>
            {archetypeLabel(catalog, config.archetype)}
          </button>
          <span className="config-breadcrumb__hint">Cambiar tipo o modelo</span>
        </nav>
        <aside className="card controls-panel" aria-label="Parámetros del mueble">
          <Controls
            catalog={catalog}
            config={config}
            validation={validation}
            materialSummary={materialSummary}
            detailedMaterials={archetypeMode}
            onChange={update}
            onChangeType={showTypeSelection}
            onChangeModel={() => showModelSelection(config.type)}
          />
        </aside>

        <section className="card stage-panel" aria-label="Vista 3D del mueble">
          <div className="stage-caption">
            <span className="kicker">Vista previa 3D</span>
            <strong>{archetypeLabel(catalog, config.archetype)}</strong>
            <span className="stage-caption__dims">
              {formatLengthCm(dimensions.widthCm, units)} × {formatLengthCm(dimensions.depthCm, units)} ×{" "}
              {formatLengthCm(dimensions.heightLeftCm, units)}
              {dimensions.heightLeftCm !== dimensions.heightRightCm
                ? ` / ${formatLengthCm(dimensions.heightRightCm, units)}`
                : ""}
            </span>
          </div>
          <Suspense
            fallback={
              <div className="stage-loading" role="status">
                Cargando visor 3D…
              </div>
            }
          >
            <FurnitureScene
              model={model}
              catalog={catalog}
              units={units}
              viewport={config.viewport}
              themeVersion={theme?.version ?? "fallback-odoo-19"}
            />
          </Suspense>
          <div className="stage-footer">
            <span className="stage-hint">
              {archetypeMode
                ? "Modo definición de arquetipo · arrastra para orbitar y pulsa Guardar arquetipo"
                : "Arrastra para orbitar · rueda o pinza para ampliar"}
            </span>
            {validation.errors.length > 0 && (
              <span className="stage-alert" role="status">
                {validation.errors[0]?.message}
              </span>
            )}
          </div>
        </section>

        <aside className="inspector" aria-label="Resumen, despiece y proyecto">
          <Inspector
            catalog={catalog}
            config={config}
            quote={quote}
            quoteStatus={quoteStatus}
            quoteError={quoteError}
            materialSummary={materialSummary}
            detailedMaterials={archetypeMode}
            showProjectTools={archetypeMode}
            onImport={(raw) => {
              if (!raw || typeof raw !== "object") return false;
              return setConfig(raw as ConfiguratorState);
            }}
            onExport={() => JSON.stringify(config, null, 2)}
          />
        </aside>
      </main>

      <CartBar
        mode={archetypeMode ? "archetype" : "client"}
        config={config}
        quote={quote}
        quoteStatus={quoteStatus}
        quoteError={quoteError}
        validation={validation}
        cartStatus={cartStatus}
        cartError={cartError}
        cartResult={cartResult}
        saveStatus={saveStatus}
        saveError={saveError}
        onAddToCart={() => void addToCart()}
        onSaveArchetype={() => void saveArchetype()}
        onDismiss={dismissCartFeedback}
        onDismissSave={dismissSaveFeedback}
      />
    </>
  );
}
