import { useMemo, useState } from "react";
import {
  FURNITURE_TYPE_CATALOG_SEED,
  getDeclaredMenuSteps,
  listArchetypesForType,
  listFurnitureTypes,
  type ArchetypeSpec,
  type Catalog,
} from "../core";
import { formatMoney, formatNumber } from "./format";
import { useConfiguratorStore } from "./store";

function formatArchetypeDimensions(archetype: ArchetypeSpec): string {
  const { defaults } = archetype;
  const base = `${formatNumber(defaults.widthCm)} × ${formatNumber(
    defaults.depthCm
  )} × ${formatNumber(defaults.heightLeftCm)}`;
  return Math.abs(defaults.heightLeftCm - defaults.heightRightCm) > 0.01
    ? `${base} / ${formatNumber(defaults.heightRightCm)} cm`
    : `${base} cm`;
}

export function TypeModelSelector() {
  const catalog = useConfiguratorStore((state) => state.catalog);
  const selection = useConfiguratorStore((state) => state.selection);
  const selectType = useConfiguratorStore((state) => state.selectType);
  const selectModel = useConfiguratorStore((state) => state.selectModel);
  const customizeType = useConfiguratorStore((state) => state.customizeType);
  const showTypeSelection = useConfiguratorStore((state) => state.showTypeSelection);
  const [category, setCategory] = useState("Todos");

  const types = useMemo(() => (catalog ? listFurnitureTypes(catalog) : []), [catalog]);
  const prices = useMemo(() => {
    const map = new Map<string, number | null>();
    if (!catalog) return map;
    for (const archetype of catalog.archetypes) {
      if (archetype.active !== false) {
        map.set(archetype.id, archetype.referencePriceCents ?? null);
      }
    }
    return map;
  }, [catalog]);

  if (!catalog) return null;

  if (selection?.kind === "model") {
    const type = types.find((item) => item.code === selection.typeCode);
    if (!type) {
      return (
        <main className="selection-screen">
          <section className="card selection-panel">
            <span className="kicker">Selección</span>
            <h1>Tipo no disponible</h1>
            <p className="note">El tipo solicitado no tiene arquetipos activos.</p>
            <button type="button" className="btn btn--primary" onClick={showTypeSelection}>
              Elegir otro tipo
            </button>
          </section>
        </main>
      );
    }
    const archetypes = listArchetypesForType(catalog, type.code);
    const stepCount = getDeclaredMenuSteps(type.code).length;
    return (
      <main className="selection-screen selection-screen--model">
        <section className="card selection-panel" aria-label="Modelos del tipo">
          <button type="button" className="back-link" onClick={showTypeSelection}>
            ← Cambiar tipo
          </button>
          <div className="type-intro">
            <span className="type-intro__icon" aria-hidden="true">
              {type.icon}
            </span>
            <div>
              <span className="kicker">Paso 2 de 2 · Modelo</span>
              <h1>{type.label}</h1>
              <p>{type.longDescription}</p>
            </div>
          </div>
          <div className="cap-list" aria-label="Capacidades del tipo">
            {type.capabilities.map((capability) => (
              <span className="cap-tag" key={capability}>
                {capability}
              </span>
            ))}
          </div>
          <span className="kicker">Modelos disponibles</span>
          <div className="model-list">
            {archetypes.map((archetype) => {
              const price = prices.get(archetype.id);
              return (
                <button
                  key={archetype.id}
                  type="button"
                  className="model-card"
                  data-model-id={archetype.code}
                  onClick={() => selectModel(archetype.id)}
                >
                  <span className="model-card__thumb" aria-hidden="true">
                    {archetype.referenceImageDataUrl ? (
                      <img src={archetype.referenceImageDataUrl} alt="" />
                    ) : (
                      type.icon
                    )}
                  </span>
                  <span className="model-card__body">
                    <strong>{archetype.label}</strong>
                    <span className="model-card__desc">
                      {archetype.description || type.description}
                    </span>
                    <span className="model-card__dims">
                      {formatArchetypeDimensions(archetype)}
                      {archetype.geometry === "flat_bench" ? " · Altura uniforme" : ""}
                    </span>
                  </span>
                  <span className="model-card__price">
                    <strong>{price == null ? "—" : formatMoney(price, catalog.currency)}</strong>
                    <span>desde · sin impuestos</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="custom-card"
            data-action="customize-type"
            onClick={() => customizeType(type.code)}
          >
            <strong aria-hidden="true">+</strong>
            <span>
              <strong>Personalizar desde cero</strong>
              <span>Parte de una configuración válida del tipo y ajusta cada opción.</span>
            </span>
          </button>
        </section>

        <aside className="card selection-inspector" aria-label="Información del tipo">
          <span className="kicker">Sobre este tipo</span>
          <h2>{type.label}</h2>
          <p className="note">{type.longDescription}</p>
          <div className="stats-grid">
            <div className="stat-box">
              <span>Modelos</span>
              <strong>{archetypes.length}</strong>
            </div>
            <div className="stat-box">
              <span>Pasos del menú</span>
              <strong>{stepCount}</strong>
            </div>
          </div>
          <div className="selection-inspector__section">
            <h3>Qué podrás configurar</h3>
            <div className="cap-list">
              {type.capabilities.map((capability) => (
                <span className="cap-tag" key={capability}>
                  {capability}
                </span>
              ))}
            </div>
          </div>
          <p className="note">
            Al elegir un modelo se cargan sus valores recomendados y límites. El menú de pasos se
            genera con el esquema de <strong>{type.label}</strong>.
          </p>
        </aside>
      </main>
    );
  }

  const categories = [
    "Todos",
    ...Array.from(new Set(types.map((type) => type.category))),
  ];
  const filtered =
    category === "Todos" ? types : types.filter((type) => type.category === category);
  const totalModels = types.reduce((sum, type) => sum + type.activeArchetypeCount, 0);

  return (
    <main className="selection-screen">
      <section className="card selection-panel" aria-label="Tipos de mueble">
        <span className="kicker">Paso 1 de 2 · Selección</span>
        <h1>Tipo de mueble</h1>
        <p className="note">
          Elige la familia del mueble. El asistente y las opciones se adaptan automáticamente a su
          tipo.
        </p>
        <div className="category-chips" role="group" aria-label="Filtrar por categoría">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${category === item ? " chip--active" : ""}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="type-grid">
          {filtered.map((type) => (
            <button
              key={type.code}
              type="button"
              className="type-card"
              data-type-code={type.code}
              onClick={() => selectType(type.code)}
            >
              <span className="type-card__top">
                <span className="type-card__icon" aria-hidden="true">
                  {type.icon}
                </span>
                <strong>{type.label}</strong>
              </span>
              <span className="type-card__desc">{type.description}</span>
              <span className="type-card__foot">
                <span>
                  {type.activeArchetypeCount} modelo{type.activeArchetypeCount === 1 ? "" : "s"} →
                </span>
                <span>{type.category}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <aside className="card selection-inspector" aria-label="Resumen de selección">
        <span className="kicker">Configurador</span>
        <h2>Un configurador, todos tus muebles</h2>
        <p className="note">
          Cada tipo define sus pasos, campos y validaciones; cada modelo aporta medidas, materiales y
          precio de referencia.
        </p>
        <div className="stats-grid">
          <div className="stat-box">
            <span>Tipos disponibles</span>
            <strong>{types.length}</strong>
          </div>
          <div className="stat-box">
            <span>Modelos activos</span>
            <strong>{totalModels}</strong>
          </div>
        </div>
        <ol className="selection-steps">
          <li>
            <strong>Elige el tipo</strong>
            <span>{Object.keys(FURNITURE_TYPE_CATALOG_SEED).length} tipos previstos en el catálogo.</span>
          </li>
          <li>
            <strong>Elige el modelo base</strong>
            <span>Presets con medidas, precio e imagen de referencia.</span>
          </li>
          <li>
            <strong>Personaliza</strong>
            <span>Los pasos y opciones cambian según el tipo de mueble.</span>
          </li>
          <li>
            <strong>Revisa y añade</strong>
            <span>Precio, peso y validaciones en tiempo real.</span>
          </li>
        </ol>
      </aside>
    </main>
  );
}
