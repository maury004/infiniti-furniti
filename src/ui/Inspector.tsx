import { useRef, useState } from "react";
import type { Catalog, ConfiguratorState, validateConfig } from "../core";
import { CutPlan2D } from "./CutPlan2D";
import { formatKg, formatMoney, formatNumber, type Units } from "./format";

type CutPlan = Parameters<typeof CutPlan2D>[0]["cutPlan"];
type Bom = ReturnType<typeof import("../core").buildBom>;
type ValidationResult = ReturnType<typeof validateConfig>;

interface InspectorProps {
  catalog: Catalog;
  config: ConfiguratorState;
  bom: Bom;
  cutPlan: CutPlan;
  validation: ValidationResult;
  onImport: (raw: unknown) => boolean;
  onExport: () => string;
}

export function Inspector({
  catalog,
  config,
  bom,
  cutPlan,
  validation,
  onImport,
  onExport,
}: InspectorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const { totals } = bom;
  const currency = totals.currency;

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
          <h2 id="summary-title">Resumen de fabricación</h2>
          <span className="pill">{catalog.version}</span>
        </header>
        <div className="summary-price">
          <strong>{formatMoney(totals.totalCents, currency)}</strong>
          <span>sin impuestos</span>
        </div>
        <dl className="stat-grid">
          <div>
            <dt>Piezas</dt>
            <dd>{bom.panelCount}</dd>
          </div>
          <div>
            <dt>Superficie</dt>
            <dd>{formatNumber(bom.totalAreaM2, 2)} m²</dd>
          </div>
          <div>
            <dt>Peso estimado</dt>
            <dd>{formatKg(totals.weightKg)}</dd>
          </div>
          <div>
            <dt>Cajones</dt>
            <dd>{config.interior.drawersCount}</dd>
          </div>
        </dl>
        <table className="breakdown">
          <caption className="sr-only">Desglose de costes sin impuestos</caption>
          <tbody>
            <tr>
              <th scope="row">Tableros</th>
              <td>{formatMoney(totals.materialCostCents, currency)}</td>
            </tr>
            <tr>
              <th scope="row">Canto</th>
              <td>{formatMoney(totals.edgeBandingCostCents, currency)}</td>
            </tr>
            <tr>
              <th scope="row">Herrajes</th>
              <td>{formatMoney(totals.hardwareCostCents, currency)}</td>
            </tr>
            <tr>
              <th scope="row">Subtotal</th>
              <td>{formatMoney(totals.subtotalCents, currency)}</td>
            </tr>
            <tr>
              <th scope="row">Margen ({formatNumber(catalog.pricing.marginPct, 1)} %)</th>
              <td>{formatMoney(totals.marginCents, currency)}</td>
            </tr>
            <tr className="breakdown__total">
              <th scope="row">Total sin impuestos</th>
              <td>{formatMoney(totals.totalCents, currency)}</td>
            </tr>
          </tbody>
        </table>
        <p className="fineprint">
          Impuestos, envío y precio definitivo se calculan en Odoo al añadir al carrito y finalizar el pedido.
        </p>
      </section>

      {bom.hardware.length > 0 && (
        <section className="card" aria-labelledby="hardware-title">
          <header className="card-head">
            <h2 id="hardware-title">Herrajes</h2>
          </header>
          <ul className="hardware-list">
            {bom.hardware.map((line) => (
              <li key={line.hardwareId}>
                <span>
                  {line.qty} × {line.label}
                </span>
                <span>{formatMoney(line.totalCents, currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="cutplan-title">
        <header className="card-head">
          <h2 id="cutplan-title">Despiece y cortes</h2>
          <span className="pill pill--soft">
            {cutPlan.summary.sheetCount} {cutPlan.summary.sheetCount === 1 ? "tablero" : "tableros"}
          </span>
        </header>
        <CutPlan2D
          cutPlan={cutPlan}
          catalog={catalog}
          units={config.units as Units}
          pieces={bom.pieces}
        />
        {validation.warnings.length > 0 && (
          <p className="fineprint">
            {validation.warnings.length} aviso(s) de configuración; revisa el panel de controles.
          </p>
        )}
      </section>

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
    </div>
  );
}
