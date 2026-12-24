import type { Catalog, CutPiece, optimizeFurnitureCuts } from "../core";
import { formatNumber, type Units } from "./format";

type CutPlan = ReturnType<typeof optimizeFurnitureCuts>;
type EdgeKey = "top" | "bottom" | "left" | "right";

interface CutPlan2DProps {
  cutPlan: CutPlan;
  catalog: Catalog;
  units: Units;
  pieces: CutPiece[];
}

const EDGE_KEYS: EdgeKey[] = ["top", "bottom", "left", "right"];
const EDGE_LABELS: Record<EdgeKey, { short: string; full: string }> = {
  top: { short: "Sup", full: "Borde superior" },
  bottom: { short: "Inf", full: "Borde inferior" },
  left: { short: "Izq", full: "Borde izquierdo" },
  right: { short: "Der", full: "Borde derecho" },
};

const GRAIN_LABELS: Record<CutPiece["grain"], string> = {
  none: "—",
  horizontal: "Horizontal",
  vertical: "Vertical",
};

interface DemandRow {
  key: string;
  label: string;
  materialId: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  grain: CutPiece["grain"];
  edgeBandId?: string;
  edges: EdgeKey[];
  qty: number;
  unplacedQty: number;
}

function shortLabel(label: string, max = 22): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function mmLabel(mm: number, units: Units): string {
  if (units === "mm") return `${Math.round(mm)} mm`;
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(mm / 10)} cm`;
}

function areaLabel(areaMm2: number): string {
  return `${formatNumber(areaMm2 / 1_000_000, 2)} m²`;
}

function aggregateDemand(pieces: CutPiece[], cutPlan: CutPlan): DemandRow[] {
  const unplacedIds = new Set(cutPlan.unplaced.map((p) => p.id));
  const rows = new Map<string, DemandRow>();
  for (const piece of pieces) {
    const baseLabel = piece.label.replace(/\s+\d+$/, "");
    const edges = EDGE_KEYS.filter((key) => Boolean(piece.edgeBanding?.[key]));
    const key = [
      baseLabel,
      piece.materialId,
      piece.thicknessMm,
      piece.widthMm,
      piece.heightMm,
      piece.grain,
      piece.edgeBandId ?? "",
      edges.join(","),
    ].join("|");
    let row = rows.get(key);
    if (!row) {
      row = {
        key,
        label: baseLabel,
        materialId: piece.materialId,
        thicknessMm: piece.thicknessMm,
        widthMm: piece.widthMm,
        heightMm: piece.heightMm,
        grain: piece.grain,
        edgeBandId: piece.edgeBandId,
        edges,
        qty: 0,
        unplacedQty: 0,
      };
      rows.set(key, row);
    }
    row.qty += 1;
    if (unplacedIds.has(piece.id)) row.unplacedQty += 1;
  }
  return [...rows.values()].sort(
    (a, b) =>
      a.materialId.localeCompare(b.materialId) ||
      b.heightMm - a.heightMm ||
      b.widthMm - a.widthMm ||
      a.label.localeCompare(b.label) ||
      a.key.localeCompare(b.key)
  );
}

export function CutPlan2D({ cutPlan, catalog, units, pieces }: CutPlan2DProps) {
  const summary = cutPlan.summary;
  const demand = aggregateDemand(pieces, cutPlan);
  const materialLabel = (id: string) => catalog.materials.find((m) => m.id === id)?.label ?? id;
  const edgeBandLabel = (id: string | undefined) =>
    id ? catalog.edgeBands?.find((band) => band.id === id) : undefined;

  if (cutPlan.sheets.length === 0 && pieces.length === 0) {
    return (
      <p className="note">
        No hay tableros que mostrar. Añade piezas o revisa los errores de configuración.
      </p>
    );
  }

  return (
    <div className="cutplan">
      {cutPlan.sheets.length > 0 && (
        <p className="cutplan__summary">
          {summary.sheetCount} {summary.sheetCount === 1 ? "tablero" : "tableros"} (
          {summary.freshSheetCount} {summary.freshSheetCount === 1 ? "nuevo" : "nuevos"} ·{" "}
          {summary.remnantSheetCount} {summary.remnantSheetCount === 1 ? "retazo" : "retazos"}) ·{" "}
          {summary.utilizationPct.toFixed(1)} % aprovechamiento · desperdicio{" "}
          {areaLabel(summary.wasteAreaMm2)}
        </p>
      )}

      {cutPlan.sheets.length > 0 && (
        <div className="cutplan__sheets">
          {cutPlan.sheets.map((sheet, index) => {
            const material = catalog.materials.find((m) => m.id === sheet.materialId);
            const label = material?.label ?? sheet.materialId;
            const variantParts = [sheet.boardLabel, sheet.boardLot].filter(
              (part): part is string => Boolean(part)
            );
            const variantLabel = !sheet.isRemnant && variantParts.length > 0 ? variantParts.join(" · ") : "";
            const fontSize = Math.max(sheet.boardWidthMm, sheet.boardHeightMm) * 0.017;
            return (
              <figure className="sheet" key={sheet.boardId}>
                <figcaption className="sheet__caption">
                  <span className="sheet__title">
                    <strong>{sheet.isRemnant ? "Retazo" : `Tablero ${index + 1}`}</strong>{" "}
                    {label} · {sheet.thicknessMm} mm · {sheet.boardWidthMm} × {sheet.boardHeightMm}{" "}
                    mm
                    {variantLabel && <> · {variantLabel}</>}
                  </span>
                  <span className="sheet__util">{sheet.utilizationPct.toFixed(1)} %</span>
                </figcaption>
                <svg
                  className="sheet__svg"
                  viewBox={`0 0 ${sheet.boardWidthMm} ${sheet.boardHeightMm}`}
                  role="img"
                  aria-label={`Despiece sobre ${sheet.isRemnant ? "retazo" : "tablero"} de ${sheet.boardWidthMm} por ${sheet.boardHeightMm} milímetros${
                    variantLabel ? ` (${variantLabel})` : ""
                  }, ${sheet.placements.length} piezas`}
                  preserveAspectRatio="xMidYMid meet"
                >
                  <rect
                    className="sheet__board"
                    x={0}
                    y={0}
                    width={sheet.boardWidthMm}
                    height={sheet.boardHeightMm}
                    strokeWidth={2}
                    vectorEffect="non-scaling-stroke"
                  />
                  {sheet.leftoverRemnants.map((remnant, remIndex) => (
                    <rect
                      className="sheet__remnant"
                      key={`rem-${remIndex}`}
                      x={remnant.x}
                      y={remnant.y}
                      width={remnant.widthMm}
                      height={remnant.heightMm}
                      strokeWidth={1.5}
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {sheet.placements.map((placement) => {
                    const showText =
                      placement.widthMm > sheet.boardWidthMm * 0.11 &&
                      placement.heightMm > sheet.boardHeightMm * 0.035;
                    return (
                      <g key={placement.pieceId}>
                        <rect
                          className="sheet__piece"
                          x={placement.x}
                          y={placement.y}
                          width={placement.widthMm}
                          height={placement.heightMm}
                          strokeWidth={1.5}
                          vectorEffect="non-scaling-stroke"
                        />
                        <title>
                          {placement.label} · {mmLabel(placement.widthMm, units)} ×{" "}
                          {mmLabel(placement.heightMm, units)}
                          {placement.rotated ? " (girada)" : ""}
                        </title>
                        {showText && (
                          <text
                            className="sheet__piece-label"
                            x={placement.x + placement.widthMm / 2}
                            y={placement.y + placement.heightMm / 2 + fontSize * 0.35}
                            textAnchor="middle"
                            fontSize={fontSize}
                            pointerEvents="none"
                          >
                            {shortLabel(placement.label)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </figure>
            );
          })}
        </div>
      )}

      {cutPlan.unplaced.length > 0 && (
        <div className="cutplan__unplaced" role="alert">
          <strong>{cutPlan.unplaced.length} pieza(s) no caben en el tablero:</strong>
          <ul>
            {cutPlan.unplaced.map((piece) => (
              <li key={piece.id}>
                {piece.label} ({mmLabel(piece.widthMm, units)} × {mmLabel(piece.heightMm, units)})
              </li>
            ))}
          </ul>
        </div>
      )}

      {demand.length > 0 && (
        <section className="cutplan__demand" aria-labelledby="cutplan-demand-title">
          <header className="cutplan__section-head">
            <h3 id="cutplan-demand-title">Componentes y cantos</h3>
            <span className="pill pill--soft">
              {demand.length} {demand.length === 1 ? "tipo" : "tipos"} · {pieces.length}{" "}
              {pieces.length === 1 ? "pieza" : "piezas"}
            </span>
          </header>
          <div className="cutplan__table-wrap">
            <table className="demand-table">
              <caption className="sr-only">
                Listado de componentes con medidas, cantidad, material, veta, tipo de canto y bordes
                canteados
              </caption>
              <thead>
                <tr>
                  <th scope="col">Componente</th>
                  <th scope="col">Medidas (L × A)</th>
                  <th scope="col" className="demand-table__num">
                    Cant.
                  </th>
                  <th scope="col">Material</th>
                  <th scope="col">Veta</th>
                  <th scope="col">Canto</th>
                  <th scope="col">Bordes</th>
                </tr>
              </thead>
              <tbody>
                {demand.map((row) => {
                  const band = edgeBandLabel(row.edgeBandId);
                  return (
                    <tr key={row.key}>
                      <th scope="row">{row.label}</th>
                      <td className="demand-table__dims">
                        {mmLabel(row.widthMm, units)} × {mmLabel(row.heightMm, units)}
                      </td>
                      <td className="demand-table__num">
                        {row.qty}
                        {row.unplacedQty > 0 && (
                          <span className="demand-row__pending" title="No caben en el tablero">
                            {row.unplacedQty} sin colocar
                          </span>
                        )}
                      </td>
                      <td>
                        {materialLabel(row.materialId)}
                        <span className="demand-table__sub"> · {row.thicknessMm} mm</span>
                      </td>
                      <td>{GRAIN_LABELS[row.grain]}</td>
                      <td>
                        {row.edges.length === 0 ? (
                          <span className="demand-muted">Sin canto</span>
                        ) : (
                          <span className="demand-band">
                            {band && (
                              <span
                                className="demand-band__swatch"
                                aria-hidden="true"
                                style={{ backgroundColor: band.colorHex }}
                              />
                            )}
                            <span>{band?.label ?? "Canto estándar"}</span>
                          </span>
                        )}
                      </td>
                      <td>
                        {row.edges.length === 0 ? (
                          <span className="demand-muted">—</span>
                        ) : (
                          <span className="demand-edges">
                            {row.edges.map((edge, edgeIndex) => (
                              <span key={edge} title={EDGE_LABELS[edge].full}>
                                {edgeIndex > 0 ? " · " : ""}
                                {EDGE_LABELS[edge].short}
                              </span>
                            ))}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
