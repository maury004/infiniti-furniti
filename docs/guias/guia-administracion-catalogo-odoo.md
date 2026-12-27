# Guía de administración del catálogo en Odoo — Configurador Infiniti Furniti


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

Guía para administradores del configurador: cómo parametrizar en Odoo los **arquetipos de mueble**, los **tipos de material**, los **colores** y el resto del catálogo que alimenta el asistente de 6 pasos.

Las capturas de esta guía se generan automáticamente contra el despliegue Docker real (`Odoo 19`) con `npm run docs:screenshots:odoo` y muestran el catálogo de ejemplo del addon `infiniti_configurator` v1.12.0 (0 errores de consola, sin modificar datos).

- **URL local de integración:** <http://localhost:8080/odoo>
- **Configurador:** <http://localhost:8080/configurador/>
- **Credenciales del entorno de integración:** `admin` / `admin` (cambiar siempre en producción; solo son para pruebas locales).
- **Guía relacionada (usuario final):** [`instructivo-parametrizacion.md`](./instructivo-parametrizacion.md) — recorrido paso a paso por el asistente, resumen y carrito (el despiece no se muestra al cliente).
- **Referencia técnica:** [`docs/02-domain-rules.md`](../02-domain-rules.md), [`docs/03-architecture.md`](../03-architecture.md) y [`docs/07-despliegue-docker.md`](../07-despliegue-docker.md).

## Índice

1. [Acceso y estructura del menú Configurador](#1-acceso-y-estructura-del-menú-configurador)
2. [Cómo se relacionan los datos](#2-cómo-se-relacionan-los-datos)
3. [Tipos de material](#3-tipos-de-material)
4. [Colores de material](#4-colores-de-material)
5. [Materiales, tableros y cantos](#5-materiales-tableros-y-cantos)
6. [Arquetipos de mueble](#6-arquetipos-de-mueble)
7. [Verificar los cambios en el configurador](#7-verificar-los-cambios-en-el-configurador)
8. [Errores frecuentes y solución](#8-errores-frecuentes-y-solución)
9. [Buenas prácticas y checklist](#9-buenas-prácticas-y-checklist)
10. [Regenerar las capturas de esta guía](#10-regenerar-las-capturas-de-esta-guía)

---

## 1. Acceso y estructura del menú Configurador

El menú **Configurador** es **interno y exclusivo de administradores**. Todos los modelos del catálogo y todos sus menús están restringidos al grupo `base.group_system`: un usuario interno no administrador no ve el menú ni puede leer los modelos, y los clientes de la tienda tampoco. No existen accesos para el grupo de ventas (`*_sales`).

![Menú Configurador con el desplegable Catálogo abierto y el listado de Arquetipos al fondo](./img/odoo/01-menu-configurador.png)

| Entrada del menú | Modelo | Para qué sirve |
| --- | --- | --- |
| **Configurador → Arquetipos** | `infiniti.archetype` | Define tipos de mueble (armario inclinado, banco recto…), sus valores recomendados, límites y restricciones de materiales. |
| **Configurador → Catálogo → Materiales** | `infiniti.material` | Materiales del configurador: tipo, color, espesor, precio/m², densidad, PBR, tableros, canto y tamaños/lotes. |
| **Catálogo → Tipos de material** | `infiniti.material.type` | Etiquetas normalizadas de tipo de material (melamina, MDF lacado, contrachapado…). |
| **Catálogo → Colores de material** | `infiniti.material.color` | Colores normalizados con hexadecimal `#RRGGBB` y propagación PBR. |
| **Catálogo → Tamaños de tablero** | `infiniti.board.size` | Variantes/lotes de tablero por material con dimensiones y coste opcional. |
| **Catálogo → Cantos** | `infiniti.edgeband` | Tipos de canto con color, espesor y precio por metro. |
| **Catálogo → Herrajes** | `infiniti.hardware` | Kits de herraje (p. ej. kit de cajón) con precio y peso. |
| **Configurador → Ajustes** | `infiniti.settings` | Moneda, producto configurable, web del carrito, precios y valores de respaldo. |
| **Configurador → Configuraciones** | `infiniti.configuration` | Configuraciones enviadas al carrito (`config_uuid` = `Idempotency-Key`). |
| **Configurador → Retazos** | `infiniti.offcut` | Sobrantes reutilizables por material. |

> **Seguridad:** no concedas el menú **Configurador** a usuarios no administradores para tareas de tienda. Si un usuario necesita consultar pedidos, hazlo desde **Ventas** o **Sitio web**, no desde este módulo interno.

---

## 2. Cómo se relacionan los datos

El configurador no tiene arquetipos, tipos ni colores fijos en el frontend: todo viaja desde Odoo a través de `/api/v1/catalog` (con caché de 5 s en el BFF).

```text
Tipo de material ─┐
                  ├─► Material ──► Tamaños de tablero (infiniti.board.size)
Color de material ┘      │         Canto por defecto (infiniti.edgeband)
                         │
Arquetipo ───────────────┴─► Restricciones (tipos/colores permitidos)
  │                          Valores recomendados + límites
  └─► Recomendados (material principal/secundario y herraje)
```

- **Un tipo de material** da nombre y código a los materiales que lo usan (`material_type_id`). El campo heredado `material_type` (Char) se mantiene sincronizado con el código del tipo.
- **Un color de material** define el hexadecimal `#RRGGBB`. El material lo referencia con `color_id` y su campo PBR `color_hex` se sincroniza automáticamente.
- **Un arquetipo** puede restringir los tipos y colores permitidos; si las listas quedan vacías, permite todos. También fija los valores recomendados y los rangos de los pasos 1–4 del asistente.
- **Los materiales** aportan precio/m², espesor, densidad, PBR, tableros y canto; el BFF recalcula siempre precio, peso y despiece con estos datos.
- **Compatibilidad:** si un catálogo antiguo no trae `archetypes`, `materialTypes` o `colors`, el core aplica los valores integrados de respaldo (`under_stairs_cabinet`, `custom_bench` y los 5 tipos de la semilla).

---

## 3. Tipos de material

Ruta: **Configurador → Catálogo → Tipos de material**.

![Listado de tipos de material sembrados en Odoo](./img/odoo/05-tipos-material.png)

Campos del formulario:

| Campo | Reglas | Efecto |
| --- | --- | --- |
| **Nombre** | Obligatorio. | Etiqueta visible en el configurador (`typeLabel`) y en las tarjetas de material. |
| **Código** | Obligatorio, único, solo minúsculas, números y guion bajo (`^[a-z0-9][a-z0-9_]*$`). | Identificador del tipo (`id`/`code` en el catálogo). Al cambiarlo, actualiza `material_type` en todos sus materiales. |
| **Secuencia** | Entero; ordena el listado. | Orden de presentación en Odoo. |
| **Descripción** | Opcional. | Ayuda interna en el formulario. |
| **Activo** | Sí/no. | Los tipos inactivos no se ofrecen en catálogos nuevos; los materiales existentes conservan su referencia. |

**Semilla:** `melamine` (Melamina), `textured_melamine` (Melamina texturizada), `plywood` (Contrachapado), `mdf_lacquered` (MDF lacado) y `solid_wood` (Madera maciza).

**Procedimiento:**

1. Pulsa **Nuevo** o abre un tipo existente.
2. Escribe nombre y código; guarda.
3. Para crear un tipo personalizado, usa un código que cumpla el patrón (por ejemplo `compact_hpl`). Odoo rechaza códigos duplicados o con mayúsculas, espacios o guiones.
4. Si renombras el código de un tipo, sus materiales actualizan automáticamente el código heredado y el configurador muestra la nueva etiqueta/identificador al refrescar el catálogo.

---

## 4. Colores de material

Ruta: **Configurador → Catálogo → Colores de material**.

![Listado de colores de material con su hexadecimal y estado activo](./img/odoo/06-colores-material.png)

Campos del formulario:

| Campo | Reglas | Efecto |
| --- | --- | --- |
| **Nombre** | Obligatorio. | Etiqueta visible en el configurador (`colorLabel`). |
| **Código** | Obligatorio, único, `^[a-z0-9][a-z0-9_]*$`. | Identificador del color (`colorId`). |
| **Secuencia** | Entero; ordena el listado. | Orden de presentación. |
| **Color** | Obligatorio, hexadecimal `#RRGGBB` (se valida en Odoo con `CHECK` y `@api.constrains`). | Se copia al `color_hex` PBR de todos sus materiales y se usa en el visor 3D y en las muestras de color. |
| **Activo** | Sí/no. | Los colores inactivos no se ofrecen en catálogos nuevos. |

**Semilla:** `white` `#F2EFE8`, `oak` `#B88A5A`, `graphite` `#5B5F66`, `grey` `#C9C7C1`, `antracite` `#3A3D42`, `birch` `#D9B77C` y `solid_oak` `#9C6B3F`.

**Procedimiento:**

1. Pulsa **Nuevo** o abre un color existente.
2. Escribe nombre, código y hexadecimal (por ejemplo `#112233`).
3. Guarda. Al cambiar el hexadecimal de un color existente, Odoo propaga el nuevo valor a `color_hex` de todos los materiales que lo tienen asignado.
4. Si un material necesita un color que no existe, créalo aquí y asígnalo después en el material; evita escribir `color_hex` a mano en el material.

> **Texturas:** si un material tiene `texture_url`, la textura sustituye al color plano en el visor 3D y en la muestra, aunque el color normalizado sigue identificando el acabado en filtros y etiquetas.

---

## 5. Materiales, tableros y cantos

Ruta: **Configurador → Catálogo → Materiales**.

![Listado de materiales con tipo, color, espesor, precio, densidad, tablero y canto](./img/odoo/07-materiales-lista.png)

![Formulario de material con tipo y color normalizados, tablero y canto, aspecto PBR y tamaños de tablero](./img/odoo/08-material-formulario.png)

### Datos generales y clasificación

| Campo | Reglas / uso |
| --- | --- |
| **Nombre** y **Código** | Obligatorios; el código es único y es el `id` del material en el catálogo. |
| **Tipo de material** (`material_type_id`) | Selección del tipo normalizado. Define `type` y `typeLabel` y alimenta el filtrado por arquetipo. |
| **Color** (`color_id`) | Selección del color normalizado. Sincroniza `color_hex` y alimenta `colorId`/`colorLabel` y las restricciones por color. |
| **Activo** | Los materiales inactivos no se exponen en el catálogo del configurador. |
| **Espesor (mm)**, **Precio por m²**, **Densidad (kg/m³)** | Alimentan geometría, BOM, precio y peso. El precio se interpreta en la moneda de **Configurador → Ajustes**. |

### Tablero y canto

- **Ancho/Alto de tablero (mm):** valores de respaldo; `0` usa el tablero por defecto de Ajustes. Si se informa, el mínimo es `100 mm`.
- **Canto por defecto:** tipo de canto (`infiniti.edgeband`) que se aplica a los bordes canteados del material; vacío usa el precio global de Ajustes.
- **Pestaña Tamaños de tablero:** variantes/lotes (`infiniti.board.size`) con código único, nombre, ancho y alto enteros `>= 100 mm`, lote/procedencia, coste por tablero `>= 0` (`0` = derivar del precio/m²) y activo. El optimizador elige o combina variantes por coste y desperdicio.
- Los cantos, herrajes y tamaños de tablero también se pueden editar desde sus entradas propias del menú **Catálogo**.

### Aspecto PBR

- **Color** (referencia al color normalizado), **Color PBR** (`#RRGGBB`, de solo lectura en el formulario cuando lo sincroniza `color_id`), **Rugosidad**, **Metalizado** y **URL de textura** opcional.
- El hexadecimal debe cumplir `^#[0-9a-fA-F]{6}$`; un valor inválido se rechaza en Odoo y también con Zod antes de renderizar.

**Procedimiento para crear un material:**

1. Crea o elige primero su **tipo** y su **color**.
2. En **Materiales**, pulsa **Nuevo** y rellena nombre, código, tipo y color.
3. Añade espesor, precio/m², densidad, tablero y canto.
4. Ajusta el aspecto PBR si procede.
5. En **Tamaños de tablero**, añade las variantes/lotes disponibles con sus dimensiones.
6. Guarda y comprueba que aparece en el configurador (paso 5) tras refrescar el catálogo.

---

## 6. Arquetipos de mueble

Ruta: **Configurador → Arquetipos**.

![Listado de arquetipos con código, nombre, geometría, icono y medidas recomendadas](./img/odoo/02-arquetipos-lista.png)

![Formulario de arquetipo: datos generales, materiales recomendados y valores recomendados](./img/odoo/03-arquetipo-formulario.png)

![Parte inferior del formulario de arquetipo: límites y restricciones de catálogo](./img/odoo/04-arquetipo-limites.png)

### Datos generales

| Campo | Reglas / uso |
| --- | --- |
| **Nombre** | Obligatorio; etiqueta visible en la tarjeta del arquetipo y en el nombre del pedido. |
| **Código** | Obligatorio, único, `^[a-z0-9][a-z0-9_]*$` (p. ej. `under_stairs_cabinet`, `custom_bench`). |
| **Icono** | Símbolo corto para la tarjeta (semilla: `◺` y `▭`). |
| **Geometría** | `sloped_cabinet` (**Armario inclinado**, admite alturas distintas) o `flat_bench` (**Mueble recto / banco**, altura uniforme). |
| **Imagen de referencia** | Opcional (PNG/JPEG/WebP, redimensionada por Odoo a 960×720 máx.). Se guarda en `infiniti.archetype.reference_image` y se publica como `referenceImageDataUrl` en el catálogo; el configurador muestra la imagen en la tarjeta del arquetipo en lugar del icono. Si se deja vacía se usa el icono. |
| **Fee fijo de fabricación** (`fabrication_fee_fixed`) | Fee fijo en la moneda de la empresa que se suma al costo de fabricación del arquetipo antes del margen (semilla: 10,00 USD). Se rechaza si es negativo; `0` lo desactiva. Se combina con las tarifas/hora de los centros y las duraciones de operación (ver [`docs/10-estimacion-costos-fabricacion.md`](../10-estimacion-costos-fabricacion.md)). |
| **Precio de referencia** (`website_price`) y **producto de tienda** (`website_product_id`) | Precio de referencia del arquetipo en `/shop` (semilla: 464,49 / 264,88 USD), calculado a partir del uso real de cada tablero (estructura, cubierta/frentes, puertas y respaldo), canto, herrajes, fee y margen; se actualiza al guardar el arquetipo desde la SPA y alimenta el `list_price` del `product.template` sincronizado `INF-ARCH-<CODE>`. El producto se crea/actualiza/publica automáticamente al guardar el arquetipo, con la categoría **Muebles a medida**, descripción, imagen y CTA al configurador; si el arquetipo se desactiva o elimina, el producto se oculta/archiva (FIX-024). |
| **Apertura de puertas recomendada** (`default_door_opening`) | `left`/`right`/`up`/`down`: bisagra izquierda, derecha, arriba o abajo; define el sentido de apertura inicial en el visor 3D (FIX-026). |
| **Puertas recomendadas** (`default_door_mode`) | `none` (sin puertas), `horizontal` (una puerta por cada división horizontal libre de cajones) o `vertical` (una puerta por columna vertical desde encima de los cajones). Las puertas usan el tablero secundario y nunca se superponen a un cajón (FIX-025). |
| **Respaldo trasero** | `back_panel_required` (el configurador obliga a incluir respaldo y lo dibuja en 3D), `default_back_panel_material_id` (color y tipo de material recomendados), `default_back_panel_thickness_mode` (`Igual al espesor del resto del mueble` o `Espesor específico`) y `default_back_panel_thickness_mm` (semilla 3 mm; rango 0,5–50 mm). El cliente puede cambiar material y espesor entre los permitidos; si el arquetipo requiere respaldo no puede desactivarlo (FIX-024). |
| **Divisiones verticales por división horizontal** | `default_vertical_divisions_per_shelf` (recomendado, semilla `1`) y límites `min/max_vertical_divisions_per_shelf` (`0`/`6`). El configurador crea esa cantidad de paneles verticales en cada división horizontal del cuerpo (nivel inferior con/sin cajones, vanos entre repisas y último vano) y en el maletero si está activo, y los incluye en 3D, despiece, componentes, peso y costos (FIX-023). |
| **Activo** | Los inactivos no se listan en el asistente; los estados existentes se normalizan al arquetipo activo. |
| **Secuencia** y **Descripción** | Orden y texto de ayuda en la tarjeta del asistente. |
| **Material principal/secundario recomendado** y **Herraje recomendado** | Valores que carga **Cargar valores recomendados**; deben cumplir las restricciones del arquetipo. |

### Valores recomendados

Ancho, fondo, alto izquierdo/derecho, maletero activado y alto de maletero, repisas, divisiones verticales por división horizontal, cajones y holgura entre frentes. Se aplican con **Cargar valores recomendados** en el paso 1 del asistente, conservando las unidades y la vista.

### Límites

Ancho, fondo, alto, alto de maletero, repisas, divisiones verticales por división horizontal, cajones y holgura tienen mínimo y máximo. El configurador usa estos límites en los controles, deslizadores, textos de ayuda y validación en lugar de rangos fijos.

### Restricciones de catálogo

- **Tipos de material permitidos** y **Colores permitidos** (etiquetas múltiples). Si se dejan **vacías**, el arquetipo permite todos los tipos/colores.
- Si se informan, el paso 5 del asistente solo lista materiales que cumplan ambas restricciones y muestra la nota **Filtrado por arquetipo**.
- Los materiales recomendados también deben pertenecer a los tipos/colores permitidos.

### Validaciones que aplica Odoo

| Regla | Resultado si se incumple |
| --- | --- |
| Código único con patrón `^[a-z0-9][a-z0-9_]*$` | Error de validación; no guarda. |
| Límites de ancho, fondo, alto, maletero y holgura positivos y `mínimo <= máximo` | Error de validación; no guarda. |
| Límites de repisas y cajones no negativos y `mínimo <= máximo` | Error de validación; no guarda. |
| Cada valor recomendado dentro de su rango | Error de validación; no guarda. |
| Arquetipo `flat_bench` con altura recomendada izquierda = derecha | Error de validación; no guarda. |
| Material recomendado dentro de los tipos/colores permitidos | Error de validación; no guarda. |

### Procedimiento para crear un arquetipo

1. En **Arquetipos**, pulsa **Nuevo**.
2. Rellena nombre, código, icono, geometría y descripción; elige los materiales/herraje recomendados.
3. Opcionalmente sube una **Imagen de referencia** (render o foto del mueble): se guarda con el arquetipo y el cliente la verá en la tarjeta del paso 1 tras expirar la caché del BFF. Si no hay imagen, se muestra el icono.
4. Define **Valores recomendados** dentro de los **Límites** que vas a permitir.
5. Opcionalmente, restringe tipos y/o colores permitidos y ajusta el **Fee fijo de fabricación**, el **Precio de referencia en tienda** en el bloque **Fabricación**, las **Divisiones verticales por división horizontal** recomendadas y sus límites, y el bloque **Respaldo trasero** (requerido, material recomendado, espesor igual al mueble o específico; habitual 3 mm).
6. Guarda con el botón **Guardar arquetipo** del formulario (FIX-022; también puedes usar el icono estándar de guardado de Odoo). Espera a que expire la caché del BFF (5 s) y recarga el configurador: la nueva tarjeta aparece en el paso 1 sin recompilar la SPA. El botón **Guardar y abrir configurador visual** guarda el registro pendiente y abre `/configurador/?arquetipo=<code>&modo=arquetipo` con el arquetipo preseleccionado; las tarjetas publicadas en `/muebles-a-medida` y `/` usan el mismo enlace y el producto de tienda aparece en `/shop` (categoría **Muebles a medida**) con precio de referencia y CTA **Configurar este arquetipo**.
7. Si desactivas o eliminas un arquetipo, deja de listarse; los estados guardados en el navegador o importados se normalizan al primer arquetipo activo antes de validarse.

---

## 7. Verificar los cambios en el configurador

1. Guarda el cambio en Odoo.
2. Espera unos segundos (TTL de catálogo del BFF, `CATALOG_CACHE_TTL_MS = 5000` por defecto) y recarga <http://localhost:8080/configurador/>. La versión mostrada en la cabecera cambia cuando lo hace algún registro del catálogo.
3. Comprueba el efecto según el caso:
   - **Arquetipo nuevo o editado:** aparece en el paso 1 con su icono o imagen de referencia, descripción, medidas recomendadas y límites; si restringe tipos/colores, el paso 5 filtra los materiales. La imagen se publica en `referenceImageDataUrl` del catálogo y se muestra en la tarjeta del cliente.
   - **Tipo o color:** cambian las etiquetas de tipo/color en el paso 5, las muestras de color PBR y las validaciones de restricciones.
   - **Material, tablero o canto:** cambian precios, peso, opciones del paso 5 y variantes del despiece.
4. Prueba el flujo completo del asistente: **Cargar valores recomendados**, cambio de arquetipo (conserva medidas e interior) y comprobaciones del paso 6.
5. Si el configurador tenía un estado guardado incompatible (arquetipo inactivo, material no permitido o límites cambiados), se normaliza al catálogo vigente y se valida; si no es válido, se descarta y se vuelve al estado por defecto.

---

## 8. Errores frecuentes y solución

| Error / síntoma | Causa probable | Solución |
| --- | --- | --- |
| «El código del arquetipo/tipo/color solo admite minúsculas, números y guion bajo.» | El código tiene mayúsculas, espacios, guiones o está vacío. | Usa `^[a-z0-9][a-z0-9_]*$` (p. ej. `mi_arquetipo`). |
| «El código … debe ser único.» | Otro registro usa ese código. | Elige un código distinto. |
| «El color debe tener el formato hexadecimal #RRGGBB.» | Hexadecimal sin `#`, con 3 dígitos o con caracteres no hexadecimales. | Usa seis dígitos hexadecimales precedidos de `#` (p. ej. `#F2EFE8`). |
| «Los límites de … deben ser positivos y el mínimo no puede superar al máximo.» | Un mínimo es `<= 0` o mayor que su máximo. | Corrige mínimo/máximo. |
| «El … recomendado debe estar dentro de los límites del arquetipo.» | Un valor recomendado queda fuera de sus límites. | Ajusta el recomendado o amplía el límite. |
| «Un arquetipo recto debe tener la misma altura recomendada a izquierda y derecha.» | Geometría `flat_bench` con alturas recomendadas distintas. | Iguala ambas alturas. |
| «El material recomendado … no pertenece a los tipos/colores permitidos.» | El material recomendado incumple una restricción del arquetipo. | Cambia el material recomendado, su tipo/color o amplía las restricciones. |
| «Los límites de divisiones verticales por división horizontal deben ser no negativos y el mínimo no puede superar al máximo.» | Límites de divisiones verticales inválidos o recomendado fuera de rango. | Ajusta `default/min/max_vertical_divisions_per_shelf` (semilla 1, límites 0–6). |
| El formulario no guarda o no abre el configurador visual. | Falta código o algún campo obligatorio/validación. | Usa **Guardar arquetipo**; corrige los campos marcados y pulsa **Guardar y abrir configurador visual** (guarda antes de abrir). |
| «El ancho/alto de tablero debe ser 0 … o al menos 100 mm.» | Tablero de respaldo menor que 100 mm. | Usa `0` (valor de Ajustes) o `>= 100`. |
| El menú **Configurador** no aparece. | El usuario no pertenece a `base.group_system`. | Accede con un administrador; no amplíes permisos a usuarios de tienda. |
| Un cambio no se refleja en el configurador. | Caché del BFF o navegador con estado antiguo. | Espera el TTL de 5 s, recarga y, si hace falta, revisa `docker compose logs server`. |
| El arquetipo desapareció del asistente. | Está inactivo o eliminado en Odoo. | Actívalo o crea uno nuevo; el asistente usa el primer arquetipo activo. |

---

## 9. Buenas prácticas y checklist

- **Crea primero tipos y colores**, después los materiales y por último los arquetipos que los referencian.
- **Desactiva antes que borrar** registros usados por materiales, arquetipos o configuraciones; los borrados pueden quedar bloqueados por `ondelete="restrict"` o dejar recomendados vacíos.
- **Evita duplicar tipos/colores** con códigos distintos para el mismo acabado; usa un solo color normalizado y propaga su hexadecimal.
- **Revisa el impacto** de cambiar el código de un tipo o el hexadecimal de un color: afecta a todos sus materiales.
- **Mantén coherencia entre límites y recomendados** de cada arquetipo: recomendados dentro de rango, banco recto con alturas iguales y recomendados permitidos.
- **Comprueba el configurador** en los pasos 1, 5 y 6 tras cada cambio importante y antes de publicar.
- **Producción:** cambia la contraseña de administrador, restringe el acceso a `/odoo` y revisa **Configurador → Ajustes** (moneda, producto, web del carrito y precios).
- **Copias de seguridad:** haz copia de la base de datos antes de cambios masivos de catálogo.

Checklist rápida antes de dar un cambio por bueno:

- [ ] El tipo/color/material/arquetipo guarda sin errores en Odoo.
- [ ] El registro está **activo** y en la secuencia deseada.
- [ ] El material tiene tipo, color, espesor, precio, densidad, tablero y canto correctos.
- [ ] El arquetipo tiene recomendados dentro de límites y restricciones coherentes con sus recomendados.
- [ ] El arquetipo tiene imagen de referencia (si aplica) y el configurador la muestra en la tarjeta del cliente.
- [ ] El arquetipo tiene fee fijo de fabricación revisado y el configurador muestra el desglose con **Fee de fabricación** y **Costo total**.
- [ ] El arquetipo tiene revisadas las divisiones verticales por división horizontal recomendadas y sus límites; al configurarlas el 3D/despiece/componentes las reflejan.
- [ ] El botón **Guardar arquetipo** guarda altas y cambios; **Guardar y abrir configurador visual** (o el enlace de `/muebles-a-medida`) guarda y carga `/configurador/?arquetipo=<code>` con el arquetipo preseleccionado.
- [ ] El configurador muestra la tarjeta, las etiquetas, el filtrado y los límites esperados tras refrescar.
- [ ] Una configuración de prueba valida y añade al carrito correctamente.

---

## 10. Regenerar las capturas de esta guía

Las 8 capturas de `docs/guias/img/odoo/` se regeneran con el stack Docker levantado:

```bash
docker compose up -d
npm run docs:screenshots:odoo
```

- El script `scripts/capturas-guia-odoo.mjs` usa `playwright-core` con **Microsoft Edge, Google Chrome o Chromium** del sistema (no descarga navegadores). Si el navegador está en una ruta no estándar, define `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- Variables opcionales: `ODOO_BASE_URL` (por defecto `http://localhost:8080`), `ODOO_ADMIN_LOGIN` y `ODOO_ADMIN_PASSWORD` (por defecto `admin`/`admin` del entorno de integración).
- El script inicia sesión como administrador, abre las vistas del menú **Configurador** en modo **solo lectura** (no crea ni modifica registros), comprueba que no haya errores de JavaScript y guarda las capturas a `1440 × 900`.
- Las capturas no contienen credenciales, tokens ni datos personales; solo muestran las vistas y el catálogo de ejemplo.

Capturas generadas:

| Archivo | Contenido |
| --- | --- |
| `01-menu-configurador.png` | Menú **Configurador** con el desplegable **Catálogo** abierto. |
| `02-arquetipos-lista.png` | Listado de arquetipos (semilla y personalizados). |
| `03-arquetipo-formulario.png` | Formulario de `under_stairs_cabinet`: datos, recomendados y valores recomendados. |
| `04-arquetipo-limites.png` | Parte inferior del formulario: límites y restricciones de catálogo. |
| `05-tipos-material.png` | Listado de tipos de material. |
| `06-colores-material.png` | Listado de colores de material con hexadecimal. |
| `07-materiales-lista.png` | Listado de materiales con tipo, color, espesor, precio, tablero y canto. |
| `08-material-formulario.png` | Formulario de `mel-white-18` con PBR y tamaños de tablero. |
