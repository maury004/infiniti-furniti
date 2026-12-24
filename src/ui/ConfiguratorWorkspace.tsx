import { lazy, Suspense, useMemo } from "react";
import {
  buildBom,
  optimizeFurnitureCuts,
  solveGeometry,
  validateConfig,
  type ConfiguratorState,
} from "../core";
import { archetypeLabel, formatLengthCm } from "./format";
import { CartBar } from "./CartBar";
import { Controls } from "./Controls";
import { Inspector } from "./Inspector";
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
  const dismissCartFeedback = useConfiguratorStore((state) => state.dismissCartFeedback);
  const cartStatus = useConfiguratorStore((state) => state.cartStatus);
  const cartError = useConfiguratorStore((state) => state.cartError);
  const cartResult = useConfiguratorStore((state) => state.cartResult);

  const derived = useMemo(() => {
    if (!catalog || !config) return null;
    const validation = validateConfig(config, catalog);
    const model = solveGeometry(config, catalog);
    const bom = buildBom(model, catalog, config);
    const cutPlan = optimizeFurnitureCuts(bom.pieces, {
      pricing: catalog.pricing,
      offcuts: catalog.offcuts,
      materials: catalog.materials,
    });
    return { validation, model, bom, cutPlan };
  }, [catalog, config]);

  if (!catalog || !config || !derived) return null;

  const { validation, model, bom, cutPlan } = derived;
  const units = config.units;
  const { dimensions } = config;

  return (
    <>
      <main className="workspace">
        <aside className="card controls-panel" aria-label="Parámetros del mueble">
          <Controls catalog={catalog} config={config} validation={validation} onChange={update} />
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
            <span className="stage-hint">Arrastra para orbitar · rueda o pinza para ampliar</span>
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
            bom={bom}
            cutPlan={cutPlan}
            validation={validation}
            onImport={(raw) => {
              if (!raw || typeof raw !== "object") return false;
              return setConfig(raw as ConfiguratorState);
            }}
            onExport={() => JSON.stringify(config, null, 2)}
          />
        </aside>
      </main>

      <CartBar
        config={config}
        bom={bom}
        validation={validation}
        cartStatus={cartStatus}
        cartError={cartError}
        cartResult={cartResult}
        onAddToCart={() => void addToCart()}
        onDismiss={dismissCartFeedback}
      />
    </>
  );
}
