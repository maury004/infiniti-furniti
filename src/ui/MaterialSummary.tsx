import { useState } from "react";
import type { MaterialListSummary } from "../core";
import { formatLengthCm, formatNumber, type Units } from "./format";

interface MaterialSummaryProps {
  summary: MaterialListSummary;
  units: Units;
  defaultOpen?: boolean;
  detailed?: boolean;
}

export function MaterialSummary({
  summary,
  units,
  defaultOpen = true,
  detailed = false,
}: MaterialSummaryProps) {
  const [open, setOpen] = useState(defaultOpen);
  if (summary.totalPieces === 0) return null;
  return (
    <details
      className="material-summary"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="material-summary__toggle">
        <span>
          <strong>{detailed ? "Listado de materiales e insumos" : "Listado de materiales"}</strong>
          <small>
            {detailed ? "Materiales, piezas agrupadas, cantos y herrajes" : "Resumen por material"}
          </small>
        </span>
        <span className="material-summary__count">
          {summary.totalPieces} {summary.totalPieces === 1 ? "pieza" : "piezas"} ·{" "}
          {formatNumber(summary.totalAreaM2, 3)} m²
        </span>
      </summary>
      <div className="material-summary__body">
        <div className="material-summary__materials" aria-label="Materiales del mueble">
          {summary.materials.map((material) => (
            <div
              key={`${material.materialId}-${material.thicknessMm}`}
              className="material-summary__material"
            >
              <span
                className="material-swatch"
                style={{ backgroundColor: material.materialColorHex }}
                aria-hidden="true"
              />
              <span className="material-summary__material-body">
                <strong>{material.materialLabel}</strong>
                <small>
                  {formatNumber(material.thicknessMm, 1)} mm · {material.pieceCount}{" "}
                  {material.pieceCount === 1 ? "pieza" : "piezas"} ·{" "}
                  {formatNumber(material.areaM2, 3)} m²
                </small>
              </span>
            </div>
          ))}
        </div>

        {detailed && (
          <>
            <div className="material-summary__subhead">
              <strong>Piezas agrupadas</strong>
              <span>Se suman las piezas idénticas</span>
            </div>
            <ul className="material-summary__pieces">
              {summary.pieces.map((piece) => (
                <li key={piece.key} className="material-summary__piece">
                  <span className="material-summary__qty" aria-label={`Cantidad ${piece.quantity}`}>
                    ×{piece.quantity}
                  </span>
                  <span className="material-summary__piece-body">
                    <strong>{piece.label}</strong>
                    <small>
                      {piece.materialLabel} ·{" "}
                      {formatLengthCm(piece.widthMm / 10, units)} ×{" "}
                      {formatLengthCm(piece.heightMm / 10, units)} ·{" "}
                      {formatNumber(piece.thicknessMm, 1)} mm
                      {piece.edgeLengthMm > 0
                        ? ` · canto ${formatNumber(piece.edgeLengthMm, 0)} mm`
                        : ""}
                    </small>
                  </span>
                </li>
              ))}
            </ul>

            {summary.edgeBands.length > 0 && (
              <div className="material-summary__extras">
                <strong>Cantos</strong>
                <span>
                  {summary.edgeBands
                    .map((band) => `${band.label}: ${formatNumber(band.lengthM, 3)} m`)
                    .join(" · ")}
                </span>
              </div>
            )}
            {summary.hardware.length > 0 && (
              <div className="material-summary__extras">
                <strong>Herrajes y accesorios</strong>
                <span>
                  {summary.hardware
                    .map((item) => {
                      const qty = formatNumber(item.quantity, 2);
                      const unit = item.uom === "m" ? "m" : "ud";
                      return `${item.label}: ${qty} ${unit}`;
                    })
                    .join(" · ")}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  );
}
