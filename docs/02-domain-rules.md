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

## Arquetipos, tipos de material y colores (FIX-006)
- **Fuente de verdad en Odoo:** los arquetipos (`infiniti.archetype`), tipos de material (`infiniti.material.type`) y colores (`infiniti.material.color`) se definen en el módulo interno **Configurador** (solo administradores, `base.group_system`). El catálogo antiguo sin estas listas sigue funcionando con los fallbacks integrados `BUILT_IN_ARCHETYPES` (`under_stairs_cabinet`, `custom_bench`) y `BUILT_IN_MATERIAL_TYPES`; si el catálogo no trae `colors`, se derivan de los materiales.
- **Códigos:** el código de arquetipo, tipo y color es único y cumple `^[a-z0-9][a-z0-9_]*$`.
- **Coherencia de arquetipos:** los límites de ancho, fondo, altura, maletero, repisas, cajones y holgura son positivos (contadores no negativos) y `min <= max`; cada valor recomendado debe quedar dentro de su rango; en `flat_bench` las alturas recomendadas izquierda y derecha deben coincidir. Los arquetipos inactivos no se listan ni se seleccionan por defecto, pero siguen resolviéndose para estados existentes.
- **Restricciones de catálogo del arquetipo:** `allowedMaterialTypeIds` y `allowedColorIds` vacíos significan «todos». Si tienen valores, el material debe pertenecer a uno de los tipos permitidos y tener `colorId` dentro de los colores permitidos. Los materiales recomendados del arquetipo deben cumplir esas mismas restricciones en Odoo.
- **Material ↔ tipo/color:** `infiniti.material` referencia `material_type_id` y `color_id`; las columnas heredadas `material_type` (Char, requerida por compatibilidad y por la validación de `Selection` de Odoo 19 con tipos personalizados) y `color_hex` permanecen sincronizadas. Cambiar el código de un tipo actualiza `material_type` de sus materiales; cambiar `color_hex` de un color propaga el color PBR a sus materiales.
- **API:** `/api/v1/catalog` expone `materialTypes[]`, `colors[]`, `archetypes[]` (geometría, defaults, límites, restricciones y recomendados) y, en cada material, `colorId`/`colorLabel` además de `type`/`typeLabel`/`colorHex`. La versión del catálogo incluye los `write_date` de tipos, colores y arquetipos.
- **Validación en el core:** los rangos de dimensiones, maletero, repisas, cajones y holgura se toman del arquetipo activo (`archetype.limits`) y se emiten `UNKNOWN_ARCHETYPE`, `MATERIAL_TYPE_NOT_ALLOWED` o `MATERIAL_COLOR_NOT_ALLOWED` cuando corresponde. `createDefaultState(catalog, archetypeId?)` usa defaults, límites, restricciones y recomendados del arquetipo. El nombre de la línea de pedido en el BFF usa la etiqueta del arquetipo del catálogo.

## Reglas del asistente de parametrización (FIX-007)
- **Pasos:** `Arquetipo`, `Dimensiones`, `Maletero`, `Interior`, `Materiales`, `Resumen`. Cada incidencia de validación se asigna a un paso (`issueStep`): errores → estado `error`, avisos → `warning`, sin incidencias → `ok`. Solo los errores del paso actual bloquean **Siguiente**; los avisos no bloquean.
- **Cambio de arquetipo:** conserva las medidas, el maletero y el interior actuales (repisas y cajones no se resetean), ajustándolos a los límites/geometría del nuevo arquetipo (en `flat_bench` iguala las alturas). Los materiales se mantienen si siguen permitidos; si no, se reasignan al recomendado o a un material permitido.
- **Valores recomendados:** `applyArchetypeDefaults` carga los defaults del arquetipo seleccionado conservando las unidades y la vista (modo, paso, cotas, silueta humana, apertura de cajones).
- **Normalización:** un estado persistido o importado se normaliza frente al catálogo actual antes de validarse (`normalizeStateForCatalog`): arquetipo activo (o primero activo), límites, materiales, `humanHeightCm` 100–230, `openFactor` 0–1 y `stepIndex` 0–5. Si el resultado es válido se persiste normalizado; nunca se restaura una configuración inválida.
