# 10 — Flujo de estimación de costos del mueble y fee de fabricación

- **Estado:** **Hecho** — **FIX-020** implementado y verificado el 2026-12-24 en core/BFF/Odoo; flujo funcional, ejemplos y evidencias. Los valores de tarifas/fee son configurables en Odoo (los de ejemplo son la semilla local).
- **Fecha:** 2026-12-24.

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Alcance:** estimación de costos a partir del **arquetipo base** del configurador, incluyendo materiales, canto, herrajes, desperdicio/retazos y **fee de fabricación**; ejemplos con el catálogo semilla de Odoo 19 (USD).
- **Relacionados:** [`docs/08-next-steps.md`](./08-next-steps.md) (FIX-020), [`docs/02-domain-rules.md`](./02-domain-rules.md), [`docs/manual-tecnico.md`](./manual-tecnico.md), [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md).

## 1. Objetivo

Definir un flujo único y auditable para estimar el costo de un mueble configurado a partir de su **arquetipo base** (dimensiones, defaults, límites, materiales permitidos y recomendados), de modo que el precio comercial incluya explícitamente el **fee de fabricación** y que el fabricante conserve el desglose real (materiales, operación por centro, fee, margen), mientras el cliente solo ve el precio final sin impuestos.

## 2. Entradas del flujo

1. **Arquetipo base** (`infiniti.archetype`): geometría, dimensiones recomendadas y límites, materiales/herraje recomendados, restricciones de catálogo y —definidos e implementados en FIX-020— parámetros de fee (`fabrication_fee_fixed` y tarifas/hora de centros).
2. **Configuración del cliente** (`ConfiguratorState`): dimensiones, maletero, repisas, cajones, holgura, material principal/secundario, herraje y unidades.
3. **Catálogo Odoo** (`/infiniti/api/v1/catalog`): precio/m² de materiales, precio/m de cantos, precio/ud de herrajes, tamaños/lotes de tablero y coste por tablero (`cost_per_board`, opcional), retazos disponibles, margen y moneda.
4. **Ingeniería determinista** (`src/core/`): `solveGeometry` → piezas; `buildBom` → demanda de material/canto/herraje, peso y costos actuales; `optimizeFurnitureCuts` → plan de corte, tableros usados, desperdicio y retazos; `buildManufacturingSnapshot` → operaciones sugeridas (tipos de material) y componentes por UoM.
5. **Parámetros de taller Odoo**: `mrp.workcenter.costs_hour` (tarifa por hora de cada centro), duración estimada por operación (`infiniti.material.type.operation_duration_minutes`, `infiniti.settings.assembly_duration_minutes` y `finishing_duration_minutes`) y eventual fee fijo del arquetipo.

## 3. Flujo implementado de cálculo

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

- **Tableros:** el precio por m² del material multiplica la superficie consumida. La implementación FIX-020 mantiene la base de costo actual del BOM por **área neta de piezas** (coherente con la cotización vigente y los ejemplos de la sección 5). Tomar el consumo real de tableros/retazos del plan de corte (`sheets`/`components` de tipo `material`, incluido kerf/desperdicio) queda como mejora futura a evaluar cuando el negocio defina la valoración de retazos.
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
- **Fee fijo del arquetipo:** campo `infiniti.archetype.fabrication_fee_fixed` (moneda de la empresa) para preparación/administración base; por defecto semilla `10,00` USD y `0` si el negocio prefiere solo tarifas por hora.
- **Fee de fabricación en el precio:** se suma antes del margen (el margen comercial ya incluye el fee como parte del costo total) o, alternativamente, se podría facturar como ítem separado; recomendación: **incluirlo en el precio unitario del mueble** y conservar su detalle en el registro interno/fabricante.

### 3.3 Precio, impuestos y permisos

- `precio_sin_impuestos = round((costo_materiales + fee_fabricacion) × (1 + marginPct/100))`; Odoo aplica impuestos configurados y moneda de la empresa.
- El **cliente** ve el precio orientativo (y, si el negocio lo decide, un desglose comercial; nunca piezas/cortes/despiece). El **fabricante** ve el desglose de costos, operaciones, fee, margen y despiece en Odoo.
- Todos los importes se manejan en **centavos enteros** y el BFF recalcula siempre; el navegador no fija precios ni costos.

## 4. Datos y configuración implementados (FIX-020)

| Dónde | Campo / dato | Uso |
| --- | --- | --- |
| `infiniti.archetype` | `fabrication_fee_fixed`; también `default/min/max_vertical_divisions_per_shelf` (FIX-023) | Fee fijo por arquetipo (opcional, moneda empresa). Semilla local: 10,00 USD; editable en **Configurador → Arquetipos → Fabricación**. Divisiones verticales por división horizontal: semilla 1, límites 0–6. |
| `mrp.workcenter` | `costs_hour` | Tarifa por hora de cada centro; semilla local: `WC-MELAMINA` 12, `WC-MDF` 14, `WC-MADERA` 16, `WC-METAL` 18, `WC-ENSAMBLAJE` 15, `WC-ACABADOS` 13 USD/h. Editable en **Fabricación → Configuración → Centros de trabajo**. |
| `infiniti.material.type` | `operation_duration_minutes`, `workcenter_id` | Duración y centro por tipo de material; semilla 30/35/40/45 min según tipo. |
| `infiniti.settings` | `assembly_duration_minutes`, `finishing_duration_minutes` y centros | Duración de operaciones globales (45 y 30 min) y centros `WC-ENSAMBLAJE`/`WC-ACABADOS`. |
| `Catalog` (`/api/v1/catalog`) | `materialTypes[].operationDurationMinutes/costPerHourCents`, `pricing.assembly*`/`finishing*`, `archetypes[].fabricationFeeFixedCents` | El catálogo entrega tarifas/duraciones al MVP sin valores fijos en el frontend. |
| `src/core` (`schema.ts`, `bom.ts`, `manufacturing.ts`) | `fabricationOperationsCents`, `fabricationFeeFixedCents`, `fabricationFeeCents`, `costTotalCents`, `costs.operations[]` | Cálculo determinista del fee y desglose por operación en centavos. |
| `infiniti.configuration` / `infiniti.despiece.document` | `totals_json`, `snapshot_json` (bloque `costs` con `operations[]`), PDF QWeb | Histórico congelado de costos por configuración y documento; PDF del fabricante con sección **Costos de fabricación (uso interno)**. |

## 5. Ejemplos de costos (catálogo semilla, USD)

**Supuestos de la semilla local** (configurables en Odoo; valores de integración, no definitivos de negocio):

- Moneda USD; precios de materiales/cantos/herrajes del catálogo semilla del entorno de integración; margen actual 30 %.
- Tarifas de centro ilustrativas: Melamina **12 USD/h**, MDF lacado **14 USD/h**, Madera/contrachapado **16 USD/h**, Ensamblaje **15 USD/h**, Acabados **13 USD/h**.
- Duraciones de operación: Melamina 30 min, MDF 35 min, Contrachapado/Madera 40 min, Ensamblaje 45 min, Acabados 30 min (si hay canto).
- Fee fijo de arquetipo ilustrativo: **10,00 USD** por mueble.
- **Divisiones verticales:** 1 división vertical por cada **división horizontal** (espacio inferior con o sin cajones, vanos entre repisas, último vano y maletero si está activo); los importes de tableros, canto, peso y totales ya las incluyen (FIX-023).
- **Respaldo (FIX-024):** todos los ejemplos incluyen respaldo trasero de **3 mm** en melamina blanca (`mel-white-18`) según los arquetipos semilla; su material, color y espesor se calculan en BOM, peso y costos. En D el respaldo de melamina añade la operación de corte de melamina (6,00 USD) al fee de centros.
- **Cajones divididos (FIX-025):** con `verticalDivisionsPerShelf = 1` cada fila de cajones se divide en **2 columnas**; cada frente y cada kit de herraje cuenta por celda (A/B: 2 filas × 2 columnas = 4 frentes y 4 kits; C/D: 1×2 = 2 frentes y 2 kits). Los ejemplos no incluyen puertas (`doors.mode = "none"`); con puertas por división horizontal/vertical se añaden frentes de tablero secundario y su canto (p. ej. A con puertas verticales: 543,79 USD).
- **Precio de referencia (FIX-025):** el precio de referencia de un arquetipo/producto es el total sin impuestos de su configuración recomendada calculado por BOM **según el uso real de cada tablero** (estructura principal, cubierta/frentes de cajón, puertas y respaldo), más canto, herrajes, fee de fabricación y margen. El BFF lo recalcula al guardar el arquetipo (`referencePriceCents`) y Odoo lo persiste en `website_price` y en el precio del producto de tienda; el negocio puede editarlo.
- Los costos de materiales mostrados corresponden al desglose actual por BOM (área de pieza), para comparar contra el precio vigente.

| Caso | Arquetipo / configuración | Tableros | Canto | Herrajes | Fee centros | Fee fijo | Costo total | Margen 30 % | Precio sin imp. | Precio actual (sin fee) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **A** | `under_stairs_cabinet` 120×45×180/100, melamina blanca + roble, 2 repisas (1 div. por nivel), respaldo 3 mm, 2 cajones × 2 columnas, kit premium | 162,99 | 60,60 | 100,00 | 23,75 | 10,00 | **357,30** | 107,19 | **464,49** | 420,62 |
| **B** | `under_stairs_cabinet` 180×50×190/110, maletero 35 cm, 3 repisas (1 div. por nivel), respaldo 3 mm, 2 cajones × 2 columnas, melamina blanca + roble, kit premium | 292,21 | 87,26 | 100,00 | 23,75 | 10,00 | **513,18** | 153,95 | **667,13** | 623,26 |
| **C** | `custom_bench` 140×40×45, melamina grafito + roble, 1 repisa (1 div. por nivel), respaldo 3 mm, 1 cajón × 2 columnas, kit básico | 98,45 | 46,57 | 25,00 | 23,75 | 10,00 | **203,75** | 61,13 | **264,88** | 221,00 |
| **D** | `custom_bench` 140×40×45, MDF lacado `lac-grey-19` + contrachapado `ply-birch-18`, 1 repisa (1 div. por nivel), respaldo melamina 3 mm, 1 cajón × 2 columnas, kit básico | 139,29 | 38,04 | 25,00 | 42,59 | 10,00 | **254,89** | 76,47 | **331,36** | 262,99 |
| **E** | `custom_bench` 140×40×45, melamina grafito + roble, 0 repisas, 0 cajones, 1 div. en el nivel inferior, respaldo 3 mm | 74,71 | 31,26 | 0,00 | 23,75 | 10,00 | **139,72** | 41,92 | **181,64** | 137,76 |

Desglose del fee de centros en el caso **D** (tres tipos de material por el respaldo de melamina):

- Corte MDF (35 min × 14 USD/h) = 8,17 USD; Corte contrachapado (40 min × 16 USD/h) = 10,67 USD; Corte melamina (30 min × 12 USD/h) = 6,00 USD; Ensamblaje (45 min × 15 USD/h) = 11,25 USD; Acabados (30 min × 13 USD/h) = 6,50 USD → **42,59 USD**.
- Casos A/B/C/E (solo tipo melamina, incluido el respaldo): 6,00 + 11,25 + 6,50 = **23,75 USD**.

> **Lectura:** el fee de fabricación y su margen incrementan el precio sin impuestos en **43,88 USD** (A/B/C/E) o **68,37 USD** (D) respecto de la fórmula anterior sin fee. Los valores de tarifas y fee fijo son parámetros configurables en Odoo (semilla local); el negocio debe ajustar tarifas reales/hora y decidir si mantiene el fee fijo por arquetipo, por pedido o lo desactiva (`0`).

## 6. Decisiones aplicadas en FIX-020

1. **Modelo del fee:** fee fijo por arquetipo (`fabrication_fee_fixed`) + tarifas por hora de centro (`mrp.workcenter.costs_hour`) × duración de operaciones (tipo de material, ensamblaje y acabados si hay canto).
2. **Base de costo de tableros:** área neta de piezas del BOM (base actual); consumo real de tableros/retazos y valoración de retazos quedan como mejora futura.
3. **Visibilidad:** el cliente ve el precio final y un desglose comercial agregado (materiales, canto, herrajes, fee, margen) sin operaciones por centro ni despiece; el fabricante ve operaciones/centros, fee, margen, snapshot y PDF interno en Odoo.
4. **Margen:** se mantiene `precio = costo_total × (1 + margen% / 100)`, redondeado a centavos.
5. **Contabilidad/analítica:** el fee se incorpora al precio unitario del producto configurado; no se generan asientos separados en esta fase.
6. **Histórico:** el desglose se congela en `snapshot_json` (`costs.operations[]`), `totals_json` de la configuración y el PDF histórico; los cambios posteriores de tarifas no alteran documentos existentes.

## 7. Criterios de aceptación (FIX-020)

- [x] El cálculo parte del arquetipo base y del catálogo Odoo, sin valores fijos en el frontend.
- [x] El precio final incluye fee de fabricación configurable y es reproducible/determinista en core, BFF y Odoo.
- [x] El cliente solo ve el precio final y desglose comercial agregado, nunca piezas/cortes/operaciones internas.
- [x] El fabricante dispone del desglose completo (materiales, operaciones por centro/tipo, fee, margen) en Odoo/MO/PDF.
- [x] Existen ejemplos documentados y probados contra el catálogo semilla; tests core/BFF/Odoo y documentación actualizados.
- [x] Las divisiones verticales por división horizontal (FIX-023) se incluyen en los costos, piezas y componentes de los ejemplos y de la fabricación.

## 8. Implementación y verificación (FIX-020, 2026-12-24)

- **Core:** `MaterialTypeSpecSchema` añade `operationDurationMinutes`/`costPerHourCents`; `ArchetypeSpecSchema` añade `fabricationFeeFixedCents`; `PricingConfigSchema` añade duraciones/tarifas de ensamblaje y acabados. `bom.ts` calcula `fabricationOperationsCents`, `fabricationFeeFixedCents`, `fabricationFeeCents`, `costTotalCents` y `fabricationOperations[]`; `manufacturing.ts` congela `costs` con `operations[]` y moneda en el snapshot determinista.
- **BFF/Odoo:** `controllers/api.py` serializa tarifas/duraciones desde los centros/tipos de material y ajustes, y los campos de divisiones verticales y respaldo de arquetipos; el precio autoritativo enviado al carrito ya incluye el fee. Odoo actualiza manifiesto `infiniti_configurator` **1.12.0** (migraciones `19.0.1.7.0`, `19.0.1.8.0`, `19.0.1.9.0`, `19.0.1.10.0` y `19.0.1.11.0` para fee fijo, contenido web, divisiones verticales, componentes del theme, respaldo, puertas, precios de referencia y productos de arquetipo) e `infiniti_manufacturing` **1.2.0** (migración `19.0.1.1.0` que completa tarifas/hora de centros y listado total de piezas). El PDF histórico incluye el bloque **Costos de fabricación (uso interno)** y las piezas `División vertical nivel i - j`, `División vertical maletero - j` y `Respaldo` cuando aplican.
- **UI:** el inspector del cliente muestra las filas **Subtotal materiales**, **Fee de fabricación**, **Costo total**, **Margen** y **Total sin impuestos**, sin despiece ni detalle de operaciones. El paso 4 permite configurar **Divisiones verticales por división horizontal** (nivel inferior, repisas y maletero) y el paso 5 **Respaldo trasero** (material/color/tipo y espesor igual al mueble o personalizado; 3 mm habitual).
- **Tests:** `npm run typecheck`, `npm test` (**117/117**: 96 core + 21 BFF; nuevos tests de fee, operaciones multi-tipo, snapshot, divisiones verticales por nivel/maletero, respaldo en geometría/validación/snapshot, cajones en columnas, puertas horizontales/verticales sin solape, validaciones y guardado visual de arquetipos/`referencePriceCents`), `npm run build` y `npm run server:build` en verde.
- **Evidencia real:** `GET /api/v1/catalog` devuelve `fabricationFeeFixedCents=1000` en los arquetipos semilla, tarifas de tipos de material, `pricing.assemblyCostPerHourCents=1500`/`finishingCostPerHourCents=1300`, `defaults.verticalDivisionsPerShelf=1` / límites `0–6` y respaldo requerido con `defaults.backPanelThicknessMm=3` (`defaultBackPanelMaterialId=mel-white-18`); configurador por defecto muestra **464,49 USD** (ejemplo A con 3 divisiones verticales y respaldo) y el arquetipo banco con deep link `?arquetipo=custom_bench` muestra **264,88 USD** (ejemplo C con 2 divisiones y respaldo). Pedido E2E `S00032` / configuración `33` / `WH/MO/00013` (finalizada) guarda `totals_json` y `snapshot_json` con `fabricationFeeCents=3375`, `costTotalCents=35730`, `marginCents=10719`, `totalCents=46449`, operaciones `[melamina 600, ensamblaje 1125, acabados 650]`, 14 piezas (3 divisiones verticales en niveles 1–3 + 4 frentes de cajón en 2 columnas + `Respaldo` de 3 mm) y PDF histórico de 73,2 KB con el desglose. Capturas del instructivo y de administración regeneradas (`06-resumen.png` muestra **667,13 USD** del ejemplo B con fee, 5 divisiones y respaldo).
