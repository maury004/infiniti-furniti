import { useRef, useState } from "react";
import type { Catalog, ConfiguratorState, MaterialListSummary, PublicQuote } from "../core";
import { formatKg, formatMoney } from "./format";
import { MaterialSummary } from "./MaterialSummary";

type QuoteStatus = "idle" | "loading" | "ready" | "error";

interface InspectorProps {
  catalog: Catalog;
  config: ConfiguratorState;
  quote: PublicQuote | null;
  quoteStatus: QuoteStatus;
  quoteError: string | null;
  materialSummary: MaterialListSummary | null;
  detailedMaterials: boolean;
  showProjectTools: boolean;
  onImport: (raw: unknown) => boolean;
  onExport: () => string;
}

export function Inspector({
  catalog,
  config,
  quote,
  quoteStatus,
  quoteError,
  materialSummary,
  detailedMaterials,
  showProjectTools,
  onImport,
  onExport,
}: InspectorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const currency = quote?.currency ?? catalog.currency;
  const calculating = quoteStatus === "loading" || (!quote && quoteStatus !== "error");

  const handleExport = () => {
    const json = onExport();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `infiniti-configuracion-${config.archetype}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setImportMessage(null);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const candidate =
        parsed && typeof parsed === "object" && "state" in parsed && (parsed as { state?: unknown }).state
          ? (parsed as { state: unknown }).state
          : parsed;
      const ok = onImport(candidate);
      setImportMessage(
        ok
          ? "JSON importado y validado."
          : "El JSON no cumple el esquema o tiene errores bloqueantes; no se ha aplicado."
      );
    } catch {
      setImportMessage("No se pudo leer el archivo: el JSON no es válido.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="inspector-stack">
      <section className="card summary-card" aria-labelledby="summary-title">
        <header className="card-head">
          <h2 id="summary-title">Resumen del mueble</h2>
          <span className="pill">{catalog.version}</span>
        </header>
        <div className="summary-price" aria-live="polite">
          {calculating ? (
            <strong className="summary-price__loading">Calculando precio…</strong>
          ) : quote ? (
            <strong>{formatMoney(quote.totalCents, currency)}</strong>
          ) : (
            <strong>—</strong>
          )}
          <span>sin impuestos</span>
        </div>
        <dl className="stat-grid">
          <div>
            <dt>Peso estimado</dt>
            <dd>{quote ? formatKg(quote.weightKg) : "-"}</dd>
          </div>
          <div>
            <dt>Cajones</dt>
            <dd>{config.params.interior.drawersCount}</dd>
          </div>
        </dl>
        {materialSummary && (
          <MaterialSummary
            summary={materialSummary}
            units={config.units}
            detailed={detailedMaterials}
          />
        )}
        <p className="fineprint">
          El precio final incluye tableros, cantos, herrajes, armado y acabados.
        </p>
        {quoteError && (
          <p className="issue issue--error" role="alert">
            <span className="issue__badge">Error</span>
            <span>{quoteError}</span>
          </p>
        )}
        {quote?.warnings?.map((warning) => (
          <p className="issue issue--warning" key={warning}>
            <span className="issue__badge">Aviso</span>
            <span>{warning}</span>
          </p>
        ))}
        <p className="fineprint">
          Impuestos, envío y precio definitivo se calculan en Odoo al añadir al carrito y finalizar el
          pedido.
        </p>
      </section>

      {showProjectTools && (
        <section className="card" aria-labelledby="project-title">
          <header className="card-head">
            <h2 id="project-title">Proyecto</h2>
          </header>
          <div className="project-actions">
            <button type="button" className="btn btn--ghost" onClick={handleExport}>
              Exportar JSON
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
              Importar JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Importar configuración en JSON"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
          </div>
          {importMessage && (
            <p className="fineprint" role="status">
              {importMessage}
            </p>
          )}
          <p className="fineprint">
            El JSON exportado usa el esquema versionado v{config.schemaVersion} y no contiene precios.
          </p>
        </section>
      )}
    </div>
  );
}
