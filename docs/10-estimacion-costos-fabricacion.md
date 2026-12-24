# 10 — Flujo de estimación de costos del mueble y fee de fabricación

- **Estado:** propuesta para **FIX-020 (Propuesto)** — definición funcional y ejemplos; pendiente de implementación en core/Odoo.
- **Fecha:** 2026-12-24.
- **Alcance:** estimación de costos a partir del **arquetipo base** del configurador, incluyendo materiales, canto, herrajes, desperdicio/retazos y **fee de fabricación**; ejemplos con el catálogo semilla de Odoo 19 (USD).
- **Relacionados:** [`docs/08-next-steps.md`](./08-next-steps.md) (FIX-020), [`docs/02-domain-rules.md`](./02-domain-rules.md), [`docs/manual-tecnico.md`](./manual-tecnico.md), [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md).

## 1. Objetivo

Definir un flujo único y auditable para estimar el costo de un mueble configurado a partir de su **arquetipo base** (dimensiones, defaults, límites, materiales permitidos y recomendados), de modo que el precio comercial incluya explícitamente el **fee de fabricación** y que el fabricante conserve el desglose real (materiales, operación por centro, fee, margen), mientras el cliente solo ve el precio final sin impuestos.

## 2. Entradas del flujo

1. **Arquetipo base** (`infiniti.archetype`): geometría, dimensiones recomendadas y límites, materiales/herraje recomendados, restricciones de catálogo y —a definir en FIX-020— parámetros de fee (fee fijo del arquetipo y/o tarifas por operación).
2. **Configuración del cliente** (`ConfiguratorState`): dimensiones, maletero, repisas, cajones, holgura, material principal/secundario, herraje y unidades.
3. **Catálogo Odoo** (`/infiniti/api/v1/catalog`): precio/m² de materiales, precio/m de cantos, precio/ud de herrajes, tamaños/lotes de tablero y coste por tablero (`cost_per_board`, opcional), retazos disponibles, margen y moneda.
4. **Ingeniería determinista** (`src/core/`): `solveGeometry` → piezas; `buildBom` → demanda de material/canto/herraje, peso y costos actuales; `optimizeFurnitureCuts` → plan de corte, tableros usados, desperdicio y retazos; `buildManufacturingSnapshot` → operaciones sugeridas (tipos de material) y componentes por UoM.
5. **Parámetros de taller Odoo**: `mrp.workcenter.costs_hour` (tarifa por hora de cada centro), duración estimada por operación (`infiniti.material.type.operation_duration_minutes`, `infiniti.settings.assembly_duration_minutes` y `finishing_duration_minutes`) y eventual fee fijo del arquetipo.

## 3. Flujo propuesto de cálculo

```text
Arquetipo base + estado del cliente
  → validación (límites/restricciones del arquetipo)
  → geometría + BOM + plan de corte (snapshot; no visible al cliente)
  → costos directos de materiales:
       tableros (consumo del plan de corte o área de piezas)
       + canto (metros × precio/m)
       + herrajes (unidades × precio/ud)
  → fee de fabricación:
       Σ (duración_operación_h × coste_hora_centro)
       + fee_fijo_arquetipo (si se configura)
  → costo total = materiales + fee_fabricación
  → precio sin impuestos = costo_total × (1 + margen_pct / 100)
  → BFF valida y envía precio unitario a Odoo; Odoo aplica impuestos/moneda
  → desglose completo (materiales, operaciones, fee, margen) solo para fabricante
```

### 3.1 Costos directos de materiales

- **Tableros:** el precio por m² del material multiplica la superficie consumida. El flujo objetivo debe tomar el **consumo real del plan de corte** (`snapshot.components` de tipo `material`: área de tableros nuevos y retazos usados, incluido kerf/desperdicio) y no solo el área neta de piezas, para que el desperdicio y el uso de retazos queden reflejados en el costo. Los ejemplos de la sección 5 usan de momento el costo actual del BOM por área de pieza (coherente con la cotización vigente) como línea base comparable; la migración a consumo real se evaluará en la implementación de FIX-020.
- **Canto:** metros lineales de canto de los bordes canteados × precio por metro del tipo de canto (o precio global de Ajustes si falta).
- **Herrajes:** cantidad (p. ej. nº de cajones × kit) × precio unitario del herraje.
- **Retazos/desperdicio:** los retazos reutilizables del plan de corte y los sobrantes creados al cerrar MO afectan la valoración de inventario; definir si el costo usa el área de tablero nuevo, el retazo valorizado o un promedio ponderado.

### 3.2 Fee de fabricación

Se propone calcularlo con dos componentes configurables:

```text
fee_fabricacion = fee_fijo_arquetipo
                + Σ_tipos_material (duracion_tipo_min / 60 × coste_hora_centro_tipo)
                + (duracion_ensamblaje_min / 60 × coste_hora_ensamblaje)
                + (duracion_acabados_min / 60 × coste_hora_acabados)   [si necesita canto/acabado]
```

- **Coste por hora de centro:** usar `mrp.workcenter.costs_hour` estándar de Odoo (o un campo equivalente en `infiniti.settings` si no se desea depender de costos de MRP).
- **Duración:** la que ya generan los tipos de material y Ajustes de fabricación; el snapshot registra los tipos presentes y las operaciones, por lo que el cálculo es determinista.
- **Fee fijo del arquetipo:** nuevo campo propuesto `infiniti.archetype.fabrication_fee_fixed` (moneda de la empresa) para preparación/administración base; por defecto `0` si el negocio prefiere solo tarifas por hora.
- **Fee de fabricación en el precio:** se suma antes del margen (el margen comercial ya incluye el fee como parte del costo total) o, alternativamente, se podría facturar como ítem separado; recomendación: **incluirlo en el precio unitario del mueble** y conservar su detalle en el registro interno/fabricante.

### 3.3 Precio, impuestos y permisos

- `precio_sin_impuestos = round((costo_materiales + fee_fabricacion) × (1 + marginPct/100))`; Odoo aplica impuestos configurados y moneda de la empresa.
- El **cliente** ve el precio orientativo (y, si el negocio lo decide, un desglose comercial; nunca piezas/cortes/despiece). El **fabricante** ve el desglose de costos, operaciones, fee, margen y despiece en Odoo.
- Todos los importes se manejan en **centavos enteros** y el BFF recalcula siempre; el navegador no fija precios ni costos.

## 4. Datos y configuración a añadir (propuesta FIX-020)

| Dónde | Campo / dato | Uso |
| --- | --- | --- |
| `infiniti.archetype` | `fabrication_fee_fixed` | Fee fijo por arquetipo (opcional, moneda empresa). |
| `mrp.workcenter` | `costs_hour` (existente) | Tarifa por hora de cada centro; cargar valores reales en Odoo. |
| `infiniti.material.type` | `operation_duration_minutes`, `workcenter_id` (existentes) | Duración/centro por tipo de material. |
| `infiniti.settings` | `assembly_duration_minutes`, `finishing_duration_minutes` (existentes) | Duración de operaciones globales. |
| `Catalog`/snapshot | Costos de fee/tarifas y `costBreakdown` | Permitir que `src/core` y el BFF calculen el precio final y el fabricante audite el desglose. |
| `infiniti.configuration` / `infiniti.despiece.document` | `cost_breakdown_json` opcional | Histórico de costos congelado por configuración/MO. |

## 5. Ejemplos de costos (catálogo semilla, USD)

**Supuestos de ejemplo** (ilustrativos, a confirmar por el negocio antes de implementar):

- Moneda USD; precios de materiales/cantos/herrajes del catálogo semilla del entorno de integración; margen actual 30 %.
- Tarifas de centro ilustrativas: Melamina **12 USD/h**, MDF lacado **14 USD/h**, Madera/contrachapado **16 USD/h**, Ensamblaje **15 USD/h**, Acabados **13 USD/h**.
- Duraciones de operación: Melamina 30 min, MDF 35 min, Contrachapado/Madera 40 min, Ensamblaje 45 min, Acabados 30 min (si hay canto).
- Fee fijo de arquetipo ilustrativo: **10,00 USD** por mueble.
- Los costos de materiales mostrados corresponden al desglose actual por BOM (área de pieza), para comparar contra el precio vigente.

| Caso | Arquetipo / configuración | Tableros | Canto | Herrajes | Fee centros | Fee fijo | Costo total | Margen 30 % | Precio sin imp. | Precio actual (sin fee) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **A** | `under_stairs_cabinet` 120×45×180/100, melamina blanca + roble, 2 repisas, 2 cajones, kit premium | 114,37 | 55,71 | 50,00 | 23,75 | 10,00 | **253,83** | 76,15 | **329,98** | 286,10 |
| **B** | `under_stairs_cabinet` 180×50×190/110, maletero 35 cm, 3 repisas, 2 cajones, melamina blanca + roble, kit premium | 219,42 | 82,06 | 50,00 | 23,75 | 10,00 | **385,23** | 115,57 | **500,80** | 456,92 |
| **C** | `custom_bench` 140×40×45, melamina grafito + roble, 1 repisa, 1 cajón, kit básico | 76,60 | 44,25 | 12,50 | 23,75 | 10,00 | **167,10** | 50,13 | **217,23** | 173,36 |
| **D** | `custom_bench` 140×40×45, MDF lacado `lac-grey-19` + contrachapado `ply-birch-18`, 1 repisa, 1 cajón, kit básico | 114,38 | 36,26 | 12,50 | 36,59 | 10,00 | **209,73** | 62,92 | **272,65** | 212,08 |

Desglose del fee de centros en el caso **D** (tiene dos tipos de material):

- Corte MDF (35 min × 14 USD/h) = 8,17 USD; Corte contrachapado (40 min × 16 USD/h) = 10,67 USD; Ensamblaje (45 min × 15 USD/h) = 11,25 USD; Acabados (30 min × 13 USD/h) = 6,50 USD → **36,59 USD**.
- Casos A/B/C (solo tipo melamina): 6,00 + 11,25 + 6,50 = **23,75 USD**.

> **Lectura:** el fee de fabricación y su margen incrementan el precio sin impuestos en **43,88 USD** (A/B/C) o **60,57 USD** (D) respecto de la fórmula actual sin fee. Los valores de tarifas y fee fijo son parámetros de ejemplo: el negocio debe confirmar tarifas reales y si el fee fijo va por arquetipo, por pedido o no aplica.

## 6. Decisiones a confirmar antes de implementar FIX-020

1. **Modelo del fee:** ¿fee fijo por arquetipo + tarifas por hora de centro (propuesto), solo tarifas por hora, porcentaje del material o fee por m²/pieza?
2. **Base de costo de tableros:** ¿consumo real de tableros/retazos del plan de corte (incluye desperdicio) o área neta de piezas como hoy? ¿Cómo se valoran los retazos reutilizados?
3. **Visibilidad:** ¿el cliente ve solo el precio final o también un desglose comercial (materiales/margen/fee)? El despiece y el detalle de operaciones quedan siempre para el fabricante.
4. **Margen:** ¿se mantiene `precio = costo_total × (1 + margen%)` o se cambia a margen sobre precio de venta?
5. **Contabilidad/analítica:** ¿el fee se registra como ingreso/costo separado en Odoo o solo se incorpora al precio del producto configurado?
6. **Histórico:** ¿congelar el desglose de costos en `infiniti.despiece.document` junto al snapshot para auditoría de la MO?

## 7. Criterios de aceptación propuestos

- [ ] El cálculo parte del arquetipo base y del catálogo Odoo, sin valores fijos en el frontend.
- [ ] El precio final incluye fee de fabricación configurable y es reproducible/determinista en core, BFF y Odoo.
- [ ] El cliente solo ve el precio final (y desglose comercial si se aprueba), nunca piezas/cortes/operaciones internas.
- [ ] El fabricante dispone del desglose completo (materiales, operaciones/centros, fee, margen) en Odoo/MO.
- [ ] Existen ejemplos documentados y probados contra el catálogo semilla; tests core/BFF/Odoo y documentación actualizados.
