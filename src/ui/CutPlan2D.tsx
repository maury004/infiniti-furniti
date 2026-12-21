import type { Catalog, optimizeFurnitureCuts } from "../core";
import type { Units } from "./format";

type CutPlan = ReturnType<typeof optimizeFurnitureCuts>;

interface CutPlan2DProps {
  cutPlan: CutPlan;
  catalog: Catalog;
  units: Units;
}

function shortLabel(label: string, max = 22): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function mmLabel(mm: number, units: Units): string {
  if (units === "mm") return `${Math.round(mm)} mm`;
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(mm / 10)} cm`;
}

export function CutPlan2D({ cutPlan, catalog, units }: CutPlan2DProps) {
  if (cutPlan.sheets.length === 0) {
    return (
      <p className="note">
        No hay tableros que mostrar. Añade piezas o revisa los errores de configuración.
      </p>
    );
  }

  return (
    <div className="cutplan">
      <p className="cutplan__summary">
        {cutPlan.sheets.length} {cutPlan.sheets.length === 1 ? "tablero" : "tableros"} ·{" "}
        {Math.round(
          (cutPlan.sheets.reduce((acc, s) => acc + s.utilizationPct, 0) / cutPlan.sheets.length) * 10
        ) / 10}
        % aprovechamiento medio
      </p>
      <div className="cutplan__sheets">
        {cutPlan.sheets.map((sheet, index) => {
          const material = catalog.materials.find((m) => m.id === sheet.materialId);
          const label = material?.label ?? sheet.materialId;
          const fontSize = Math.max(sheet.boardWidthMm, sheet.boardHeightMm) * 0.017;
          return (
            <figure className="sheet" key={sheet.boardId}>
              <figcaption className="sheet__caption">
                <span className="sheet__title">
                  <strong>{sheet.isRemnant ? "Retazo" : `Tablero ${index + 1}`}</strong>{" "}
                  {label} · {sheet.thicknessMm} mm
                </span>
                <span className="sheet__util">{sheet.utilizationPct.toFixed(1)} %</span>
              </figcaption>
              <svg
                className="sheet__svg"
                viewBox={`0 0 ${sheet.boardWidthMm} ${sheet.boardHeightMm}`}
                role="img"
                aria-label={`Despiece sobre ${sheet.isRemnant ? "retazo" : "tablero"} de ${sheet.boardWidthMm} por ${sheet.boardHeightMm} milímetros, ${sheet.placements.length} piezas`}
                preserveAspectRatio="xMidYMid meet"
              >
                <rect
                  x={0}
                  y={0}
                  width={sheet.boardWidthMm}
                  height={sheet.boardHeightMm}
                  fill="#efe9dc"
                  stroke="#c8c0ae"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                {sheet.leftoverRemnants.map((remnant, remIndex) => (
                  <rect
                    key={`rem-${remIndex}`}
                    x={remnant.x}
                    y={remnant.y}
                    width={remnant.widthMm}
                    height={remnant.heightMm}
                    fill="none"
                    stroke="#b4532a"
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
                        x={placement.x}
                        y={placement.y}
                        width={placement.widthMm}
                        height={placement.heightMm}
                        fill="#355445"
                        stroke="#f7f3e8"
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
                          x={placement.x + placement.widthMm / 2}
                          y={placement.y + placement.heightMm / 2 + fontSize * 0.35}
                          textAnchor="middle"
                          fontSize={fontSize}
                          fill="#f7f3e8"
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
    </div>
  );
}
