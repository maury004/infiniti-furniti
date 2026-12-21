# 02 — Reglas de dominio, geometría y despiece

## Geometría y colisiones
- Las alturas `heightLeft` y `heightRight` definen la pendiente superior; el solver calcula la altura útil en cada columna de cajones/repisas.
- Holgura mínima entre frentes de cajón/puerta: `>= 3 mm` (`0.3 cm`).
- Si un cajón o repisa excede el gálibo disponible por inclinación, emitir advertencia bloqueante o ajuste automático explícito.

## Cálculo de peso y precio
- Área de pieza: `widthMm * heightMm * 1e-6` (m²).
- Volumen de pieza: `areaM2 * (thicknessMm / 1000)` (m³).
- Peso: `sum(volumenM3 * densityKgM3) + pesoHerrajesKg`.
- Coste de canto de una pieza: longitud canteada (`top`/`bottom` suman `widthMm`; `left`/`right` suman `heightMm`) en metros × precio por metro del tipo de canto.
- Tipo de canto efectivo: `piece.edgeBandId` → `material.defaultEdgeBandId` → precio global `pricing.edgeBandingPricePerMeterCents` (fallback si el material no tiene canto asignado).
- Precio: `sum(areaM2 * pricePerM2) + costeCantosPorTipo + costoHerrajes + margen`.

## Optimización de cortes (Guillotine + Retazos)
- Agrupar estrictamente por `(materialId, thicknessMm)`; procesar los grupos en orden estable por clave para que el resultado no dependa del orden de entrada.
- Tamaño de tablero efectivo por material: `material.boardWidthMm × material.boardHeightMm` si está definido; si no, `pricing.defaultBoardWidthMm × pricing.defaultBoardHeightMm`. En Odoo los campos del material son enteros en mm y solo admiten `0` (usar el valor por defecto) o `>= 100`.
- Priorizar sobrantes/retazos previos del mismo material y espesor (menor área válida primero); si un retazo no se usa, permanece en el pool.
- Para cada grupo se evalúan 36 estrategias deterministas (6 ordenaciones de piezas × 3 heurísticas de colocación × 2 modos de grieta de guillotina) y se elige lexicográficamente: menos piezas sin colocar, menos tableros nuevos, menor área total de tablero y menos hojas. Los empates se resuelven por identificadores estables.
- Aplicar `kerfMm` en cortes internos; respetar veta (`grain`) salvo `grain = "none"` o `allowGrainRotation = true`.
- Las piezas que no caben en el tamaño de tablero de su material se devuelven en `unplaced` sin abrir hojas vacías.
- Registrar remanentes `>= minRemnantWidthMm × minRemnantHeightMm` en el pool de sobrantes reutilizables.
- Métricas: por hoja (`utilizationPct`, `wasteAreaMm2`, `leftoverRemnants`) y globales en `summary` (`sheetCount`, `freshSheetCount`, `remnantSheetCount`, `usedAreaMm2`, `boardAreaMm2`, `wasteAreaMm2`, `utilizationPct`, `unplacedCount`).
- El visor 2D lista los componentes con sus medidas (L × A), cantidad, material, veta, tipo de canto con muestra de color y bordes canteados (`Sup`, `Inf`, `Izq`, `Der`).

## Reglas de catálogo sobre materiales y cantos
- `colorHex` de material y de canto debe cumplir `^#[0-9a-fA-F]{6}$` (se valida en Odoo y con Zod antes de renderizar).
- Un tipo de canto (`infiniti.edgeband`) tiene código único, color `#RRGGBB`, espesor positivo y precio por metro no negativo; el material referencia un canto por defecto opcional.
- El catálogo expone siempre el tamaño efectivo de tablero por material y los cantos activos; los ajustes globales quedan como fallback.
