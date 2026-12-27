# 03 — Modelo de costeo del mueble y features de pricing

**Estado:** Especificación propuesta para implementar (no iniciada). Forma parte de la **misma versión** que [`02-tipos-mueble-menu-dinamico-y-arquetipos.md`](./02-tipos-mueble-menu-dinamico-y-arquetipos.md).  

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**154/154** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

**Fecha:** 2026-12-26.  
**Ámbito:** Core (`src/core`) / BFF / Odoo `infiniti_configurator` e `infiniti_manufacturing` / UI / PDF / Contenido web / Docs.  
**Prototipo visual:** [`docs/prototipo/tipos-mueble.html`](../prototipo/tipos-mueble.html) — el inspector del cliente ya muestra solo el precio final, sin fee de armado ni margen.  
**Estrategia de entrega:** desarrollo y validación en local; despliegue en la VPS solo tras aprobación manual del entorno `production`.

---

## 1. Evaluación del modelo actual

| Concepto | Implementación actual | Limitación para esta versión |
| --- | --- | --- |
| **Tableros** | `bom.ts` suma `área neta de cada pieza × pricePerM2Cents` del material. | No usa el consumo real del plan de corte: ignora tableros nuevos, kerf, desperdicio, variantes/lotes y retazos reutilizados. |
| **Cantos** | `longitud de bordes canteados × precio/m` del canto del material. | No prevé merma de canto; el costo no se separa por canto/color. |
| **Herrajes** | Un único `hardwareId` para todo el mueble, con cantidad `cajones × columnas`. | No distingue tipo de cajón (correderas, caja, tirador, armado); **no existe herraje para puertas** (bisagras, tiradores, rieles, patas de elevación). |
| **Cajones** | Solo panel frontal y un kit genérico por celda. | No modela caja de cajón, correderas por tipo, tirador, capacidad ni minutos de armado por tipo. |
| **Puertas** | Solo paneles y apertura visual; sin herrajes. | Bisagras, tiradores, correderas/rieles y mecanismos de elevación no afectan precio, peso ni inventario. |
| **Fee de fabricación** | `duración por tipo de material × tarifa de centro + ensamblaje + acabados + fee fijo del arquetipo`; se suma al costo antes del margen. | Es una aproximación por tipo de material, no por operación real ni por tipo de componente; se muestra al cliente como línea **Fee de fabricación**. |
| **Precio final** | `costo_total × (1 + margen%)`; el SPA calcula el precio en el navegador con el catálogo completo. | El catálogo público expone tarifas, margen y fee; el inspector muestra **Tableros, Canto, Herrajes, Subtotal, Fee, Costo total y Margen**. El cliente ve el fee de armado y la estructura de costo. |
| **Referencia de arquetipo** | `buildBom(...).totals.totalCents` guardado como `website_price`/`list_price`. | No existe versión/hash de pricing ni separación entre cotización pública y desglose interno. |

### Lo que ya está bien y conviene conservar

- Todos los cálculos están en `src/core` y son deterministas.
- Todos los importes se manejan en **centavos enteros**.
- El BFF recalcula siempre; el navegador nunca debe fijar el precio autoritativo.
- Existen el optimizador de corte, retazos, tarifas por centro de trabajo, fee fijo por arquetipo, snapshot determinista y PDF histórico.
- Los materiales ya se diferencian por rol (principal, secundario, cubierta, frentes, respaldo, puertas) y se puede costear cada tablero por su material/tipo/espesor.

---

## 2. Modelo de costeo propuesto

### 2.1 Fórmula general

```text
CostoMateriales =
    Σ tableros nuevos consumidos × precio por tablero
  + Σ retazos consumidos × m² × precio_material × offcutValuePct
  + Σ metros lineales de canto × precio/m (con merma configurable)

CostoComponentes =
    Σ cajones (caja + correderas + tirador + armado según tipo de cajón)
  + Σ puertas (bisagras/tiradores/rieles/mecanismos según regla)
  + Σ otros herrajes y accesorios (barras, patas, pasacables, fijaciones, etc.)

CostoFabricación =
    Σ operaciones internas (corte, canteado, taladrado, armado, acabados, embalaje)
      [minutos × tarifa_hora_centro / 60]
  + fee_fijo_interno_del_arquetipo

CostoTotal = CostoMateriales + CostoComponentes + CostoFabricación

Margen = round(CostoTotal × marginPct / 100)

PrecioFinalSinImpuestos = redondear(CostoTotal + Margen, reglaRedondeo)
```

- **Impuestos y envío no se incluyen en este precio**; los calcula Odoo al crear pedido/carrito.
- El **fee de armado y fabricación queda dentro de `CostoTotal` antes del margen** y forma parte del precio unitario final; no es una línea de venta separada.
- La suma de `Tableros + Canto/Cantos + Herrajes + Armado/Fabricación + Margen = Precio final mostrado al cliente`.
- No se duplican conceptos: los paneles de cajas de cajón, puertas/frentes y módulos entran por el costo de tableros; el costo del tipo de cajón agrega solo sus componentes/herrajes propios y su operación de armado.

### 2.2 Tableros: uso real por tablero y retazos

Se incorpora el plan de corte determinista del optimizador a la cotización:

- **Modo principal `used_area` (recomendado):**
  - Se evalúa la configuración con el optimizador de corte ya existente (variantes de tablero, lotes, veta, kerf, retazos disponibles).
  - Se cobran los **m² realmente ocupados por las piezas en cada tablero abierto**:
    - `Σ (ancho_pieza × alto_pieza) de las piezas colocadas en la hoja × pricePerM2Cents` del material (redondeo por hoja al céntimo); nunca el tablero completo.
    - La variante/lote elegido y el número de tableros abiertos se conservan para trazabilidad y operaciones (`per_board`), aunque el costo se limite al área usada.
  - Los **retazos consumidos** se valorizan por su **área usada** × `pricePerM2Cents × offcutValuePct / 100`. `offcutValuePct` es configurable en Odoo (por defecto 100 %; el negocio puede bajarlo si decide bonificar el uso de retazos).
  - El kerf y el área sobrante del tablero no se facturan al cliente con este modo; el sobrante queda disponible como retazo de inventario del taller.
- **Modos legados:**
  - `sheet_usage`: cobra el **tablero completo** abierto por el optimizador (`cost_per_board_cents` o área completa × `pricePerM2Cents`).
  - `net_area`: `área neta de piezas × precio/m²` sin plan de corte; solo comparación/migración.
- **Cantos:** se cobra la longitud real canteada × precio/m del canto correspondiente × `(1 + edgeBandTrimWastePct/100)` (merma configurable, por ejemplo 5 %–10 %); el canto se calcula por pieza y tipo de canto.
- **Color/material/thickness:** el catálogo ya asocia material, tipo y color; el costo se agrupa internamente por material, espesor y variante/lote para auditar el despiece.
- **Doble contabilidad evitada:** no se suman por un lado el área neta y por otro el tablero completo; se elige un solo modo. El BOM de piezas seguirá existiendo para despiece, PDF y fabricación.

### 2.3 Cajones: costo según tipo de cajón

Nuevo modelo/configuración `infiniti.drawer.type` en Odoo, seleccionable por tipo/arquetipo y por configuración cuando aplique:

| Campo | Ejemplos / uso |
| --- | --- |
| `code`, `name` | `standard`, `premium_softclose`, `push_open`, `internal`, `deep`… |
| `slide_hardware_id`, `slide_qty` | Juego de correderas (par) y cantidad por cajón. |
| `handle_hardware_id`, `handle_qty` | Tirador o sistema de apertura por cajón. |
| `box_material_id`, `box_thickness_mm`, `box_height_mm` | Material/espesor de caja y altura de canto; la geometría/BOM debe generar laterales, trasera y fondo de caja si se modela completo. |
| `assembly_duration_minutes` | Minutos de armado/montaje por cajón. |
| `max_width_cm`, `max_load_kg` | Validaciones de compatibilidad. |
| `active` | Disponibilidad en catálogo. |

- Cada **celda de cajón** (`fila × columna`) se valora con su tipo: paneles (tablero/canto por uso real), correderas, tirador, caja y minutos de armado.
- El catálogo expone las opciones públicas del tipo de cajón (sin costos internos); el precio final incluye su costo.
- Los tirantes, topes y patas de apoyo de la caja son herrajes del tipo o componentes de su kit.

### 2.4 Puertas: herrajes y mecanismos

Se define una tabla configurable en Odoo `infiniti.door.hardware.rule` (o modelo equivalente) para calcular cantidad de herrajes por hoja/puerta según:

- Estilo de apertura: `hinged` (batiente), `sliding` (corrediza), `lift_up` (arriba/abatible), `none` (sin puertas).
- Dimensiones/peso de la hoja o vano: alto, ancho, peso estimado.
- Regla de cantidad:
  - **Batiente:** bisagras por hoja según altura (p. ej. `≤ 900 mm: 2`, `≤ 1600 mm: 3`, `> 1600 mm: 4`, configurable) + tirador por hoja; opción con amortiguación.
  - **Corrediza:** kit de riel superior/inferior por vano, rodillos por hoja, guía inferior y amortiguación opcional.
  - **Abatible/elevación:** mecanismo elevador (2 pistones/brazos por hoja) + bisagras/tiradores según regla.
  - **Sin puertas:** sin herrajes de puerta.
- La configuración de puertas (`doors.mode`, apertura, cantidad de hojas) debe concretar el número de hojas/paneles; la regla se evalúa en `src/core` y devuelve líneas de herraje, peso y minutos de montaje.
- Los herrajes de puerta seleccionados (bisagra/tirador/riel) provienen del catálogo de herrajes en Odoo, con precio unitario, peso y producto de inventario.

### 2.5 Fee de armado y operaciones internas

Sustituir el cálculo aproximado por **plantillas de operaciones internas**:

- Operaciones internas típicas:
  - Corte de tableros (por tablero/material o por minutos).
  - Canteado (por metro lineal u hora).
  - Taladrado/CNC (por panel o por operación).
  - Armado de caja/módulo (por módulo, cajón o puerta).
  - Montaje de puertas/cajones (por hoja/cajón).
  - Acabados (por m² canteado/acabado).
  - Embalaje (por mueble, si el negocio lo configura).
- Cada plantilla pertenece a un centro de trabajo (`mrp.workcenter`/`costs_hour`) o a una tarifa configurable en Odoo; se generan líneas internas con `code`, `label`, `minutes`, `costPerHourCents`, `costCents`. La tarifa horaria se deriva del sueldo mensual base configurado en `infiniti.settings` (`labor_monthly_salary` / `labor_monthly_hours`, por defecto 620 USD / 160 h = 3,875 USD/h) y se propaga a operaciones y centros semilla al cambiar el parámetro.
- El **fee de armado** se calculará como la suma de las operaciones de armado/montaje aplicables; el **fee fijo del arquetipo** se conserva como fee interno de preparación/administración.
- Se suman a `CostoTotal` antes del margen y se incluyen en el precio final. **No se muestran al cliente**.

### 2.6 Tratamiento del fee de armado oculto para el cliente

Recomendación principal: **costo interno absorbido en el precio unitario del mueble**, nunca una línea visible de venta.

1. **Precio unitario único:** la línea del carrito/pedido/factura muestra un único precio por mueble configurado (`unitPriceCents`). El fee de armado, fabricación y margen van incluidos dentro de ese importe. El nombre/descripción de la línea no menciona “fee de armado” ni “costo”.
2. **Vista cliente sin desglose interno:** en el configurador, carrito, checkout e invoice al cliente solo se muestra:
   - Precio final sin impuestos (y texto “incluye materiales, herrajes, armado y acabados” si se quiere).
   - Peso estimado y características de la configuración.
   - No se muestran tableros/costo, canto/costo, herrajes/costo, fee de fabricación, costo total ni margen.
3. **Desglose interno solo para el fabricante/administrador:** `totals_json` y `snapshot_json` de Odoo/PDF histórico conservan el desglose completo (tableros, retazos, canto, cajones, puertas, operaciones, fee de armado, fee fijo, margen). El PDF interno del fabricante y la vista de MO en Odoo siguen mostrando **Costos de fabricación (uso interno)**; el cliente nunca recibe ese PDF.
4. **Ocultarlo de verdad, no solo en CSS:** el catálogo público y las respuestas al navegador no deben incluir tarifas internas, margen, fee ni minutos/costos de centros. El cálculo se mueve a un endpoint de presupuesto del BFF (`POST /api/v1/quote`) y al endpoint de carrito (`POST /api/v1/cart`). El BFF/`src/core` trabajan con el catálogo interno; al navegador solo se le devuelve `totalCents`, moneda, peso y avisos públicos. El SPA deja de calcular precios internos con `buildBom`.
5. **Compatibilidad contable:** el ingreso del pedido se reconoce por el precio unitario del mueble; no se crea una línea de venta separada para el fee de armado. La contabilidad analítica puede usar el desglose interno del snapshot/PDF si el negocio lo requiere.
6. **Transparencia comercial opcional (no por defecto):** si más adelante se desea mostrar un desglose al cliente, debe ser un desglose **comercial** con margen y fee ya prorrateados (p. ej. “Estructura / Frentes / Herrajes / Acabados”) y nunca los costos internos reales. En esta versión se recomienda no mostrarlo.

> **Resultado:** el cliente ve exactamente el precio final que incluye uso real de tableros, cajones, herrajes de puertas, armado, fabricación y margen; no ve el costo ni el fee desglosado. El administrador/fabricante conserva la trazabilidad interna.

---

## 3. Administración y datos en Odoo

### 3.1 Modelos nuevos o ampliados

| Modelo | Función |
| --- | --- |
| `infiniti.drawer.type` | Tipos de cajón: correderas, tiradores, caja, minutos de armado, límites de ancho/carga. |
| `infiniti.door.hardware.rule` | Reglas de bisagras/tiradores/rieles/rodillos/mecanismos según estilo y medida de hoja. |
| `infiniti.fabrication.operation` / plantillas de operación | Operaciones internas y minutos/reglas por tipo de componente/mueble; tarifa vía centro de trabajo. |
| `infiniti.hardware` (ampliación FIX-033) | Categoría/rol (`hinge`, `handle`, `slide`, `rod`, `leg`, `grommet`…), precio unitario, peso, unidad, producto de inventario. |
| `infiniti.settings` | `materialCostMode` (`used_area`/`sheet_usage`/`net_area`), `offcutValuePct`, `edgeBandTrimWastePct`, `roundingRule`, `marginPct` (ya existe), parámetros de operaciones y fee. |
| `infiniti.archetype` | Conserva `fabrication_fee_fixed` interno (oculto al cliente) y valores recomendados/límites por tipo. |
| `infiniti.configuration` / `infiniti.despiece.document` | `totals_json`/`snapshot_json` con desglose interno versionado; PDF interno del fabricante. |

### 3.2 Menú de administración

En **Configurador** (solo `base.group_system`):

- **Pricing → Ajustes de costeo:** modo de costo de tableros, valoración de retazos, merma de canto, margen, redondeo, moneda (lectura de compañía).
- **Pricing → Tipos de cajón:** alta/edición, correderas/tiradores, caja, minutos de armado, límites.
- **Pricing → Reglas de puertas:** reglas por estilo/medida y herrajes asociados.
- **Pricing → Operaciones internas:** plantillas, centro/tarifa, duración, aplicación.
- **Pricing → Precios de referencia:** recálculo de arquetipos y productos; informe de diferencias antes de publicar.
- **Configurador → Tipos de mueble:** menú/campos/capacidades por tipo (FIX-031).
- **Configurador → Arquetipos:** presets, límites, materiales, imagen, precio de referencia y fee fijo interno (FIX-032).

### 3.3 Separación de catálogos

- **Catálogo interno (BFF/Odoo):** incluye costos de materiales, tarifas, margen, fee fijo, operaciones, reglas de cajones/puertas, tipos/pasos/campos. Solo viaja por la red interna BFF ↔ Odoo (`/infiniti/api/v1/...` con token).
- **Catálogo público (navegador):** tipos, pasos/campos/etiquetas, opciones públicas, materiales (nombre/color/PBR/tipos, sin precio de costo), herrajes públicos (nombre, sin costo), moneda, validaciones. Nunca incluye `marginPct`, `costPerHourCents`, fee fijo, `pricePerM2Cents`, `unitPriceCents` de costo ni operaciones internas.
- **Respuesta de presupuesto/carrito pública:** `totalCents`, `currency`, `weightKg`, `taxIncluded: false`, mensajes de validación/errores públicos; sin desglose interno.

---

## 4. Features de pricing a implementar

> Continúan la numeración de la misma versión después de `FIX-040` del documento 02. Todas son requisito para dar por cerrada la versión de tipos + pricing.

### FIX-041 — Contrato de pricing determinista y separación público/interno (Hecho en local)
**Objetivo:** definir un motor de pricing desacoplado de la UI, con modelo interno completo y modelo público mínimo, versionado.

**Alcance:**
- Nuevo módulo/estructura en `src/core` (`pricing.ts` o `src/core/pricing/`) con `CostBreakdown` interno (materiales, canto, retazos, cajones, puertas, accesorios, operaciones, fee de armado, fee fijo, subtotal, margen, total, `pricingVersion`) y `PublicQuote` (total, moneda, peso, `taxIncluded: false`, `pricingVersion`).
- `PricingConfig` ampliado con `materialCostMode`, `offcutValuePct`, `edgeBandTrimWastePct`, `roundingRule`, versión de pricing y reglas de operaciones.
- Contrato/moneda en centavos enteros; redondeo determinista; sin floats de negocio.
- Helpers de serialización que garantizan que `PublicQuote` no incluya campos internos.

**Criterios de aceptación:**
- [x] Un mismo estado + catálogo + versión produce el mismo `CostBreakdown` y `PublicQuote`.
- [x] `PublicQuote` no contiene costos, fee, margen, tarifas ni operaciones (test de contrato).
- [x] Tests de redondeo, centavos y moneda.

### FIX-042 — Costo de tableros y cantos por uso real del plan de corte (Hecho en local)
**Objetivo:** costear cada tablero/material según el consumo real del optimizador de corte, no solo el área neta.

**Alcance:**
- Integrar la salida del plan de corte (`optimizeFurnitureCuts`/nesting) al pricing: tableros nuevos abiertos por material/variante/lote, retazos consumidos, kerf/desperdicio y sobrantes.
- `materialCostMode = used_area` (por defecto nuevo), `sheet_usage` y `net_area` (legados/comparación).
- Costo por tablero: `costPerBoardCents` o área del tablero × `pricePerM2Cents`; retazos a `pricePerM2Cents × offcutValuePct`; canto por metro con `edgeBandTrimWastePct`.
- Desglose interno por material, espesor, variante/lote y retazos usados; sin doble conteo.
- Reutilizar el mismo plan determinista para snapshot/PDF.

**Criterios de aceptación:**
- [x] Cambiar tamaño de tablero, kerf o disponibilidad de retazos cambia el costo de forma determinista.
- [x] El costo de tableros nuevos + retazos + canto coincide con el plan de corte y no duplica área neta.
- [x] Tests con dos variantes de tablero, retazo reutilizado y comparación `used_area` vs `sheet_usage` vs `net_area`.

### FIX-043 — Costeo de cajones por tipo de cajón (Hecho en local)
**Objetivo:** que el precio, peso, BOM y fabricación dependan del tipo de cajón elegido, no de un kit genérico.

**Alcance:**
- Modelo Odoo `infiniti.drawer.type` y API/catálogo (público sin costos; interno con costos y reglas).
- Estado/parámetros del tipo de mueble: `drawerTypeId` (u opciones por celda si se requiere); validaciones de ancho/carga.
- Generación de caja de cajón (laterales, trasera, fondo) en geometría/despiece si el tipo la define; herrajes: correderas, tirador, topes; minutos de armado.
- Costo por celda de cajón (fila × columna), integrado en `CostBreakdown` y snapshot/PDF interno.
- Diferenciar cajón estructural, interno, push-open, premium soft-close, etc.

**Criterios de aceptación:**
- [x] Cambiar el tipo de cajón cambia el costo final, el BOM y el peso.
- [x] Los cajones se cuentan por celda real (`filas × columnas`) con su tipo y correderas.
- [x] CRUD/validación en Odoo y datos de inventario (productos) coherentes.

### FIX-044 — Herrajes y mecanismos de puertas en el precio (Hecho en local)
**Objetivo:** calcular herrajes y costo de puertas según estilo de apertura, hojas y dimensiones.

**Alcance:**
- Modelo/reglas Odoo `infiniti.door.hardware.rule` por estilo (`hinged`, `sliding`, `lift_up`, `none`), rangos de alto/ancho/peso y cantidades.
- Cálculo en core: número de hojas/paneles, bisagras por hoja, tiradores, rieles/rodillos/guías, mecanismos de elevación y minutos de montaje.
- Herrajes con precio unitario, peso y producto de inventario; agregación de líneas para BOM/fabricación.
- Aplicación a puertas horizontales/verticales y apertura actual (FIX-026) y a nuevas puertas de closet/esquinero.

**Criterios de aceptación:**
- [x] Una puerta batiente, una corrediza y una abatible generan líneas de herraje distintas y coherentes.
- [x] Cambiar cantidad de puertas, altura o estilo cambia el precio final, peso y snapshot.
- [x] Sin puertas no se añaden herrajes de puerta; no se solapan con cajones.

### FIX-045 — Fee de armado y operaciones internas de fabricación (Hecho en local)
**Objetivo:** calcular el fee de armado/fabricación por operaciones reales y mantenerlo oculto al cliente.

**Alcance:**
- Plantillas de operaciones configurables en Odoo (`infiniti.fabrication.operation`): corte, canteado, taladrado, armado de caja/módulo, montaje de puertas/cajones, acabados, embalaje opcional.
- Tarifas por centro de trabajo/configuración; cálculo de minutos × tarifa por 60 y fee fijo del arquetipo como parte de `CostoFabricación`.
- Nuevas líneas internas de operaciones con componente/módulo de origen; suma a `CostoTotal` antes del margen.
- El fee de armado se marca internamente (`visibility: internal`), nunca se expone en `PublicQuote`, carrito, factura cliente ni UI pública.

**Criterios de aceptación:**
- [x] El precio final contiene el fee de armado/fabricación aunque el cliente no vea ninguna línea de fee.
- [x] El desglose interno muestra operaciones, minutos, tarifas y fee fijo.
- [x] Configurar tarifas/operaciones en Odoo cambia el precio sin tocar código.

### FIX-046 — Precio final, margen, redondeo, versión y precio de referencia (Hecho en local)
**Objetivo:** fijar de forma auditable la transformación de costo total a precio final y su sincronización con Odoo.

**Alcance:**
- `PrecioFinalSinImpuestos = redondear(CostoTotal × (1 + marginPct/100), roundingRule)` con reglas configurables (centavos, 0,05, 0,10, terminación .90/.99 u otra) y redondeo half-up; impuestos siempre fuera.
- Versión/hash de pricing (`pricingVersion`) en catálogo, quote, snapshot y PDF; cambio de tarifas no altera históricos.
- Precio de referencia del arquetipo = `PublicQuote.totalCents` de su configuración recomendada; actualización al guardar arquetipo/tipo/reglas; sincronización con `website_price` y `list_price` del producto.
- Endpoint/informe de recálculo de precios de referencia de arquetipos activos.

**Criterios de aceptación:**
- [x] El precio final mostrado coincide con la fórmula y con el precio autoritativo de Odoo.
- [x] El precio de referencia del arquetipo se recalcula con el nuevo motor y se sincroniza al producto.
- [x] Cambiar tarifas/margen no modifica snapshots de configuraciones anteriores.

### FIX-047 — Presupuesto público en BFF, catálogo sanitizado y UI sin fee (Hecho en local)
**Objetivo:** ocultar de verdad costos, fee y margen del navegador y mostrar solo el precio final en el configurador.

**Alcance:**
- `POST /api/v1/quote` (presupuesto público) que valida, resuelve geometría/corte/pricing en el BFF con catálogo interno y devuelve solo `PublicQuote`.
- `GET /api/v1/catalog` sanitizado: sin `marginPct`, tarifas de centros, costos de materiales/herrajes, fee fijo, duraciones internas ni fórmula de costo; mantener campos públicos necesarios para UI/3D.
- `POST /api/v1/cart` recalcula con el mismo motor y devuelve solo totales públicos; no reenviar `CostBreakdown` al navegador.
- Actualizar UI (`Inspector.tsx`, `CartBar.tsx`, store): precio final desde `/api/v1/quote` (con debounce/caché por hash de estado), estado “Calculando precio…”, sin filas de tableros/canto/herrajes/fee/margen en vista cliente.
- Odoo recibe el `CostBreakdown` interno por su API interna privada y lo congela en `infiniti.configuration`/snapshot/PDF interno; línea de pedido con precio unitario único.
- Tests que fallen si aparecen campos internos en respuestas públicas o en HTML/JS público.

**Criterios de aceptación:**
- [x] El navegador no recibe ni muestra fee de fabricación, margen, tarifas internas ni costos de materiales.
- [x] La UI muestra el precio final sin impuestos y el botón de carrito coincide con el precio autoritativo.
- [x] El cliente no ve “Fee de fabricación”, “Costo total” ni “Margen”; el fabricante sí lo ve en Odoo/PDF interno.
- [x] Quote responde con latencia aceptable (objetivo < 300 ms con catálogo cacheado) y sin errores de consola.

### FIX-048 — Administración Odoo de pricing y desglose interno (Hecho en local)
**Objetivo:** que administradores configuren el modelo de costos desde Odoo y el fabricante consulte el desglose interno.

**Alcance:**
- Modelos/vistas Odoo de `infiniti.drawer.type`, `infiniti.door.hardware.rule`, `infiniti.fabrication.operation`, ampliación de `infiniti.hardware` y ajustes de pricing en `infiniti.settings`.
- Menú **Configurador → Pricing** (solo `base.group_system`, con ACL y validaciones).
- Serialización de configuración de pricing en el catálogo interno del addon; BFF la consume y cachea con TTL.
- Vista/acción interna de desglose de costos en `infiniti.configuration` y en la MO/PDF del fabricante: tableros/retazos usados, canto, cajones, puertas, operaciones internas, fee de armado, fee fijo, margen y precio final; grupos de fabricante autorizados, nunca portal cliente.
- Migración de datos semilla: tipos de cajón, reglas de puertas, operaciones y tarifas por defecto.

**Criterios de aceptación:**
- [x] Un administrador configura un tipo de cajón o regla de puerta y el siguiente presupuesto lo refleja.
- [x] Un usuario no autorizado recibe error de acceso a modelos de pricing.
- [x] El PDF interno muestra el desglose completo; el PDF/cliente no expone costos internos.

### FIX-049 — Migración de precios, pruebas integrales y cierre de la versión (Hecho en local)
**Objetivo:** migrar los precios existentes al nuevo modelo y cerrar la versión con evidencias antes de autorizar el despliegue.

**Alcance:**
- Migración Odoo idempotente: recalcular precios de referencia de todos los arquetipos activos con el nuevo modelo (`used_area`, cajones, puertas, operaciones), generar informe de diferencias respecto a los precios actuales y actualizar `website_price`/productos solo tras confirmación administrativa.
- Migración de estados/catálogo compatibles con tipos (FIX-028…FIX-040) y pricing versionado; no modificar snapshots/históricos existentes.
- Suite de pruebas core/BFF/Odoo/Playwright: costo por tablero/retazo, cajón, puerta, fee de armado oculto, margen/redondeo, catálogo sanitizado, precio final = suma de componentes, PDF interno, E2E local.
- Actualizar documentación (`docs/02-domain-rules.md`, `docs/03-architecture.md`, `docs/10-estimacion-costos-fabricacion.md`, guías de administración y fabricación), ejemplos de precios, capturas del prototipo/configurador.
- No desplegar en la VPS hasta aprobación manual del entorno `production` en GitHub Actions.

**Criterios de aceptación:**
- [x] Informe de diferencias de precios revisado y aprobado antes de publicar nuevos precios de referencia.
- [x] Ningún pedido/configuración histórica cambia su `totalCents` congelado.
- [x] `npm run typecheck`, `npm test`, `npm run build`, `npm run server:build`, pruebas Odoo y E2E local en verde.
- [x] Cliente final ve solo precio final; fabricante ve desglose completo; fee de armado oculto en UI/API pública/facturación cliente.
- [x] Documentación y capturas actualizadas; despliegue pendiente de autorización.

---

## 5. Orden y dependencias de pricing

| Orden | Feature | Depende de |
| --- | --- | --- |
| 1 | FIX-041 Contrato de pricing y separación público/interno | — |
| 2 | FIX-042 Tableros/cantos por uso real | FIX-041 |
| 3 | FIX-043 Tipos de cajón | FIX-031, FIX-032, FIX-033, FIX-041 |
| 4 | FIX-044 Herrajes de puertas | FIX-041, FIX-043 |
| 5 | FIX-045 Fee de armado y operaciones internas | FIX-041 |
| 6 | FIX-046 Precio final, margen, redondeo y referencia | FIX-041…FIX-045 |
| 7 | FIX-047 Presupuesto público, catálogo sanitizado y UI | FIX-041, FIX-046 |
| 8 | FIX-048 Administración Odoo de pricing y desglose interno | FIX-042…FIX-046 |
| 9 | FIX-049 Migración de precios, pruebas y cierre | FIX-041…FIX-048 |

Las features de tipos de mueble (`FIX-028`…`FIX-040`) y las de pricing (`FIX-041`…`FIX-049`) forman una sola entrega de versión. El desarrollo será local y el despliegue en la VPS quedará bloqueado hasta la aprobación manual del entorno `production`.

---

## 6. Fuera de alcance de pricing en esta versión

- Facturación separada del fee de armado o asientos contables analíticos automáticos.
- Descuento automático al cliente por retazos sobrantes generados en el mismo pedido (solo se valorizan retazos consumidos).
- Desglose comercial opcional al cliente con categorías retail; se deja para una iteración posterior.
- Precios dinámicos por demanda, cupones, promociones o tarifas por volumen (Odoo pricelists estándar fuera del configurador).
- Costeo por coste real de nómina/minuto a minuto; se usan tarifas/hora y plantillas configurables.
