# Guía de fabricación bajo demanda en Odoo — Configurador Infiniti Furniti


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

Guía de administración y operación de la fabricación de muebles configurados en Odoo 19 Community, desde el catálogo hasta la entrega: productos de inventario, variantes y BOM, despiece histórico en PDF, centros y operaciones, empleados responsables, estados, consumos y retazos.

Las capturas de esta guía se generan automáticamente contra el despliegue Docker real (`Odoo 19 + BFF + SPA`) con `npm run docs:screenshots:fabricacion` y muestran una configuración de ejemplo del arquetipo `under_stairs_cabinet` (armario bajo escalera 120×45×180/100 cm, melamina blanca + roble natural, 2 repisas con 1 división vertical en cada división horizontal, respaldo de 3 mm y 2 cajones).

- **Odoo local:** <http://localhost:8080/odoo>
- **Configurador:** <http://localhost:8080/configurador/>
- **Credenciales del entorno de integración:** `admin` / `admin` (cambiar siempre en producción; solo pruebas locales).
- **Guías relacionadas:** [`instructivo-parametrizacion.md`](./instructivo-parametrizacion.md) (usuario final) y [`guia-administracion-catalogo-odoo.md`](./guia-administracion-catalogo-odoo.md) (catálogo, tipos, colores, arquetipos y materiales).
- **Referencia técnica:** [`docs/09-decisiones-fabricacion-odoo.md`](../09-decisiones-fabricacion-odoo.md), [`docs/02-domain-rules.md`](../02-domain-rules.md), [`docs/03-architecture.md`](../03-architecture.md) y [`docs/07-despliegue-docker.md`](../07-despliegue-docker.md).

## Índice

1. [Requisitos y puesta en marcha](#1-requisitos-y-puesta-en-marcha)
2. [Flujo general de fabricación](#2-flujo-general-de-fabricación)
3. [Catálogo e inventario de materiales](#3-catálogo-e-inventario-de-materiales)
4. [Centros de trabajo y mapeo por tipo de material](#4-centros-de-trabajo-y-mapeo-por-tipo-de-material)
5. [Configuración, variante, BOM y despiece histórico](#5-configuración-variante-bom-y-despiece-histórico)
6. [Pedido de venta y orden de fabricación](#6-pedido-de-venta-y-orden-de-fabricación)
7. [Órdenes de trabajo, empleados y estados](#7-órdenes-de-trabajo-empleados-y-estados)
8. [Consumos, cierre, inventario y entrega](#8-consumos-cierre-inventario-y-entrega)
9. [Seguridad, grupos y multiempresa](#9-seguridad-grupos-y-multiempresa)
10. [Errores frecuentes y solución](#10-errores-frecuentes-y-solución)
11. [Checklist de verificación](#11-checklist-de-verificación)
12. [Regenerar las capturas de esta guía](#12-regenerar-las-capturas-de-esta-guía)

---

## 1. Requisitos y puesta en marcha

Módulos estándar de **Odoo 19 Community** usados: `sale_management`, `stock`, `mrp`, `hr`, `sale_stock`, `sale_mrp`, `contacts` y `account`. No se usan módulos Enterprise ni de terceros.

Addons propios:

- `infiniti_configurator` (v1.12.0): catálogo, configuraciones, carrito, tema, API interna, respaldo, puertas, precio de referencia, contenido del sitio web y productos configurables por arquetipo (FIX-021/FIX-024/FIX-025).
- `infiniti_manufacturing` (v1.2.0): enlace a inventario, variantes/BOM, despiece histórico, centros/operaciones con tarifas/hora, empleados, estados, retazos y **Listado total de piezas** de los muebles seleccionados (FIX-025).

En una base ya existente con `infiniti_configurator`:

```bash
docker compose stop odoo
docker compose run --rm --no-deps odoo -d odoo -u infiniti_configurator -i infiniti_manufacturing --without-demo --stop-after-init
docker compose up -d --build server web odoo
```

- `docker-compose.yml` ya monta `./odoo/addons/infiniti_manufacturing` y arranca una base nueva con `-i website_sale,infiniti_configurator,infiniti_manufacturing`.
- Al instalar `infiniti_manufacturing` se ejecuta el hook de semilla idempotente: productos de inventario para el catálogo, 6 centros de trabajo, mapeo inicial por tipo de material, activación de la ruta MTO, plantilla **Mueble configurado (fabricación)** y atributo técnico **Configuración**.
- El BFF debe reconstruirse (`docker compose up -d --build server web`) para enviar el snapshot de fabricación al carrito.

---

## 2. Flujo general de fabricación

```text
Configurador (BFF + src/core)
  ├─ valida estado, recalcula geometría, precio, BOM y plan de corte
  ├─ genera snapshot canónico + hash SHA-256
  └─ POST /api/v1/cart
        └─ Odoo: configuración + snapshot + variante + BOM + documento histórico PDF + línea de pedido
                 │
        Confirmar pedido (Ventas)
                 │ ruta estándar MTO + Manufactura
                 ▼
        Orden de fabricación (mrp.production)
          ├─ variante y BOM específicos de la configuración
          ├─ adjunto PDF inmutable del despiece (hash + versión)
          ├─ órdenes de trabajo por centro (Melamina/MDF/Madera/Metal/Ensamblaje/Acabados)
          └─ disponibilidad de componentes en Inventario
                 │
        Planificar → asignar empleado responsable → iniciar → finalizar operaciones
                 │
        Cerrar fabricación → consumos del BOM → mueble terminado en stock + retazos
                 │
        Entrega estándar del pedido (sale_stock / sale_mrp)
```

---

## 3. Catálogo e inventario de materiales

Ruta: **Configurador → Catálogo → Materiales**, **Cantos** y **Herrajes**.

![Listado de materiales con la columna Producto de inventario](./img/fabricacion/01-materiales-producto-inventario.png)

Cada registro del catálogo se vincula a un `product.product` almacenable (`is_storable = true`):

| Catálogo | Producto de inventario | Referencia | UoM | Coste inicial (`standard_price`) |
| --- | --- | --- | --- | --- |
| Material (`infiniti.material`) | `INF-MAT-<CÓDIGO>` | Código del material en mayúsculas | `m²` | `price_per_m2` |
| Canto (`infiniti.edgeband`) | `INF-EDGE-<CÓDIGO>` | Código del canto | `m` | `price_per_meter` |
| Herraje (`infiniti.hardware`) | `INF-HW-<CÓDIGO>` | Código del herraje | `ud` | `unit_price` |

- **Alta automática:** al instalar el addon y al crear un material, canto o herraje nuevo, se crea el producto si no existe y se guarda en `product_id`. También se enlaza un producto existente si ya tiene la misma referencia interna (no se duplica).
- **Sincronización de coste:** si se modifica `price_per_m2`, `price_per_meter` o `unit_price` en el catálogo, se actualiza `standard_price` del producto enlazado.
- **Sustitución manual:** el administrador puede cambiar `product_id` en el formulario del material/canto/herraje para usar otro producto del ERP; los productos inactivos se archivan, no se borran.
- **Inventario:** las existencias se reciben/hacen ajustes desde Inventario sobre los productos `INF-MAT-*`, `INF-EDGE-*` e `INF-HW-*`. El navegador nunca recibe costes ni existencias internas; el precio de venta del mueble lo sigue calculando el BFF con `src/core/`.

> Los importes del catálogo (`price_per_m2`, etc.) son la base de coste que usa `src/core/` para calcular el precio del configurador antes de margen. Si el negocio gestiona otro coste de compra, actualiza `standard_price` en el producto de inventario.

---

## 4. Centros de trabajo y mapeo por tipo de material

### 4.1 Centros de trabajo semilla

Ruta: **Fabricación (Manufacturing) → Configuración → Centros de trabajo**.

![Centros de trabajo semilla](./img/fabricacion/02-centros-trabajo.png)

Se crean (idempotente, por empresa):

| Código | Centro | Uso |
| --- | --- | --- |
| `WC-MELAMINA` | Producción Melamina | Corte y preparación |
| `WC-MDF` | Producción MDF | Corte y preparación |
| `WC-MADERA` | Producción Madera | Transformación de madera |
| `WC-METAL` | Producción Metal | Estructuras metálicas |
| `WC-ENSAMBLAJE` | Ensamblaje | Armado (operación global) |
| `WC-ACABADOS` | Acabados | Canteado y terminaciones (operación global si el despiece lleva canto) |

### 4.2 Mapeo tipo de material → operación

Ruta: **Configurador → Catálogo → Tipos de material**. En el formulario de cada tipo aparece el bloque **Fabricación**.

![Formulario de tipo de material con centro y operación](./img/fabricacion/03-tipo-material-centro.png)

| Campo | Uso |
| --- | --- |
| **Centro de trabajo** | Centro al que se envía la operación del tipo de material (p. ej. `WC-MELAMINA`). Obligatorio para fabricar una configuración que use ese tipo. |
| **Operación** | Nombre de la operación en el BOM/MO; si está vacío se usa `Corte y preparación`. |
| **Duración estimada (min)** | Minutos estimados de la operación; si es `0` se usan 30 min. |

Semilla inicial: `melamine` y `textured_melamine` → `WC-MELAMINA` (30 min), `mdf_lacquered` → `WC-MDF` (35 min), `plywood` → `WC-MADERA` (40 min), `solid_wood` → `WC-MADERA` (45 min). Los tipos nuevos deben configurar su centro antes de usarse en una fabricación.

**Tarifas/hora semilla (FIX-020):** `WC-MELAMINA` 12 USD/h, `WC-MDF` 14, `WC-MADERA` 16, `WC-METAL` 18, `WC-ENSAMBLAJE` 15 y `WC-ACABADOS` 13 USD/h. Se editan en el formulario estándar del centro (`costs_hour`) y alimentan el fee de fabricación del configurador y del PDF histórico; el fee fijo por arquetipo se ajusta en **Configurador → Arquetipos → Fabricación**.

### 4.3 Ajustes de fabricación

Ruta: **Configurador → Ajustes**, bloque **Fabricación**.

![Ajustes de fabricación](./img/fabricacion/04-ajustes-fabricacion.png)

| Campo | Uso |
| --- | --- |
| **Plantilla de mueble fabricado** | `product.template` almacenable **Mueble configurado (fabricación)** con rutas MTO + Manufactura; agrupa las variantes configuradas. |
| **Atributo de configuración** | Atributo técnico **Configuración** (`create_variant = always`) cuyos valores `CFG-<hash12>` identifican cada configuración única. |
| **Centro de Ensamblaje** y **Duración de Ensamblaje** | Centro y minutos de la operación global **Ensamblaje** (por defecto `WC-ENSAMBLAJE`, 45 min). |
| **Centro de Acabados** y **Duración de Acabados** | Centro y minutos de la operación **Acabados y canteado** cuando el despiece tiene piezas canteadas (por defecto `WC-ACABADOS`, 30 min). |

### 4.4 Operaciones que se generan en cada BOM

Al crear el BOM de una configuración se añaden operaciones estándar (`mrp.routing.workcenter`) en este orden:

1. Una operación por cada tipo de material presente en el despiece, en su centro configurado (p. ej. `Corte y preparación - Melamina` → `WC-MELAMINA`).
2. **Ensamblaje** → centro de Ensamblaje (siempre que esté configurado).
3. **Acabados y canteado** → centro de Acabados (solo si el despiece tiene canto).

Odoo crea las órdenes de trabajo (`mrp.workorder`) en esos centros; una misma orden de fabricación puede tener operaciones en varios centros. Las operaciones están encadenadas por secuencia: la siguiente se desbloquea al finalizar la anterior.

---

## 5. Configuración, variante, BOM y despiece histórico

Ruta: **Configurador → Configuraciones**.

![Configuración con la pestaña Fabricación](./img/fabricacion/05-configuracion-fabricacion.png)

Al pulsar **Añadir al carrito** en el configurador:

1. El BFF valida el estado, recalcula geometría, BOM, corte, peso y precio, y construye el **snapshot de fabricación** (JSON canónico) con hash SHA-256. Incluye materiales, piezas (también las `División vertical nivel i - j` configuradas), cantos, componentes por UoM, tableros/retazos, costos y operaciones por tipo de material.
2. La UI captura la **imagen de referencia del mueble**: render 3D del visor (WebGL) normalizado a JPEG o, como fallback, dibujo 2D axonométrico; se envía en `referenceImage` junto con el snapshot (sin precios ni datos personales).
3. Odoo crea o reutiliza la **variante configurada** (`INF-CFG-<hash12>`) dentro de la plantilla **Mueble configurado (fabricación)**. Dos configuraciones idénticas (mismo state JSON + catálogo) comparten variante y BOM; cada pedido mantiene su documento histórico.
4. Se crea el **BOM específico** de la variante (`BOM-<hash12>`) con:
   - una línea por material en `m²` (superficie de tableros del plan de corte, incluido desperdicio/kerf, las divisiones verticales, los frentes de cajón divididos en columnas, las puertas y el respaldo con su espesor),
   - una línea por canto en `m`,
   - una línea por herraje en unidades (cantidad = número de cajones),
   - las operaciones de la sección 4.4.
5. Se genera el **documento histórico de despiece** (`infiniti.despiece.document`) con versión, snapshot JSON (incluye `interior.verticalDivisionsPerShelf` y `costs.operations[]`), hash SHA-256, **imagen de referencia** (origen, MIME, hash) y **PDF** generado por informe QWeb de Odoo con las secciones *Referencia visual del mueble* y *Costos de fabricación (uso interno)* (materiales, operaciones con minutos y tarifa/hora, fee fijo, fee total, margen y precio sin impuestos); las tablas de piezas y componentes incluyen las divisiones verticales por división horizontal y la pieza `Respaldo` (material, color y espesor propios).
6. La línea del pedido usa la variante configurada almacenable, con el precio sin impuestos calculado por el BFF.

### Documento histórico e inmutabilidad

Ruta: **Configurador → Despieces históricos** (también en **Fabricación → Operaciones → Despieces históricos** para responsables/operarios).

![Documento histórico del despiece con imagen de referencia](./img/fabricacion/08-despiece-historico.png)

- El documento guarda una copia del snapshot, el PDF y la **imagen de referencia** de la versión utilizada; el formulario solo permite **Descargar PDF** y consultar la imagen, el JSON y el PDF.
- **Imagen de referencia:** se muestra en la pestaña **Fabricación** de la configuración, en el documento histórico, en la orden de fabricación (botón **Referencia** y vista previa) y dentro del PDF. El documento registra origen (`scene`/`fallback`/`placeholder`), MIME, hash y nombre de archivo; si el cliente no envía imagen, Odoo genera un PNG neutro de respaldo.
- No se puede modificar ni eliminar el documento (`UserError: El documento histórico de despiece es inmutable…`).
- Los adjuntos PDF e imagen creados en la orden de fabricación están bloqueados (`infiniti_despiece_locked`): no se pueden renombrar, reemplazar ni eliminar su contenido desde la UI.
- Cambios posteriores del catálogo, de la configuración o de la receta **no reescriben** el documento ni el adjunto de una fabricación existente; una configuración nueva genera su propio documento. El hash y la versión quedan visibles en la configuración y en la orden de fabricación.

> El PDF es interno de producción (no se publica en el portal del cliente), incluye el desglose interno de costos para el fabricante y no contiene datos personales. Un administrador de base de datos siempre puede alterar archivos en disco; para auditoría se conserva el hash SHA-256 en la configuración, el documento y la orden de fabricación.

---

## 6. Pedido de venta y orden de fabricación

1. En el configurador, pulsa **Añadir al carrito** y verifica la línea en `/shop/cart`.
2. En Odoo, abre el pedido (**Ventas**) y pulsa **Confirmar**.
3. La ruta estándar **MTO + Fabricar** crea automáticamente la orden de fabricación (`mrp.production`) confirmada, vinculada a la línea de pedido y a la configuración del configurador.
4. La orden de fabricación hereda la variante, el BOM específico y recibe el **adjunto PDF del despiece** y el **adjunto de imagen de referencia** (botones **Despiece**, **Referencia** y **Configuración**).
5. La disponibilidad de componentes se consulta con los indicadores estándar de Odoo (**Component Status** / **Check availability**); no se generan compras automáticas en esta fase.

![Orden de fabricación con despiece y estado de negocio](./img/fabricacion/06-orden-fabricacion.png)

| Elemento en la orden | Significado |
| --- | --- |
| **Estado de negocio** | Pendiente / Planificada / Asignada / En proceso / Finalizada / Cancelada (calculado sobre los estados nativos de Odoo). |
| **Avance (%)** | Porcentaje de órdenes de trabajo finalizadas (o cantidad producida si no hay operaciones). |
| **Configuración del configurador** | Enlace a la configuración de origen. |
| **Documento de despiece** | Enlace al documento histórico; botón **Despiece** descarga el PDF adjunto. |
| **Versión / Hash del despiece** | Versión y SHA-256 del snapshot histórico. |
| **Referencia** | Botón y vista previa de la **imagen de referencia del mueble**; el adjunto histórico se bloquea con la MO. |
| **Botones estándar** | **Planificar**, **Iniciar**, **Comprobar disponibilidad**, **Producir**/**Producir todo**, **Cancelar**. |
| **Componentes** | Líneas de materias primas/cantos/herrajes con cantidades a consumir y consumidas. |

- **Planificar:** botón **Planificar (Plan)** de la orden; asigna fechas a las órdenes de trabajo (`is_planned = true`) y pasa el estado de negocio a **Planificada**.
- Si falta stock de componentes, la orden se puede planificar igualmente y muestra el estado de componentes como no disponible; para fabricar en Odoo debes recibir/ajustar existencias en Inventario.
- **Cancelar pedido:** el estado de la configuración pasa a **Cancelado**; la política de MO debe revisarse manualmente si ya estaba en curso.

---

## 7. Órdenes de trabajo, empleados y estados

### 7.1 Menús y filtros

- **Fabricación → Operaciones → Órdenes de trabajo:** listado estándar con las columnas nuevas **Empleado responsable** y **Estado de negocio**.
- **Fabricación → Operaciones → Mis órdenes de trabajo:** filtro `Mis trabajos` (empleado vinculado al usuario actual).
- **Fabricación → Operaciones → Trabajos por centro:** agrupado por centro de trabajo.
- En el buscador de órdenes de trabajo se pueden filtrar por **empleado**, **estado de negocio** (pendientes/planificadas/asignadas, en proceso, finalizadas) y agrupar por **empleado**, **centro** o **estado de negocio**.

![Trabajos por centro de trabajo](./img/fabricacion/07-trabajos-por-centro.png)

### 7.2 Asignación de empleado responsable

- En la orden de trabajo (lista o formulario), el campo **Empleado responsable** (`infiniti_employee_id`) guarda el empleado de `hr.employee` asignado; al cambiarlo se registran **Asignada el** y **Asignada por**.
- Un mismo empleado puede tener varias órdenes de trabajo asignadas. Se recomienda un responsable por operación; el administrador o responsable puede reasignar antes o durante la ejecución.
- Al pulsar **Iniciar** (botón estándar `button_start`), si la orden no tenía responsable y el usuario tiene un empleado vinculado, se asigna automáticamente.

### 7.3 Estados de negocio

Los estados nativos de Odoo se mantienen intactos; los estados de negocio son campos calculados y buscables:

| Estado de negocio | Orden de fabricación (`mrp.production`) | Orden de trabajo (`mrp.workorder`) |
| --- | --- | --- |
| **Pendiente** | Confirmada/draft sin planificar | Sin fechas ni empleado |
| **Planificada** | Confirmada y `is_planned` o workorders con fechas | Con fechas de inicio/fin |
| **Asignada** | Todas las workorders activas con empleado responsable | Con empleado responsable |
| **En proceso** | Estado nativo `progress` o `to_close`, o alguna workorder en `progress` | Estado nativo `progress` |
| **Finalizada** | Estado nativo `done` | Estado nativo `done` |
| **Cancelada** | Estado nativo `cancel` | Estado nativo `cancel` |

El **avance** de la orden de fabricación se calcula como porcentaje de workorders activas finalizadas (o `qty_produced / product_qty` si no hay operaciones); en cada workorder se muestra su porcentaje de avance.

### 7.4 Iniciar y finalizar operaciones

1. Pulsa **Iniciar** en la orden de trabajo: pasa a **En proceso** y se crea el registro de tiempo estándar de Odoo (`mrp.workcenter.productivity`) para el usuario.
2. Pulsa **Finalizar** al completar la operación: pasa a **Finalizada**, se registra la duración y se desbloquea la siguiente operación de la secuencia.
3. Se puede volver a **Pausar**/**Reanudar** con los botones estándar de Odoo.
4. La orden de fabricación pasa a **En proceso** al iniciar la primera operación y a **Finalizada** cuando se cierra con **Producir**.

---

## 8. Consumos, cierre, inventario y entrega

1. Completa todas las órdenes de trabajo (estado **Finalizada**). Si intentas cerrar con operaciones pendientes, Odoo muestra: *«Finalice todas las órdenes de trabajo de … antes de cerrar la fabricación.»*
2. Pulsa **Producir** / **Producir todo** (`button_mark_done`) en la orden de fabricación:
   - Se consumen automáticamente los componentes del BOM en sus UoM (`m²`, `m`, `ud`) y se descuentan las existencias.
   - Se ingresa el mueble terminado (`INF-CFG-<hash12>`) en el stock del almacén.
   - Se crean **retazos** (`infiniti.offcut`) a partir de los sobrantes del plan de corte, con `production_id` = orden de fabricación, material, espesor, medidas y ubicación `Producción` (si el administrador decide usarlos, se pueden consultar en **Configurador → Retazos**).
   - La orden pasa a **Finalizada** y el estado de negocio a **Finalizada** (100 %).
3. La entrega del pedido se prepara con el picking estándar de `sale_stock` / `sale_mrp` (creado al confirmar el pedido): valida la salida desde Inventario para entregar al cliente.
4. **Trazabilidad disponible:** pedido de venta ↔ línea ↔ configuración ↔ snapshot/documento PDF ↔ variante/BOM ↔ orden de fabricación ↔ órdenes de trabajo/empleado/tiempos ↔ movimientos de consumo y terminado ↔ picking de entrega. Los botones **Despiece** y **Configuración** de la MO y los listados de **Configuraciones** y **Despieces históricos** permiten recorrer la cadena.

> En una base de integración sin existencias iniciales, los movimientos de materias primas dejarán el stock en negativo; para un flujo real, recibe compras o ajusta inventario de los productos `INF-MAT-*`, `INF-EDGE-*` e `INF-HW-*` antes de cerrar la fabricación.

---

## 9. Seguridad, grupos y multiempresa

- **Configurador y catálogo:** siguen siendo exclusivos de administradores (`base.group_system`). Un usuario interno no administrador no ve el menú **Configurador** ni puede leer `infiniti.material`, `infiniti.settings`, `infiniti.configuration`, etc.
- **Grupos nuevos** (Configuración → Usuarios y grupos → grupos):
  - **Responsable de producción** (`infiniti_manufacturing.group_infiniti_production_manager`): incluye permisos de responsable de fabricación estándar (`mrp.group_mrp_manager`); puede leer configuraciones, despieces históricos y empleados.
  - **Operario de taller** (`infiniti_manufacturing.group_infiniti_operator`): incluye usuario de fabricación estándar (`mrp.group_mrp_user`); puede leer despieces históricos y empleados, y operar órdenes de trabajo.
- **Empleados:** crea los registros en **Empleados** (`hr.employee`). Si quieres que un operario registre tiempos con su nombre, vincula un usuario interno de Odoo a su empleado; el botón **Iniciar** asigna automáticamente ese empleado si la orden no tiene responsable.
- **Adjuntos y documentos:** los permisos de lectura permiten descargar el PDF desde la MO; la escritura/borrado de documentos y adjuntos históricos está bloqueada en el modelo.
- **API interna:** las rutas `/infiniti/api/v1/*` siguen requiriendo `X-Configurator-Token` y no se exponen desde Nginx; el snapshot se valida por SHA-256 en Odoo.
- **Multiempresa:** esta implementación asume una empresa/almacén por base (los centros y la configuración usan la compañía actual). Si se necesita multiempresa, habría que añadir `company_id` y reglas multiempresa a los modelos nuevos y repetir las pruebas con cambio de compañía.

---

## 10. Errores frecuentes y solución

| Error / síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Falta el snapshot de fabricación en el payload del carrito.` | BFF antiguo o llamada directa sin snapshot. | Reconstruye el BFF con `docker compose up -d --build server web` y añade desde el configurador. |
| `El hash del snapshot de fabricación no coincide con su contenido.` | Payload manipulado o serialización alterada. | Usa el BFF actualizado; el snapshot debe enviarse como JSON canónico y hash SHA-256. |
| `Configure un centro de trabajo para el tipo de material '…'` | Tipo de material nuevo sin `workcenter_id`. | **Configurador → Tipos de material → Fabricación → Centro de trabajo** y guarda. |
| `No se encontró la ruta estándar MTO/Manufactura` | Módulos `mrp`/`stock` no instalados o ruta desactivada. | Instala `mrp`,`stock`,`sale_stock`,`sale_mrp`; la instalación del addon activa la ruta MTO. |
| Al confirmar el pedido no se crea la orden de fabricación | Línea sin variante configurada, falta BOM o ruta. | Comprueba que la línea tenga `configured_product_id`/BOM y que la variante use ruta MTO + Manufactura; revisa `docker compose logs odoo`. |
| `Finalice todas las órdenes de trabajo … antes de cerrar` | Se intentó pulsar **Producir** con operaciones pendientes. | Finaliza todas las workorders en **Fabricación → Operaciones → Órdenes de trabajo**. |
| Componentes en rojo / **Not Available** | Stock insuficiente de materiales/cantos/herrajes. | Recibe mercancía o ajusta inventario de `INF-MAT-*`, `INF-EDGE-*`, `INF-HW-*`; usa **Check availability**. |
| El PDF no aparece / no se genera | `wkhtmltopdf` o informe QWeb con error. | Comprueba `docker compose logs odoo`; el documento se genera al añadir al carrito y se adjunta a la MO. |
| No se ve el menú **Fabricación** | Usuario sin grupo de producción. | Asigna **Responsable de producción** u **Operario de taller** (o un grupo MRP estándar) al usuario. |
| No aparece **Mis órdenes de trabajo** con datos | El usuario no tiene empleado vinculado o no hay workorders asignadas. | Crea `hr.employee` con ese usuario y asígnale workorders. |

---

## 11. Checklist de verificación

- [ ] Materiales, cantos y herrajes tienen `product_id` almacenable con UoM `m²`, `m` y `ud`.
- [ ] Los 6 centros de trabajo existen y cada tipo de material de la semilla tiene su centro/operación.
- [ ] Al añadir una configuración al carrito se crea la variante `INF-CFG-*`, el BOM `BOM-*` y el documento histórico con PDF y hash.
- [ ] Dos configuraciones idénticas reutilizan variante y BOM; cada una conserva su propio documento.
- [ ] Al confirmar el pedido se crea una MO confirmada con el BOM y el adjunto **Despiece**.
- [ ] Al planificar y asignar empleado cambian los estados de negocio a **Planificada** y **Asignada**.
- [ ] Al iniciar/finalizar cada workorder se registran tiempos y avance hasta **Finalizada**.
- [ ] Al pulsar **Producir** se consumen componentes, ingresa el terminado y se generan retazos enlazados a la MO.
- [ ] El picking de entrega del pedido está creado y disponible para validar.
- [ ] Un usuario no administrador no puede leer catálogo/configuración; un operario sí puede operar sus workorders.
- [ ] El documento y el adjunto histórico no se pueden modificar ni eliminar.
- [ ] El configurador envía la imagen de referencia (render 3D o fallback 2D), la configuración/MO/documento la muestran o adjuntan y el PDF histórico la incluye.
- [ ] Un carrito sin imagen (cliente antiguo) recibe el respaldo PNG de Odoo sin romper el flujo.

---

## 12. Regenerar las capturas de esta guía

Con el stack Docker levantado y el addon instalado:

```bash
docker compose up -d --build
npm run docs:screenshots:fabricacion
```

- Script: `scripts/capturas-guia-fabricacion.mjs`. Usa `playwright-core` con **Microsoft Edge, Google Chrome o Chromium** del sistema (o `PLAYWRIGHT_CHROMIUM_EXECUTABLE`).
- Variables opcionales: `ODOO_BASE_URL` (`http://localhost:8080`), `ODOO_DB` (`odoo`), `ODOO_ADMIN_LOGIN`/`ODOO_ADMIN_PASSWORD` (`admin`/`admin` en integración).
- El script **crea datos de prueba nuevos** en la base de integración: añade la configuración de ejemplo desde la UI real del configurador (botón **Añadir al carrito**, capturando la imagen 3D del mueble), confirma el pedido, planifica/asigna, crea/usa un empleado demo (`Operario de taller (demo)` si no existe), completa el flujo hasta **Finalizada** con retazos y verifica que el documento/MO tienen la imagen de referencia. No imprime ni guarda credenciales en las capturas.
- Última ejecución verificada (FIX-020/FIX-023/FIX-024): pedido `S00032`, configuración `33`, `WH/MO/00013` finalizada al 100 %, 3 operaciones, 14 piezas (3 divisiones verticales + `Respaldo` de 3 mm `mel-white-18`), 5 retazos, imagen `source=scene` (`image/jpeg`, hash `2b9bc075…`, adjunto `999`), `totals_json`/`snapshot_json` con fee de fabricación `33,75 USD` y total `464,49 USD`, y PDF histórico de 73,2 KB con desglose interno de costos, piezas de división vertical y respaldo.
- **Listado total de piezas:** en **Fabricación → Listado total de piezas** (o acción **Listado total de piezas** al seleccionar órdenes en la lista) se eligen los muebles/órdenes a fabricar y se pulsa **Generar listado de piezas**; el asistente consolida por pieza/material/espesor/medidas/veta/canto con cantidad total y órdenes de origen. Verificado con `WH/MO/00012` y `WH/MO/00013`: 23 piezas en 15 líneas.
- Salida en `docs/guias/img/fabricacion/` (1440×900, sin datos personales; 9 capturas):
  - `01-materiales-producto-inventario.png`
  - `02-centros-trabajo.png`
  - `03-tipo-material-centro.png`
  - `04-ajustes-fabricacion.png`
  - `05-configuracion-fabricacion.png`
  - `06-orden-fabricacion.png`
  - `07-trabajos-por-centro.png`
  - `08-despiece-historico.png`
  - `09-orden-finalizada.png`