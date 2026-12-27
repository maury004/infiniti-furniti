import { useEffect } from "react";
import { ConfiguratorWorkspace } from "./ConfiguratorWorkspace";
import { useConfiguratorStore } from "./store";

function Topbar() {
  const catalog = useConfiguratorStore((state) => state.catalog);
  const config = useConfiguratorStore((state) => state.config);
  const update = useConfiguratorStore((state) => state.update);
  const resetConfiguration = useConfiguratorStore((state) => state.resetConfiguration);
  const archetypeMode = useConfiguratorStore((state) => state.archetypeMode);

  return (
    <header className="topbar">
      <div className="topbar__web">
        <a className="brand" href="/" aria-label="Infiniti Furniti - Inicio">
          <img
            className="brand__logo"
            src="/web/image/website/1/logo/256x64"
            alt="Infiniti Furniti"
            onError={(event) => {
              event.currentTarget.style.display = "none";
              const fallback = event.currentTarget.nextElementSibling as HTMLElement | null;
              if (fallback) fallback.style.display = "inline";
            }}
          />
          <span className="brand__fallback">Infiniti Furniti</span>
        </a>
        <nav className="topbar__site-links" aria-label="Sitio web Infiniti Furniti">
          <a href="/">Inicio</a>
          <a href="/fabrica">Fábrica</a>
          <a href="/muebles-a-medida">Muebles a medida</a>
          <a href="/shop">Tienda</a>
          <a href="/guias">Guías</a>
          <a href="/contacto">Contacto</a>
        </nav>
        <a className="btn btn--primary topbar__cta" href="/configurador/">
          Configurar mi mueble
        </a>
      </div>

      {catalog && config && (
        <div className="topbar__controls topbar__toolbar">
          {archetypeMode && <span className="pill">Modo arquetipo</span>}
          <span className="topbar__catalog" title="Versión del catálogo servida por el BFF desde Odoo">
            Catálogo {catalog.version} · {catalog.currency}
          </span>
          <div className="topbar__toolbar-group">
            <div className="segmented" role="group" aria-label="Modo de edición">
              {(
                [
                  { id: "wizard", label: "Asistente" },
                  { id: "expert", label: "Experto" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`segmented__btn${config.viewport.mode === mode.id ? " segmented__btn--active" : ""}`}
                  aria-pressed={config.viewport.mode === mode.id}
                  onClick={() =>
                    update((draft) => ({
                      ...draft,
                      viewport: { ...draft.viewport, mode: mode.id },
                    }))
                  }
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <div className="segmented" role="group" aria-label="Unidades de medida">
              {(["cm", "mm"] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  className={`segmented__btn${config.units === unit ? " segmented__btn--active" : ""}`}
                  aria-pressed={config.units === unit}
                  onClick={() => update((draft) => ({ ...draft, units: unit }))}
                >
                  {unit}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--small topbar__reset"
              onClick={resetConfiguration}
            >
              Restablecer
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export function App() {
  const initialize = useConfiguratorStore((state) => state.initialize);
  const loadStatus = useConfiguratorStore((state) => state.loadStatus);
  const loadError = useConfiguratorStore((state) => state.loadError);
  const catalog = useConfiguratorStore((state) => state.catalog);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <div className="app">
      <Topbar />
      {loadStatus === "ready" && catalog ? (
        <ConfiguratorWorkspace />
      ) : loadStatus === "error" ? (
        <main className="screen-state" role="alert">
          <span className="kicker">Sin conexión con el catálogo</span>
          <h1>No se pudo cargar el configurador</h1>
          <p>{loadError ?? "El servidor no respondió."}</p>
          <p className="screen-state__hint">
            Comprueba que el BFF y Odoo estén disponibles; el catálogo se sirve desde Odoo a través de{" "}
            <code>/api/v1/catalog</code>.
          </p>
          <button type="button" className="btn btn--primary" onClick={() => void initialize()}>
            Reintentar
          </button>
        </main>
      ) : (
        <main className="screen-state" aria-live="polite" aria-busy="true">
          <span className="kicker">Cargando catálogo</span>
          <h1>Preparando el taller…</h1>
          <p>Consultando materiales, herrajes y moneda desde Odoo.</p>
          <div className="loader" aria-hidden="true" />
        </main>
      )}
    </div>
  );
}
