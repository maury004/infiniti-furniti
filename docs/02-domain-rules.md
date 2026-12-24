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
- Variantes de tablero por material: si `material.boardSizes` tiene elementos, cada variante (`widthMm × heightMm`, con `id`, `label`, `lot` y `costPerBoardCents` opcionales) es un tablero candidato; si está vacío se usa `material.boardWidthMm × material.boardHeightMm` y, si tampoco existe, `pricing.defaultBoardWidthMm × pricing.defaultBoardHeightMm`. Variantes con las mismas dimensiones se deduplican conservando la de menor coste (desempate por `id`).
- Coste de un tablero nuevo: `costPerBoardCents` si la variante lo define; si no, `round((widthMm * heightMm / 1e6) * pricePerM2Cents)` del material; si tampoco hay precio, el área en mm² se usa como métrica de orden. El coste solo decide qué tablero comprar; el precio de venta sigue calculándose por área de pieza en el BOM.
- Modos de tablero por material: cada variante se evalúa como tablero fijo y, si hay más de una, un modo dinámico abre en cada tablero nuevo la variante de menor coste en la que quepa la pieza (permitiendo combinar tamaños/lotes en un mismo lote de corte).
- Priorizar sobrantes/retazos previos del mismo material y espesor (menor área válida primero); si un retazo no se usa, permanece en el pool. Los retazos no tienen variante ni coste de tablero nuevo.
- Para cada grupo y modo se evalúan 112 estrategias deterministas (7 ordenaciones de piezas × 4 heurísticas de colocación —lado corto, lado largo, área y arriba-izquierda— × 4 reglas de corte guillotina —sobrante más corto, más largo, minimizar área y maximizar área—) y se elige lexicográficamente: menos piezas sin colocar → menor coste total de tableros nuevos (`freshCostScore`) → menor área total de tablero (menor desperdicio) → menos tableros nuevos → menos hojas → menos retazos devueltos. Los empates se resuelven por identificadores estables. Con un único tablero de tamaño fijo el criterio de coste equivale a minimizar tableros nuevos y el resultado es idéntico al optimizador de una sola variante.
- Sobre la mejor secuencia de la cartera se ejecuta una búsqueda local determinista (intercambios, inserciones, inversiones y movimiento de bloques) con presupuesto adaptativo (`48–320` iteraciones según el número de piezas), semilla fija derivada de material/espesor/variantes/cantidad y reevaluación de heurísticas/reglas al mejorar; nunca usa `Math.random()`. Así el resultado es reproducible y no depende del orden de entrada.
- Objetivo de optimización equivalente a programas de corte como Cutting Optimization Pro: minimizar coste de tableros y desperdicio, con kerf, veta, retazos y cortes guillotina respetados.
- Aplicar `kerfMm` en cortes internos; respetar veta (`grain`) salvo `grain = "none"` o `allowGrainRotation = true`.
- Las piezas que no caben en ninguna variante de tablero de su material se devuelven en `unplaced` sin abrir hojas vacías.
- Registrar remanentes `>= minRemnantWidthMm × minRemnantHeightMm` en el pool de sobrantes reutilizables.
- Métricas: por hoja (`utilizationPct`, `wasteAreaMm2`, `leftoverRemnants`, y en tableros nuevos `boardSizeId`, `boardLabel`, `boardLot`, `boardCostCents`) y globales en `summary` (`sheetCount`, `freshSheetCount`, `remnantSheetCount`, `usedAreaMm2`, `boardAreaMm2`, `wasteAreaMm2`, `utilizationPct`, `unplacedCount`).
- El visor 2D lista los componentes con sus medidas (L × A), cantidad, material, veta, tipo de canto con muestra de color y bordes canteados (`Sup`, `Inf`, `Izq`, `Der`), y muestra en cada tablero su variante/lote elegido.

## Reglas de catálogo sobre materiales y cantos
- `colorHex` de material y de canto debe cumplir `^#[0-9a-fA-F]{6}$` (se valida en Odoo y con Zod antes de renderizar).
- Un tipo de canto (`infiniti.edgeband`) tiene código único, color `#RRGGBB`, espesor positivo y precio por metro no negativo; el material referencia un canto por defecto opcional.
- Un tamaño/lote de tablero (`infiniti.board.size`) pertenece a un material, tiene código único, ancho y alto enteros `>= 100 mm`, lote opcional, coste por tablero `>= 0` (`0` = usar precio/m² del material) y activo; se valida en Odoo y con Zod (`widthMm`/`heightMm` enteros `>= 100`, `costPerBoardCents` entero `>= 0`, `id`/`code`/`label` no vacíos).
- El catálogo expone `boardSizes[]` por material y, como respaldo/legado, `boardWidthMm`/`boardHeightMm`, los cantos activos y los ajustes globales como último fallback.
