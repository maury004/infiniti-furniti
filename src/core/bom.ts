import type { ConfiguratorState } from "./schema";
import type { CutPiece } from "./nesting";

export function buildCutPiecesFromState(state: ConfiguratorState, instanceId = "m1"): CutPiece[] {
  const pieces: CutPiece[] = [];
  const widthMm = state.dimensions.widthCm * 10;
  const depthMm = state.dimensions.depthCm * 10;
  const hLeftMm = state.dimensions.heightLeftCm * 10;
  const hRightMm = state.dimensions.heightRightCm * 10;

  const pMat = state.materials.primary;
  const sMat = state.materials.secondary;

  // Laterales (con altura máxima envolvente si hay inclinación)
  pieces.push(
    {
      id: `${instanceId}-side-l`,
      label: "Lateral izquierdo",
      materialId: pMat.id,
      thicknessMm: pMat.thicknessMm,
      widthMm: depthMm,
      heightMm: hLeftMm,
      grain: "vertical",
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    },
    {
      id: `${instanceId}-side-r`,
      label: "Lateral derecho",
      materialId: pMat.id,
      thicknessMm: pMat.thicknessMm,
      widthMm: depthMm,
      heightMm: hRightMm,
      grain: "vertical",
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    }
  );

  // Base y techo
  const innerWidthMm = Math.max(100, widthMm - pMat.thicknessMm * 2);
  pieces.push(
    {
      id: `${instanceId}-bottom`,
      label: "Base inferior",
      materialId: pMat.id,
      thicknessMm: pMat.thicknessMm,
      widthMm: innerWidthMm,
      heightMm: depthMm,
      grain: "horizontal",
    },
    {
      id: `${instanceId}-top`,
      label: "Cubierta superior",
      materialId: sMat.id,
      thicknessMm: sMat.thicknessMm,
      widthMm: widthMm,
      heightMm: depthMm,
      grain: "horizontal",
    }
  );

  // Repisas interiores
  for (let i = 0; i < state.interior.shelvesCount; i++) {
    pieces.push({
      id: `${instanceId}-shelf-${i + 1}`,
      label: `Repisa ${i + 1}`,
      materialId: pMat.id,
      thicknessMm: pMat.thicknessMm,
      widthMm: innerWidthMm,
      heightMm: Math.max(120, depthMm - 20),
      grain: "horizontal",
    });
  }

  // Frentes de cajón
  const maxHeightMm = Math.max(hLeftMm, hRightMm);
  const drawerHeightMm =
    state.interior.drawersCount > 0
      ? Math.max(120, Math.floor((maxHeightMm * 0.25) / state.interior.drawersCount) - state.interior.drawerGapMm)
      : 0;

  for (let d = 0; d < state.interior.drawersCount; d++) {
    pieces.push({
      id: `${instanceId}-drawer-front-${d + 1}`,
      label: `Frente cajón ${d + 1}`,
      materialId: sMat.id,
      thicknessMm: sMat.thicknessMm,
      widthMm: innerWidthMm - state.interior.drawerGapMm * 2,
      heightMm: drawerHeightMm,
      grain: "horizontal",
    });
  }

  return pieces;
}
