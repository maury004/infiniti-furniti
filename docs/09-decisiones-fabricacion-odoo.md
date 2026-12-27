# 09 — Decisiones previas a la fabricación bajo demanda en Odoo

- **Estado:** aceptada e implementada (2026-12-24) como base de ADR-002; se aplicaron las recomendaciones de D-01 a D-13 en el addon `infiniti_manufacturing` (v1.1.0 con tarifas/hora de centros, FIX-020) y en `src/core`/BFF.
- **Fecha:** 2026-12-24.

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**154/154** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Alcance:** fabricación bajo demanda de muebles vendidos en Odoo 19 Community: variantes fabricables, BOM, despiece histórico en PDF, venta → orden de fabricación, centros/operaciones por tipo de material, empleados responsables, estados, consumos, inventario terminado y entrega trazable.
- **Base funcional:** especificación de la siguiente versión recibida para este análisis (documento no versionado en Git).
- **Relacionados:** [`08-next-steps.md`](./08-next-steps.md) (listado FIX-008 a FIX-016), [`06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md) (ADR-001), [`07-despliegue-docker.md`](./07-despliegue-docker.md).

## 1. Punto de partida verificado

- El addon actual `infiniti_configurator` v1.5.0 depende solo de `base`, `sale` y `website_sale`; no se ha integrado todavía con `mrp`, `stock`, `hr`, `sale_management`, `sale_stock` ni `sale_mrp`.
- La imagen `odoo:19.0` del entorno Docker **sí incluye** los módulos estándar de Community `mrp`, `stock`, `hr`, `sale_management`, `purchase`, `sale_stock`, `sale_mrp` y `account`, además de `wkhtmltopdf` 0.12.6.1 para informes PDF.
- El despiece y el plan de corte se calculan de forma determinista en `src/core/` (`bom.ts`, `nesting.ts`) y se muestran en la UI 2D. **No existe en el repositorio un addon Odoo separado de despiece**; `infiniti_configurator` solo guarda catálogo, `infiniti.configuration` (`config_json`, `totals_json`, precio, versión de catálogo), `infiniti.offcut` (retazos) y la línea de carrito.
- `infiniti.configuration` **no conserva** hoy el plan de corte, los componentes de fabricación ni una copia PDF; si el catálogo o el estado cambian después, el despiece no queda congelado.
- Los materiales, cantos y herrajes del catálogo (`infiniti.material`, `infiniti.edgeband`, `infiniti.hardware`) **no están vinculados** a `product.product` ni a existencias de `stock`.
- En Odoo 19, `mrp.production.state`, `mrp.workorder.state` y `mrp.production.is_planned` son campos calculados/estándar; los tiempos de trabajo (`mrp.workcenter.productivity`) se registran por usuario (`res.users`), no por `hr.employee`.
- El navegador nunca fija precios: el BFF valida y recalcula con `src/core/` y envía el precio unitario a Odoo, que aplica impuestos.

## 2. Resumen de decisiones

| ID | Decisión | Recomendación | Bloquea |
| --- | --- | --- | --- |
| [D-01](#d-01--qué-es-el-módulo-de-despiece-existente) | Qué es el «módulo de despiece existente» | Reutilizar `src/core/` + addon propio si no hay addon externo | FIX-009, 010, 012, 014 |
| [D-02](#d-02--modelo-comercial-del-mueble-vendido-y-variantes) | Modelo comercial del mueble y variantes | Plantilla «Mueble configurado» + variante/BOM por configuración única | FIX-009, 011 |
| [D-03](#d-03--productos-de-inventario-unidades-de-medida-y-consumo) | Productos de inventario, UoM y consumo | Materiales en m², canto en m, herraje en ud; retazos fuera de stock en fase 1 | FIX-008, 009, 014 |
| [D-04](#d-04--enlace-del-catálogo-con-productos-odoo-y-costes) | Enlace catálogo ↔ productos y costes | Alta/vinculación automática idempotente; coste explícito en Odoo | FIX-008, 009 |
| [D-05](#d-05--ruta-de-venta-a-orden-de-fabricación-y-abastecimiento) | Ruta venta → MO y abastecimiento | Ruta estándar MTO + Manufactura; sin planificación ni compras automáticas en fase 1 | FIX-011, 014 |
| [D-06](#d-06--momento-y-contenido-del-snapshot-del-despiece) | Cuándo y qué se congela del despiece | Congelar snapshot canónico en «Añadir al carrito» | FIX-009, 010, 011 |
| [D-07](#d-07--generación-y-almacenamiento-del-pdf-inmutable) | Generación y custodia del PDF inmutable | Informe QWeb en Odoo + copia binaria con SHA-256 y adjunto de solo lectura en la MO | FIX-010 |
| [D-08](#d-08--centros-de-trabajo-y-mapeo-del-tipo-de-material-a-operación) | Centros y mapeo tipo de material → operación | 6 centros semilla + mapeo configurable en `infiniti.material.type` + operaciones en el BOM de la variante | FIX-012 |
| [D-09](#d-09--estados-de-negocio-y-avance) | Estados de negocio | Estados nativos + estado de negocio calculado y buscable, sin duplicar la máquina de estados | FIX-013, 014 |
| [D-10](#d-10--interfaz-de-taller-e-identidad-de-los-operarios) | Interfaz de taller e identidad de operarios | Backend Odoo extendido en fase 1; operarios con usuario Odoo vinculado a `hr.employee` | FIX-013 |
| [D-11](#d-11--permisos-grupos-y-multiempresa) | Permisos, grupos y multiempresa | Catálogo solo `base.group_system`; grupos propios de producción; una empresa salvo confirmación | FIX-013, 015 |
| [D-12](#d-12--estructura-del-addon-versión-y-migraciones) | Estructura del addon y migraciones | Nuevo addon `infiniti_manufacturing` dependiente de `infiniti_configurator` | FIX-008 a 015 |
| [D-13](#d-13--consumos-cierre-retazos-y-entrega) | Consumos, cierre, retazos y entrega | Consumo estándar desde BOM ajustable antes de cerrar; sin lotes obligatorios en fase 1 | FIX-014 |

## 3. Decisiones detalladas

### D-01 — ¿Qué es el «módulo de despiece existente»?

**Contexto:** la especificación pide «consultar el despiece del módulo existente» y «extensión del módulo de despiece ya instalado», pero en el repositorio el despiece es el cálculo determinista de `src/core/` + visor 2D. No hay un addon Odoo de despiece.

**Opciones:**

- **A. No hay addon externo (recomendada si se confirma):** el despiece «existente» es el cálculo de `src/core/` y su persistencia se añade al ecosistema propio (`infiniti_configurator` / `infiniti_manufacturing`). No se reconstruye el motor de corte; solo se congela y documenta su resultado.
- **B. Existe un addon de despiece ya instalado fuera del repositorio:** hay que identificar nombre técnico, versión, repo/licencia, modelos, campos, API y si ya genera PDF. La integración lo tomaría como dependencia y solo lo extendería para el histórico y el vínculo con fabricación.

**Pregunta:** ¿el cliente tiene instalado un módulo de despiece distinto de `infiniti_configurator`? Si la respuesta es sí, compartir nombre técnico, versión y una copia/rama del módulo.

**Recomendación:** opción A si no existe un addon externo. Si existe, opción B y replantear el alcance de FIX-009/010/012 para no duplicar el modelo de piezas.

---

### D-02 — Modelo comercial del mueble vendido y variantes

**Contexto:** las medidas son continuas (cm), por lo que una plantilla con atributos discretos de ancho/alto/fondo generaría una explosión de variantes. La ruta estándar MTO + Manufactura de Odoo necesita un `product.product` almacenable con BOM.

**Opciones:**

- **A. Plantilla «Mueble configurado» + variante por configuración única (recomendada):** una plantilla almacenable con ruta **Fabricar** y un atributo técnico «Configuración»; el BFF envía un hash determinista del estado+catálogo y Odoo crea/reutiliza la variante `product.product` con su `mrp.bom` específico (`mrp.bom.product_id` = variante). El mueble terminado es el producto que ingresa a inventario. La variante se oculta de la tienda pública y se usa para trazabilidad interna.
- **B. Una plantilla por arquetipo con atributos discretos:** ancho/alto/fondo/color/material como atributos estándar. Solo es viable si se limitan las medidas a una lista cerrada de variantes; no cubre el configurador continuo actual.
- **C. Mantener un único producto configurable genérico:** el producto vendido sigue siendo `INFINITI-CUSTOM-FURNITURE` y el BOM/MO se crean a nivel de configuración sin variante propia. Menos datos maestros, pero el inventario de terminados y las MO estándar quedan menos trazables y exigen personalización sobre `mrp`.

**Sub-decisión de precio:** mantener el precio sin impuestos calculado por el BFF en la línea del pedido (`price_unit`) y que Odoo siga aplicando impuestos, moneda y facturación; no usar la lista de precios del producto para fijar el precio del mueble configurado. Confirmar si se quieren permitir descuentos/recargos manuales en el pedido.

**Recomendación:** opción A. El mismo estado JSON y catálogo debe producir la misma clave de configuración, variante y BOM (idempotencia y determinismo). Confirmar también si dos pedidos idénticos deben compartir variante/BOM (recomendado: sí, reutilizar por hash).

**Bloquea:** FIX-009, FIX-011.

---

### D-03 — Productos de inventario, unidades de medida y consumo

**Contexto:** la especificación pide materiales registrados como productos (plancha de melamina, MDF, canto PVC, tornillos, bisagras) y consumos trazables. El plan de corte actual trabaja con piezas, tableros de distintas variantes/lotes y retazos (`infiniti.offcut`).

**Opciones para tableros/materiales:**

- **A. Materiales en m² (recomendada):** un `product.product` almacenable por material del catálogo (p. ej. melamina blanca 18 mm), UoM `m²`; consumo = superficie de tablero realmente empleada según el plan de corte (tableros nuevos y, si se integran, retazos usados), incluyendo el desperdicio/kerf del tablero abierto. Canto en metros (`m`), herraje en unidades (`ud`). Las variantes de tablero/lote (`infiniti.board.size`) pueden seguir siendo información de catálogo o lotes opcionales.
- **B. Tableros por unidad (`tablero`):** un producto (o variante) por material y tamaño de tablero; consumo = número de tableros nuevos abiertos. Es más intuitivo para almacén que cuenta planchas, pero los retazos usados y el corte parcial exigen un producto/unidad adicional o lotes.
- **C. Híbrido:** materiales en m² y registro opcional de lote/serial por tablero para trazabilidad fina; más trabajo de configuración.

**Retazos/sobrantes:** definir si los retazos de `infiniti.offcut` forman parte del inventario Odoo (`stock.quant`/lotes) o siguen siendo solo una ayuda del optimizador. Si el plan de corte usa retazos que no descuentan stock, el consumo teórico de tableros nuevos quedaría sobrevalorado.

**Recomendación:** opción A; canto en metros, herraje en unidades; en fase 1 los retazos permanecen como ayuda de corte (`infiniti.offcut`) sin inventario valorado, salvo que el negocio quiera contarlos en almacén. Definir que el consumo de una MO se calcula desde el plan de corte grabado en el snapshot, no desde la suma de piezas sin kerf.

**Bloquea:** FIX-008, FIX-009, FIX-014.

---

### D-04 — Enlace del catálogo con productos Odoo y costes

**Contexto:** los modelos de catálogo no tienen hoy `product_id`; el precio `price_per_m2` del material es la base que usa `src/core/` para costear y luego aplicar margen, pero Odoo necesita un coste de inventario (`standard_price`) y una valoración coherente.

**Opciones:**

- **A. Alta/vinculación automática idempotente (recomendada):** al instalar/migrar y al crear un material/canto/herraje se crea o enlaza un `product.product` almacenable con referencia interna basada en el código (`INF-...`), categoría de inventario, UoM y coste. Un campo `product_id` permite sustituir el producto por uno existente del ERP. Las vistas de administración muestran el enlace y el stock.
- **B. Vinculación manual:** el administrador debe crear los productos en Inventario y enlazarlos en el Configurador; el addon no crea productos. Más control contable, pero la instalación no queda operativa sin trabajo previo.

**Coste:** confirmar si `price_per_m2` (y `price_per_meter` del canto / `unit_price` del herraje) es **coste sin margen** o **precio de venta**. Si es coste, puede alimentar `standard_price`; si es precio de venta, hay que añadir campos de coste separados y no reutilizarlos como coste de inventario. Definir categoría de producto, método de valoración y si se sincroniza el coste al cambiar el catálogo o se deja solo como valor inicial.

**Recomendación:** opción A; mapear `price_per_m2`/`price_per_meter`/coste del herraje a coste de inventario solo si el negocio confirma que son costes. Si son precios de venta, añadir `cost_per_unit` explícito. Referencia interna desde el código, sin duplicar productos ya enlazados; los inactivos se archivan, no se borran.

**Bloquea:** FIX-008, FIX-009.

---

### D-05 — Ruta de venta a orden de fabricación y abastecimiento

**Contexto:** la especificación pide confirmar la venta y que la ruta configurada genere la orden de fabricación. `odoo:19.0` incluye `sale_mrp`, `sale_stock` y `mrp`.

**Opciones:**

- **A. Ruta estándar MTO + Manufactura (recomendada):** la variante fabricable tiene ruta «Fabricar» (MTO + Manufactura) y BOM; al confirmar el pedido, la regla de stock estándar crea la MO confirmada. `sale_mrp` aporta el vínculo nativo pedido ↔ MO. La MO se planifica manualmente (botón **Planificar** de Odoo) y no se generan compras automáticas; la disponibilidad se muestra con el estado estándar de componentes.
- **B. Hook propio al confirmar el pedido:** un método del addon crea la MO explícitamente. Da más control sobre errores, pero duplica la lógica estándar de reglas de stock y es más frágil ante cambios de rutas/almacenes.
- **C. Creación manual de la MO desde el pedido:** cumple «generar mediante ruta configurada» solo parcialmente; descartada salvo que el negocio quiera revisión manual previa.

**Reglas a confirmar:** ¿la MO debe quedar confirmada o planificada automáticamente? ¿debe generar propuestas de compra (`purchase`) cuando falten materiales o solo mostrar la falta? ¿qué ocurre si falta BOM/despiece válido al confirmar: bloquear la confirmación con un error claro o permitirla y dejar la MO marcada? ¿se cancela la MO si se cancela el pedido? ¿se permiten entregas parciales/backorders?

**Recomendación:** opción A; MO confirmada sin planificar ni comprar automáticamente en fase 1; bloquear la confirmación si falta BOM o snapshot de despiece válido; cancelar MO en borrador/confirmada al cancelar el pedido si no ha iniciado fabricación. Alinear almacén/rutas estándar de Odoo (fabricación en 1 paso y entrega en 1 paso salvo que ya usen otra configuración).

**Bloquea:** FIX-011, FIX-014.

---

### D-06 — Momento y contenido del snapshot del despiece

**Contexto:** hoy el despiece se recalcula con el catálogo vivo. Si el catálogo cambia entre «Añadir al carrito» y la confirmación/fabricación, el despiece podría no coincidir con lo vendido. La especificación exige una copia histórica inmutable adjunta a la fabricación.

**Opciones:**

- **A. Congelar en «Añadir al carrito» desde el BFF (recomendada):** el BFF ya recalcula estado, geometría, BOM, corte y totales. En la misma petición de carrito genera un snapshot canónico determinista (JSON) con el plan de corte, componentes, materiales, cantos, herrajes, versión de catálogo y hash, y lo envía a Odoo junto con la configuración. La copia no cambia aunque después cambie el catálogo o la configuración. El PDF se genera una sola vez a partir de ese snapshot al crear la MO (o en el carrito, según D-07).
- **B. Congelar al confirmar el pedido:** recalcular con el catálogo del momento de confirmar. Si el catálogo cambió desde el carrito, el despiece histórico puede diferir de lo cotizado; requiere conservar una versión de catálogo por configuración.
- **C. Congelar al crear la MO:** es lo más tardío; no garantiza fidelidad con lo vendido si el catálogo cambió entre venta y fabricación.

**Contenido mínimo propuesto:** `schemaVersion`, `configUuid`, versión de catálogo, arquetipo, dimensiones, materiales resueltos (id, código, tipo, color, espesor, dimensiones de tablero), piezas (id, etiqueta, material, largo, ancho, espesor, veta, cantos y tipo de canto), resumen de tableros/layout de corte, cantos (metros), herrajes (cantidad), componentes por UoM y hash SHA-256 del JSON canónico. Los importes pueden quedar fuera del documento de fabricación (viven en el pedido), o incluirse si el negocio lo pide.

**Recomendación:** opción A, con snapshot sin precios y con el layout de corte incluido (no solo la tabla de piezas), para poder reproducir el PDF aunque el catálogo cambie. Los estados guardados en el carrito sin snapshot (pedidos antiguos) podrán generarlo al migrar si el catálogo original está disponible; si no, quedarán marcados como sin snapshot histórico.

**Bloquea:** FIX-009, FIX-010, FIX-011.

---

### D-07 — Generación y almacenamiento del PDF inmutable

**Contexto:** la especificación pide adjuntar una copia inmutable, preferentemente PDF, a la fabricación y que cambios posteriores del original no la modifiquen. El entorno Odoo dispone de `wkhtmltopdf` y el BFF conoce el layout 2D.

**Opciones:**

- **A. Informe QWeb en Odoo desde el snapshot (recomendada):** un modelo `infiniti.despiece.document` guarda el JSON canónico, hash SHA-256, versión y el binario PDF; al crear la MO se genera el PDF con un informe QWeb (tabla de piezas, materiales, cantos, herrajes, resumen/layout de tableros y observaciones) y se registra una copia `ir.attachment` en la MO. Odoo ya tiene el motor de informes y el adjunto queda dentro de la ficha de fabricación.
- **B. PDF generado en el BFF:** añadir una librería PDF en Node y enviar el binario a Odoo en el momento del carrito/confirmación. Permite dibujar el layout 2D con más libertad, pero añade dependencia, tamaño de payload y reintentos; el adjunto debe subirse igualmente a Odoo.

**Inmutabilidad:** el documento de snapshot no se edita ni se sobrescribe; cada regeneración crea una versión nueva solo si se solicita explícitamente y nunca sustituye el adjunto histórico de una MO existente. Proteger el adjunto con reglas de modelo/override de `ir.attachment` para bloquear escritura/borrado desde la UI (un administrador de BD siempre puede alterarlo; documentar esa limitación). Guardar además el hash y la versión en campos de la MO para verificar integridad.

**Visibilidad:** recomendación: documento interno de producción (no publicarlo en el portal del cliente). Confirmar si el cliente debe poder descargar el despiece desde el pedido.

**Recomendación:** opción A; PDF con marca de agua/versión/fecha/hash y sin datos personales ni precios; una copia adjunta por MO, consultable con un botón **Despiece** en la MO.

**Bloquea:** FIX-010.

---

### D-08 — Centros de trabajo y mapeo del tipo de material a operación

**Contexto:** la especificación propone 6 centros (Producción Melamina, Producción MDF, Producción Madera, Producción Metal, Ensamblaje, Acabados) y que el tipo de material dirija la operación al centro correspondiente. Indica que las operaciones pueden configurarse en la BOM y que elegir operaciones dinámicamente según cada línea del despiece es una personalización.

**Opciones:**

- **A. Operaciones generadas en el BOM de la variante (recomendada):** crear los 6 centros como datos semilla por empresa (`mrp.workcenter`) con código, calendario/capacidad estándar. Añadir mapeo administrable en `infiniti.material.type` (o modelo `infiniti.material.type.routing` si un tipo puede disparar varias operaciones) con centro, nombre de operación, secuencia y duración estimada. Al construir el BOM de la configuración se añaden operaciones estándar `mrp.routing.workcenter` para los tipos de material presentes en el despiece (p. ej. Corte Melamina → Producción Melamina; Corte MDF → Producción MDF; Estructura → Producción Metal), más **Ensamblaje** (centro Ensamblaje) y **Acabados/Canteado** (centro Acabados) cuando corresponda. Odoo crea las workorders estándar en esos centros. Varias operaciones/centros por MO salen gratis.
- **B. Operaciones estáticas por arquetipo/BOM:** configurar manualmente las operaciones en una BOM de plantilla. Menos código, pero no refleja qué tipos de material usa cada configuración concreta.
- **C. Crear workorders a medida desde cada línea del despiece:** máxima granularidad por pieza, pero duplica la generación estándar de `mrp.workorder` y complica la planificación; no recomendado para fase 1.

**Reglas a confirmar:** ¿un tipo de material puede generar más de una operación? ¿Acabados se crea siempre o solo si hay canto/acabado? ¿Ensamblaje se crea siempre para todo mueble? ¿Duración estimada por operación (minutos fijos o por pieza) y calendario/capacidad de cada centro? ¿Los centros se crean por empresa/almacén? ¿El mapeo se administra desde **Configurador** (solo administradores) o desde **Manufactura**?

**Recomendación:** opción A con mapeo desde **Configurador** (administradores) y centros semilla por empresa; Ensamblaje siempre, Acabados solo si hay canto o tipo de acabado, Corte/Transformación por cada tipo de material presente. Duraciones iniciales estándar configurables (p. ej. 30–60 min) sin planificación finita avanzada.

**Bloquea:** FIX-012.

---

### D-09 — Estados de negocio y avance

**Contexto:** la especificación desea `Pendiente → Planificada → Asignada → En proceso → Finalizada` con `Cancelada` como salida alternativa, y avance consultable. En Odoo 19 los estados nativos son calculados y no se escriben directamente (`mrp.production`: draft/confirmed/progress/to_close/done/cancel; `mrp.workorder`: blocked/ready/progress/done/cancel).

**Opciones:**

- **A. Estados nativos + estado de negocio calculado y buscable (recomendada):** no se sustituye la máquina de estados estándar. Campos calculados `infiniti_business_state` (y `infiniti_progress_pct`) en MO y workorder, con búsqueda/agrupación para vistas y filtros. Mapeo propuesto para MO: **Pendiente** = borrador/confirmada sin planificar; **Planificada** = confirmada y `is_planned`/operaciones planificadas; **Asignada** = planificada y todas las workorders activas con responsable asignado; **En proceso** = estado nativo `progress` o alguna workorder iniciada; **Finalizada** = `done`; **Cancelada** = `cancel`. Para workorder: Pendiente sin fechas ni responsable; Planificada con fechas; Asignada con responsable; En proceso `progress`; Finalizada `done`; Cancelada `cancel` (definir precedencia en casos combinados).
- **B. Campo de estado propio almacenado:** máquina paralela sincronizada por hooks con etiquetas exactas. Da control literal, pero puede desincronizarse con los estados nativos y rompe cálculos estándar de avance/cierre; solo si el negocio exige que «Asignada» sea un estado persistente con transiciones auditadas.

**Preguntas:** ¿«Asignada» significa que la MO tiene **al menos** una workorder asignada o **todas**? ¿«Planificada» equivale a pulsar **Planificar** en Odoo (fechas de operaciones) o basta con fechas del pedido? ¿El avance se calcula por workorders finalizadas, por cantidad producida (`qty_produced`) o por tiempo real vs estimado? ¿Se requiere auditoría/historial de cambios de estado?

**Recomendación:** opción A, con avance compuesto documentado (workorders finalizadas / total y `qty_produced` de la MO) y sin estados personalizados almacenados en fase 1.

**Bloquea:** FIX-013, FIX-014.

---

### D-10 — Interfaz de taller e identidad de los operarios

**Contexto:** la especificación pide asignar empleado responsable por workorder, varios trabajos por empleado, filtrar por empleado/centro y registrar inicio/fin. En Odoo el registro de tiempos usa `res.users`; `hr.employee` puede existir sin usuario y su `user_id` está relacionado con el recurso.

**Opciones de interfaz:**

- **A. Backend Odoo extendido (recomendada fase 1):** vistas lista/kanban/formulario de workorders con responsable, filtros/agrupaciones por empleado, centro y estado de negocio; acciones de asignar/reasignar y botones estándar **Iniciar**/**Finalizar**; menú **Fabricación → Órdenes de trabajo** y **Mi trabajo**. Sin nueva pantalla que mantener.
- **B. Pantalla de taller propia (`/taller/` o similar):** tablet/PWA con botones grandes, selección de operario y filtros; más cómoda en fábrica, pero requiere autenticación propia, endpoints adicionales y pruebas; puede llegar en una segunda iteración.
- **C. Kiosco público con token/PIN:** acceso rápido sin usuario Odoo por operario; riesgo de seguridad y de atribución si se comparte el dispositivo; no recomendado sin requisitos claros.

**Identidad de operarios:**

- ¿Cada empleado de taller tendrá usuario Odoo (`res.users`) para iniciar/finalizar? **Recomendado:** sí, usuario interno (no administrador) vinculado a su `hr.employee`, para que el tiempo quede atribuido con la lógica estándar de Odoo.
- Si no habrá usuario por empleado: ¿un supervisor inicia/finaliza «en nombre de» el empleado seleccionado? Eso exige un registro de tiempo/empleado propio o extender `mrp.workcenter.productivity` (que usa `user_id`), y no debe confundirse con la asignación.
- Definir si hay **un responsable** por workorder (recomendado) o varios, si se permite reasignar en curso y si cualquier operario puede colaborar/iniciar o solo el responsable.

**Recomendación:** opción A; un responsable `infiniti_employee_id` por workorder, operarios con usuario Odoo vinculado, filtros de pendientes/en ejecución por centro y «Mis trabajos», botones estándar de inicio/fin; valorar pantalla de taller dedicada después de validar el flujo.

**Bloquea:** FIX-013.

---

### D-11 — Permisos, grupos y multiempresa

**Contexto:** actualmente el catálogo y todos los menús **Configurador** están restringidos a `base.group_system`; los usuarios internos no administradores no ven ni leen esos modelos. La nueva área productiva necesita que operarios/supervisores usen workorders sin acceder a la configuración comercial ni a precios/costes si no corresponde.

**Opciones de permisos:**

- **A. Grupos propios de producción (recomendada):** `group_infiniti_production_manager` (ve/planifica/asigna todo, configura mapeo si se decide) y `group_infiniti_operator` (ve e inicia/finaliza sus workorders y las de su centro). Apoyarse en visibilidad estándar de `mrp`/`stock` sin conceder administración; reglas de registro para workorders, documentos de despiece y adjuntos. El catálogo sigue solo para `base.group_system`.
- **B. Reutilizar grupos estándar `mrp.group_mrp_user` / `mrp.group_mrp_manager`:** menos grupos nuevos, pero suele otorgar más visibilidad de costes/stock y mezcla permisos de fabricación con los del configurador.

**Multiempresa:** `infiniti.settings` es un singleton lógico sin `company_id`; los centros, almacenes y MOs de Odoo sí son multiempresa. Definir si el cliente opera una sola empresa/almacén (recomendado para fase 1) o varias. Si son varias: añadir `company_id` a nuevos modelos/relaciones, reglas multiempresa, centros y ajustes por empresa, y probar cambio de compañía. Si es una sola, documentar la restricción/constraint para evitar comportamientos ambiguos.

**Moneda/idioma:** mantener moneda de la empresa, impuestos de Odoo y catálogo en español; no se amplía a multi-moneda ni traducción completa salvo petición.

**Recomendación:** opción A; una empresa en fase 1, con diseño de campos/reglas preparado para añadir `company_id` sin migración destructiva si se confirma multiempresa más adelante.

**Bloquea:** FIX-013, FIX-015.

---

### D-12 — Estructura del addon, versión y migraciones

**Contexto:** la especificación habla de extender el módulo de despiece existente. En el repositorio convive un único addon `infiniti_configurator` v1.5.0 (catálogo, configuraciones, carrito, tema, retazos).

**Opciones:**

- **A. Nuevo addon `infiniti_manufacturing` (recomendada si D-01 elige el camino propio):** depende de `infiniti_configurator` y de los módulos estándar `sale_management`, `sale_stock`, `sale_mrp`, `stock`, `mrp`, `hr`; hereda modelos del configurador y de `mrp`/`stock`/`hr` y añade sus propios modelos/vistas/datos. Mantiene `infiniti_configurator` ligero para quien solo vende con configurador; el montaje Docker pasa a tener dos addons y `-i website_sale,infiniti_configurator,infiniti_manufacturing`.
- **B. Extender `infiniti_configurator`:** un solo addon y una sola migración, pero obliga a instalar `mrp`/`hr`/`stock` en todos los despliegues y mezcla responsabilidades (catálogo/ecommerce con fabricación). Más sencillo operativamente si el cliente solo tiene un despliegue integrado.
- Si D-01 elige un addon de despiece externo, la extensión debe ir allí o en un addon que dependa de ambos.

**Migraciones y pruebas:** versionar manifiesto con migración idempotente desde v1.5.0 (semilla de productos/centros/mapeo sin pisar datos existentes), probar tanto base nueva como actualización `-u`, actualizar `docker-compose.yml`/documentación y añadir pruebas de modelos/permisos + smoke de integración (RPC/HTTP real contra Odoo 19), además de los tests de `src/core/` y BFF.

**Recomendación:** opción A (`infiniti_manufacturing`) por separación de responsabilidades, salvo que el cliente prefiera explícitamente un único addon. Definir ahora porque condiciona nombres de rutas, manifiestos y archivos de todos los fixes.

**Bloquea:** FIX-008 a FIX-015.

---

### D-13 — Consumos, cierre, retazos y entrega

**Contexto:** la especificación pide finalizar la fabricación tras completar las operaciones y registrar consumos, ingresar el producto terminado y preparar la entrega. Odoo ya consume componentes al cerrar una MO según su BOM y genera el movimiento de producto terminado y la entrega del pedido con `sale_mrp`.

**Opciones de consumo:**

- **A. Consumo estándar desde BOM con ajuste antes de cerrar (recomendada):** las cantidades de materias primas/cantos/herrajes se calculan en el snapshot y se plasman en el BOM; al cerrar la MO se consumen automáticamente. El operario puede ajustar cantidades reales/desperdicio antes de validar (tabla de consumo estándar de Odoo). No se exige escaneo ni pesaje en fase 1.
- **B. Consumo manual obligatorio:** cada componente se registra a mano (escaneo/entrada de cantidades) antes de cerrar; más trazabilidad real, pero mucha más UX y validaciones en taller.
- **C. Consumo automático + registro obligatorio de reales y desviaciones:** intermedio; útil si quieren control de mermas por operario.

**Lotes/seriales y retazos:** decidir si el tablero y/o el mueble terminado requieren lote/serial para trazabilidad, si se registran retazos nuevos en `infiniti.offcut`/stock al cerrar y si las entregas parciales/backorders están permitidas.

**Preguntas:** ¿basta el consumo teórico del BOM o el taller debe declarar consumo real? ¿Se requiere lote/serial? ¿El inventario terminado debe valorarse (coste de fabricación) o solo controlar cantidades? ¿La entrega se hace siempre completa o se admiten entregas parciales? ¿Actualizar automáticamente los retazos disponibles tras despiece?

**Recomendación:** opción A; sin lotes obligatorios en fase 1 (campo opcional si el negocio lo pide); producto terminado almacenable con movimiento estándar de Odoo; retazos fuera de la valoración de stock en fase 1 (o actualización opcional de `infiniti.offcut` como ayuda de corte); entrega estándar del pedido con backorder permitido solo si el operario lo elige.

**Bloquea:** FIX-014.

## 4. Decisiones mínimas para arrancar

Antes de empezar **FIX-008** (productos de inventario):

1. **D-01:** confirmar que no hay un addon de despiece externo (o entregarlo).
2. **D-03:** UoM de tableros (m² vs tablero) y tratamiento de retazos.
3. **D-04:** si `price_per_m2`/canto/herraje son coste o precio de venta, y si se auto-crean productos.
4. **D-12:** extender `infiniti_configurator` o crear `infiniti_manufacturing`.
5. **D-11:** una empresa o multiempresa (condiciona campos y reglas).

Antes de **FIX-009/010**:

6. **D-02:** variante por configuración única y política de precios.
7. **D-06/D-07:** congelar snapshot en el carrito y PDF QWeb en Odoo.

Antes de **FIX-011/012/013**:

8. **D-05:** ruta estándar MTO+Manufactura y comportamiento sin planificación/compras automáticas.
9. **D-08:** mapeo tipo de material → centros y operaciones (y duraciones/condiciones de Ensamblaje/Acabados).
10. **D-09/D-10:** definición exacta de estados, avance, y si los operarios tendrán usuario Odoo/pantalla propia.
11. **D-13:** consumo teórico vs real, lotes, retazos y entregas parciales.

## 5. Resumen del flujo recomendado si se aceptan las recomendaciones

```text
Configurador (BFF + src/core)
  ├─ recalcula y valida (precio, geometría, BOM, corte, snapshot canónico + hash)
  └─ POST carrito ──► Odoo: configuración + snapshot + línea de pedido
                              │
                     Confirmar pedido
                              │ ruta estándar MTO + Manufactura
                              ▼
                     Orden de fabricación (MO)
                       ├─ variante + BOM específicos de la configuración
                       ├─ adjunto PDF inmutable del despiece (hash/versión)
                       ├─ workorders en centros por tipo de material
                       └─ disponibilidad de componentes (stock estándar)
                              │
                     Planificar / asignar empleado responsable
                              │ iniciar → registrar avance → finalizar
                              ▼
                     Cierre: consumo de materiales + mueble terminado en inventario
                              │
                              ▼
                     Entrega del pedido con trazabilidad completa
```

**Implementación (2026-12-24):** las recomendaciones se aplicaron en `infiniti_manufacturing` v1.0.0, `src/core/manufacturing.ts` y el BFF. Resumen de lo ejecutado: D-01 despiece de `src/core/` + addon propio; D-02 plantilla **Mueble configurado (fabricación)** + variante `INF-CFG-<hash12>` y BOM por configuración única; D-03 materiales en `m²`, canto en `m`, herraje en `ud`, retazos al cerrar la MO; D-04 alta/vinculación automática con coste sincronizado; D-05 ruta estándar MTO + Manufactura sin planificación/compras automáticas; D-06 snapshot canónico en `Añadir al carrito`; D-07 PDF QWeb en Odoo con SHA-256, documento/adjunto inmutables y botón **Despiece** en la MO; D-08 6 centros semilla + mapeo en `infiniti.material.type` + operaciones en el BOM; D-09 estados nativos + `infiniti_business_state`/`infiniti_progress_pct`; D-10 backend Odoo extendido con empleado responsable y usuario Odoo; D-11 grupos propios de producción y una empresa; D-12 nuevo addon `infiniti_manufacturing`; D-13 consumo estándar desde BOM al cerrar con retazos enlazados. Verificación en [`docs/08-next-steps.md`](./08-next-steps.md) y guía en [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md).
