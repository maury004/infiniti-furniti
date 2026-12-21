# 02 — Reglas de dominio, geometría y despiece

## Geometría y colisiones
- Las alturas `heightLeft` y `heightRight` definen la pendiente superior; el solver calcula la altura útil en cada columna de cajones/repisas.
- Holgura mínima entre frentes de cajón/puerta: `>= 3 mm` (`0.3 cm`).
- Si un cajón o repisa excede el gálibo disponible por inclinación, emitir advertencia bloqueante o ajuste automático explícito.

## Cálculo de peso y precio
- Área de pieza: `widthMm * heightMm * 1e-6` (m²).
- Volumen de pieza: `areaM2 * (thicknessMm / 1000)` (m³).
- Peso: `sum(volumenM3 * densityKgM3) + pesoHerrajesKg`.
- Precio: `sum(areaM2 * pricePerM2) + costoCantos + costoHerrajes + margen`.

## Optimización de cortes (Guillotine + Retazos)
- Agrupar estrictamente por `(materialId, thicknessMm)`.
- Priorizar sobrantes/retazos previos del mismo material y espesor (menor área válida primero).
- Aplicar `kerfMm` en cortes internos; respetar veta (`grain`) salvo `allowGrainRotation = true`.
- Registrar remanentes `>= minRemnantWidthMm × minRemnantHeightMm` en el pool de sobrantes.
