# Instructivo de parametrización — Configurador Infiniti Furniti


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

Guía paso a paso para configurar un mueble a medida en el configurador 3D y añadirlo al carrito de Odoo. El **despiece y los cortes son facultad interna del fabricante**: el cliente solo ve precio, peso y resumen del mueble; el fabricante consulta el despiece histórico en Odoo. Las capturas se generan automáticamente contra el despliegue Docker real (`Odoo 19 + BFF + Nginx/SPA`) con `npm run docs:screenshots`; por eso reflejan el **catálogo, moneda, tema visual y precios vigentes en Odoo** en el momento de generarlas.

- **URL local de integración:** <http://localhost:8080/configurador/>
- **Producción self-hosted:** `https://www.<dominio>/configurador/` (mismo origen que Odoo; ver [`docs/07-despliegue-docker.md`](../07-despliegue-docker.md)).
- **Requisitos del navegador:** Chrome, Edge, Firefox o Safari actuales con WebGL 2. El visor 3D es adaptable a móvil y tableta.
- **Guía relacionada (administradores):** [`guia-administracion-catalogo-odoo.md`](./guia-administracion-catalogo-odoo.md) — cómo parametrizar en Odoo los arquetipos, tipos de material, colores, materiales, tableros y cantos (menú **Configurador**, solo administradores).

## Índice

1. [Antes de empezar: interfaz general](#1-antes-de-empezar-interfaz-general)
2. [Paso 1 — Arquetipo](#2-paso-1--arquetipo)
3. [Paso 2 — Dimensiones](#3-paso-2--dimensiones)
4. [Paso 3 — Maletero superior](#4-paso-3--maletero-superior)
5. [Paso 4 — Interior](#5-paso-4--interior)
6. [Paso 5 — Materiales y herrajes](#6-paso-5--materiales-y-herrajes)
7. [Paso 6 — Resumen y comprobaciones](#7-paso-6--resumen-y-comprobaciones)
8. [Modo Asistente / Experto](#8-modo-asistente--experto)
9. [Unidades cm / mm](#9-unidades-cm--mm)
10. [Visor 3D, cotas y escala humana](#10-visor-3d-cotas-y-escala-humana)
11. [Despiece: facultad del fabricante (no visible al cliente)](#11-despiece-facultad-del-fabricante-no-visible-al-cliente)
12. [Precio, peso, añadir al carrito y verificación en Odoo](#12-precio-peso-añadir-al-carrito-y-verificación-en-odoo)
13. [Uso en móvil](#13-uso-en-móvil)
14. [Ejemplo completo 1 — Armario bajo escalera (`under_stairs_cabinet`)](#14-ejemplo-completo-1--armario-bajo-escalera-under_stairs_cabinet)
15. [Ejemplo completo 2 — Banco / mueble bajo (`custom_bench`)](#15-ejemplo-completo-2--banco--mueble-bajo-custom_bench)
16. [Rangos válidos y comprobaciones](#16-rangos-válidos-y-comprobaciones)
17. [Regenerar las capturas y el catálogo de ejemplo](#17-regenerar-las-capturas-y-el-catálogo-de-ejemplo)

---

## 1. Antes de empezar: interfaz general

![Vista inicial del configurador con el armario bajo escalera seleccionado](./img/01-arquetipo.png)

La pantalla se organiza en cinco zonas:

- **Barra superior:** marca, versión del catálogo y moneda servidos por el BFF desde Odoo (`Catálogo odoo-… · USD`), selector de modo **Asistente / Experto**, selector de unidades **cm / mm** y botón **Restablecer** (vuelve a la configuración por defecto).
- **Panel izquierdo de controles:** en modo Asistente muestra los pasos 1–6 con botones `← Anterior` / `Siguiente →` y los puntos numerados de navegación directa; cada punto indica el estado del paso (correcto, aviso o error) y los problemas del paso actual aparecen inline. **Siguiente →** se deshabilita si el paso actual tiene errores bloqueantes (los avisos no bloquean). En modo Experto muestra todos los bloques en una sola columna con sus problemas inline.
- **Visor 3D central:** vista previa del mueble con materiales y colores del catálogo de Odoo, cotas y escala humana. Se puede orbitar arrastrando y ampliar con rueda o pinza.
- **Inspector derecho:** resumen del mueble (precio orientativo sin impuestos, peso, cajones y desglose comercial con fee de fabricación, costo total y margen), herrajes y **Proyecto** (exportar/importar JSON). El despiece y las operaciones internas no se exponen al cliente.
- **Navegación y enlaces:** la barra superior enlaza Inicio (`/`), Muebles a medida (`/muebles-a-medida`) y Tienda (`/shop`). Abrir `/configurador/?arquetipo=<code>` (enlaces desde la web o botón de Odoo) preselecciona ese arquetipo y limpia el parámetro de la URL.
- **Barra inferior fija:** precio orientativo sin impuestos, peso y cajones, y botón **Añadir al carrito**.

> El tema visual (colores, tipografía, botones y barras) se toma del Website activo de Odoo mediante `GET /api/v1/theme`. Si cambias la paleta en Odoo, basta recargar el configurador para verla aplicada, sin recompilar la SPA. Los arquetipos, tipos de material y colores también se parametrizan en Odoo (menú **Configurador**, visible solo para administradores); el procedimiento paso a paso con capturas está en la [`guía de administración del catálogo`](./guia-administracion-catalogo-odoo.md).

---

## 2. Paso 1 — Arquetipo

**Qué se configura:** el tipo de mueble, que define la geometría base, el comportamiento de la cubierta y los límites/recomendados de parametrización. Los arquetipos se administran en Odoo (**Configurador → Arquetipos**, solo administradores; ver [`guía de administración del catálogo`](./guia-administracion-catalogo-odoo.md#6-arquetipos-de-mueble)) y el configurador muestra los activos que devuelve el catálogo.

| Arquetipo (semilla) | Uso | Comportamiento |
| --- | --- | --- |
| **Armario bajo escalera** (`under_stairs_cabinet`, ◺) | Aprovechar el hueco bajo una escalera | Cubierta inclinada entre la altura izquierda y la derecha; los cajones se apilan bajo la zona más baja. Admite inclinación (alturas distintas) o mueble recto (misma altura, con aviso). |
| **Banco / mueble bajo** (`custom_bench`, ▭) | Recibidor, pie de cama, vestidor | Mueble recto con **una sola altura** uniforme en ambos lados; el interior puede llevar repisas o cajones. |

- Cada tarjeta muestra icono, descripción, dimensiones recomendadas y tipo de geometría (`Cubierta inclinada` o `Altura uniforme`). Pueden existir más arquetipos si se crean en Odoo.
- Elige una tarjeta y pulsa **Siguiente →**; la tarjeta activa queda resaltada en el color primario del tema de Odoo.
- **Cambiar de arquetipo** conserva las medidas, el maletero y el interior actuales, ajustándolos a los límites del nuevo arquetipo (en un mueble recto las dos alturas se igualan) y no reinicia repisas ni cajones; los materiales se mantienen si siguen permitidos.
- **Cargar valores recomendados** aplica los valores por defecto del arquetipo (medidas, maletero, interior y materiales recomendados) conservando las unidades y la vista elegidas.
- La nota bajo las tarjetas indica los límites vigentes del arquetipo (ancho, fondo y alto) y si filtra materiales por tipo o color.
- En el ejemplo de esta guía se parte de **Armario bajo escalera**.

---

## 3. Paso 2 — Dimensiones

**Qué se configura:** ancho, fondo y alturas del mueble. Los valores se muestran en la unidad activa (`cm` o `mm`); internamente el motor trabaja siempre en milímetros.

![Paso 2 con las dimensiones del ejemplo: 180 cm de ancho, 50 cm de fondo, 190 cm de alto a la izquierda y 110 cm a la derecha](./img/02-dimensiones.png)

| Campo | Rango válido (semilla) | Ejemplo (armario) | Notas |
| --- | --- | --- | --- |
| **Ancho total** | 40–400 cm | 180 cm | El ancho interior útil debe quedar ≥ 100 mm tras descontar los dos laterales. |
| **Fondo** | 20–100 cm | 50 cm | Afecta a los laterales, bases y repisas. |
| **Alto lado izquierdo** | 30–300 cm | 190 cm | En `custom_bench` se muestra como **Alto** único. |
| **Alto lado derecho** | 30–300 cm | 110 cm | En `custom_bench` siempre coincide con el izquierdo; en bajo escalera, el lado de menor altura es donde se apilan los cajones. |

- Los mínimos, máximos y pasos de los campos y deslizadores salen de los límites del arquetipo activo en Odoo (la tabla muestra los de la semilla; si un administrador cambia los límites en **Configurador → Arquetipos**, el configurador los aplica al refrescar el catálogo).
- En cada campo puedes escribir el número o usar el deslizador; la ayuda bajo el campo indica el lado más bajo cuando hay pendiente.
- **Validaciones:** si un valor sale de rango, el lateral no cabe o el banco tiene alturas distintas, el error aparece inline en el paso y bloquea **Siguiente →** (si es un error) y **Añadir al carrito**.
- **Conversión de unidades:** al cambiar a `mm` en la barra superior los campos pasan a mostrarse en milímetros (por ejemplo, `180 cm → 1800 mm`) sin alterar la geometría.

---

## 4. Paso 3 — Maletero superior

**Qué se configura:** un compartimento cerrado en la parte alta de la cuña, con base propia y tapa inclinada.

![Paso 3 con el maletero superior activado a 35 cm](./img/03-maletero.png)

- **Añadir maletero superior:** interruptor sí/no.
- **Alto del maletero:** 15–80 cm en la semilla (rango dinámico según `limits.minTopCompartmentHeightCm`/`maxTopCompartmentHeightCm` del arquetipo; solo activo cuando el interruptor está encendido). En el ejemplo se usa **35 cm**.
- **Validación:** el maletero debe dejar al menos 80 mm de cuerpo útil por debajo; si es demasiado alto, se marca el error `TOP_COMPARTMENT_TOO_TALL` inline en este paso, se bloquea **Siguiente →** y el carrito.
- En el arquetipo `custom_bench` el maletero también está disponible, aunque el ejemplo de banco lo deja desactivado.

---

## 5. Paso 4 — Interior

**Qué se configura:** número de repisas, **divisiones verticales por división horizontal**, cajones, holgura entre frentes y apertura de cajones para la vista previa.

![Paso 4 con 3 repisas, divisiones verticales, 2 cajones, holgura de 4 mm y cajones abiertos al 100 %](./img/04-interior.png)

| Control | Rango válido (semilla) | Ejemplo (armario) | Notas |
| --- | --- | --- | --- |
| **Repisas** | 0–12 (entero) | 3 | Cada repisa ocupa una balda horizontal en el cuerpo principal. Si quedan demasiado juntas bajo la cubierta se muestra un aviso. |
| **Divisiones verticales por división horizontal** | 0–6 (entero) | 1 | Añade paneles verticales en cada división horizontal: nivel inferior (aunque haya cajones; sin repisas ni cajones ese espacio es el nivel 1), vanos entre repisas, último vano y maletero superior si está activo, repartidos en el ancho interior. Se incluyen en el 3D, despiece, componentes, peso y costos. |
| **Cajones** | 0–8 (entero) | 2 | Cada fila se divide en tantas columnas como divisiones verticales + 1; cada celda (frente) consume un kit de herraje. |
| **Holgura entre frentes** | 3–20 mm | 4 mm | Se descuenta del ancho del frente. El rango y el deslizador usan los límites del arquetipo (`minDrawerGapMm`/`maxDrawerGapMm`); en la semilla la validación exige ≥ 3 mm. |
| **Abrir cajones (vista)** | 0–100 % | 100 % | Solo afecta a la animación de la escena 3D; no cambia medidas ni precio. |

- Los mínimos/máximos de repisas, divisiones verticales por división horizontal, cajones y holgura se leen de `archetype.limits` en Odoo; los botones `−` / `+` cambian la cantidad de uno en uno.
- Si las divisiones verticales dejan compartimentos de menos de 80 mm de ancho, se muestra el aviso `VERTICAL_DIVISIONS_TOO_TIGHT`.
- Los cajones se colocan apilados en la zona más baja de la cubierta: cada frente debe medir al menos **120 mm** de alto y **50 mm** de ancho, y la pila completa (con holguras) debe caber en la altura interior disponible.
- Si los cajones no caben bajo la inclinación o el frente queda demasiado estrecho, el error se lista inline en este paso, se bloquea **Siguiente →** y se desactiva el carrito.

---

## 6. Paso 5 — Materiales y herrajes

**Qué se configura:** tablero principal (laterales, base, repisas y divisiones verticales), tablero secundario (cubierta y frentes de cajón), **respaldo trasero** (si el arquetipo lo requiere o es opcional, color/tipo de material y espesor igual al mueble o personalizado) y kit de herraje de cajones. Todo sale del catálogo de Odoo; no hay colores ni tipos fijos en el frontend.

![Paso 5 con Melamina blanca como tablero principal, Roble natural como secundario y Kit de cajón premium](./img/05-materiales.png)

- Cada opción muestra muestra de color (o textura), **tipo** de material, **color** (nombre y código `#RRGGBB`), **espesor**, **precio por m²** en la moneda de Odoo, indicador **Textura** si aplica y los **tamaños de tablero disponibles** (variantes y lotes) configurados para ese material en Odoo.
- Si el arquetipo restringe tipos o colores, el paso muestra una nota **Filtrado por arquetipo** y solo lista los materiales permitidos; las etiquetas de tipo y color se resuelven desde `materialTypes[]` y `colors[]` del catálogo de Odoo.
- **Tablero principal:** estructura (laterales, base, repisas y divisiones verticales).
- **Tablero secundario:** cubierta, frentes de cajón y puertas.
- **Puertas y apertura:** además del modo (sin puertas, por división horizontal o vertical), se elige el **Sentido de apertura** (izquierda, derecha, arriba o abajo) y el deslizador **Abrir puertas (vista)** 0–100 %, que anima las puertas en 3D sobre su bisagra igual que **Abrir cajones (vista)**; solo afecta a la vista previa.
- **Respaldo trasero:** si el arquetipo lo exige, **Incluir respaldo** queda activado y bloqueado; si no, se puede activar/desactivar. Se elige **Color y tipo de material** entre los permitidos y el **Espesor del respaldo**: **Igual al mueble** (espesor del tablero principal) o **Personalizado** (habitual 3 mm; rango 0,5–50 mm). Se dibuja en el visor 3D y se incluye en despiece, componentes, peso y precio.
- **Herraje de cajones:** precio por kit y peso unitario; se aplica un kit por cada celda de cajón (fila × columna).
- El ejemplo usa **Melamina blanca 18 mm** (principal), **Roble natural 18 mm** (secundario) y **Kit de cajón premium**.

![Sección Respaldo trasero con material, color y espesor configurable](./img/05c-respaldo.png)

![Final del paso 5 con el herraje de cajón premium seleccionado y la nota de kits por cajón](./img/05b-materiales-herraje.png)

### Catálogo de ejemplo observado en Odoo 19

Estos son los 7 materiales, 5 tipos de material, 7 colores y 2 herrajes sembrados por el addon `infiniti_configurator` v1.12.0 en la base de integración (moneda `USD`; fee fijo de fabricación 10 USD por arquetipo, tarifas/hora de centros y divisiones verticales por división horizontal 1–6 configurables). Puedes cambiarlos en Odoo (**Configurador → Arquetipos**, **Catálogo → Materiales / Tipos de material / Colores de material / Tamaños de tablero / Cantos / Herrajes**; menú visible solo para administradores; procedimiento en la [`guía de administración del catálogo`](./guia-administracion-catalogo-odoo.md)) y el configurador los mostrará al recargar o al expirar la caché de 5 s del BFF:

- **Tipos de material:** Melamina (`melamine`), Melamina texturizada (`textured_melamine`), Contrachapado (`plywood`), MDF lacado (`mdf_lacquered`), Madera maciza (`solid_wood`).
- **Colores:** Blanco (`white`, `#F2EFE8`), Roble natural (`oak`, `#B88A5A`), Grafito (`graphite`, `#5B5F66`), Gris perla (`grey`, `#C9C7C1`), Antracita (`antracite`, `#3A3D42`), Abedul (`birch`, `#D9B77C`), Roble macizo (`solid_oak`, `#9C6B3F`).

| Material | Código | Tipo | Espesor | Precio/m² | Tableros disponibles (mm) | Canto por defecto |
| --- | --- | --- | --- | --- | --- | --- |
| Melamina blanca 18 mm | `mel-white-18` | Melamina | 18 mm | 28,00 US$ | 2400 × 3050 (Habitual), 2070 × 2800 (Lote alternativo), 1220 × 2440 (Lote taller) | Canto PVC blanco 22 mm |
| Roble natural 18 mm | `mel-oak-18` | Melamina | 18 mm | 39,00 US$ | 2400 × 3050 (Habitual), 1220 × 2440 (Lote taller) | Canto PVC roble 22 mm |
| Melamina grafito 18 mm | `mel-graphite-18` | Melamina | 18 mm | 34,00 US$ | 2070 × 2800 (Habitual), 1220 × 2440 (Lote taller) | Canto ABS grafito 22 mm |
| Lacado gris perla 19 mm | `lac-grey-19` | MDF lacado | 19 mm | 54,00 US$ | 2070 × 2800 (Habitual), 1220 × 2440 (Lote taller) | Canto PVC blanco 22 mm |
| Melamina texturizada antracita 18 mm | `tex-antracite-18` | Melamina texturizada | 18 mm | 33,00 US$ | 2070 × 2800 (Habitual), 1220 × 2440 (Lote taller) | Canto ABS grafito 22 mm |
| Contrachapado de abedul 18 mm | `ply-birch-18` | Contrachapado | 18 mm | 52,00 US$ | 1220 × 2440 (Habitual), 1525 × 2440 (Lote alternativo) | Canto PVC roble 22 mm |
| Roble macizo 20 mm | `solid-oak-20` | Madera maciza | 20 mm | 96,00 US$ | 1220 × 2440 (Habitual), 2070 × 2800 (Lote alternativo) | Canto PVC roble 22 mm |

| Herraje | Código | Precio/kit | Peso |
| --- | --- | --- | --- |
| Kit de cajón premium | `kit-drawer-premium` | 25,00 US$ | 1,20 kg |
| Kit de cajón básico | `kit-drawer-basic` | 12,50 US$ | 0,90 kg |

> Los importes son los del catálogo de ejemplo en el momento de redactar la guía; en tu instalación mandan los precios configurados en Odoo y el BFF los recalcula al añadir al carrito.

---

## 7. Paso 6 — Resumen y comprobaciones

**Qué se configura:** repaso final de medidas, interior y maletero, opciones de vista y comprobaciones antes de añadir al carrito.

![Paso 6 con el resumen del armario válido y el mensaje Todo correcto](./img/06-resumen.png)

- **Ficha rápida:** arquetipo, medidas (ancho × fondo × alto izq./der.), interior (repisas, divisiones verticales por división horizontal y cajones), maletero y materiales seleccionados (principal, secundario y herraje).
- **Estado por pasos:** lista los 6 pasos con su estado (**Correcto**, **Aviso** o **Error**) y el número de incidencias; los pasos 1–5 incluyen un botón **Ir al paso** para corregir directamente lo que corresponda.
- **Mostrar cotas:** activa/desactiva las etiquetas de medidas sobre la escena 3D.
- **Silueta humana de referencia:** muestra una silueta realista de persona de pie junto al mueble, con los pies apoyados en el piso y una sombra de contacto; la **estatura de referencia** se ajusta entre 100 y 230 cm (175 cm por defecto).
- **Comprobaciones:** si todo es válido aparece *«Todo correcto: la configuración es válida y puede añadirse al carrito»*. Si hay errores o avisos se listan con su severidad; los errores bloquean el carrito y los avisos solo informan.
- **Proyecto:** en el inspector derecho puedes **Exportar JSON** (esquema versionado `3.0.0`, sin precios) e **Importar JSON**; el archivo importado se normaliza frente al catálogo actual (arquetipo activo, límites, materiales, vista y paso), se valida con Zod y las reglas de negocio antes de aplicarse y nunca restaura una configuración inválida.

---

## 8. Modo Asistente / Experto

![Modo Experto con todos los bloques de parametrización en una sola columna](./img/07-experto.png)

- **Asistente:** recorrido guiado en 6 pasos con navegación `← Anterior` / `Siguiente →` y puntos numerados con estado; **Siguiente →** se bloquea solo si el paso actual tiene errores (los avisos no bloquean).
- **Experto:** muestra de una vez los bloques 01 Arquetipo, 02 Dimensiones, 03 Maletero superior, 04 Interior, 05 Materiales y herrajes y 06 Vista y comprobaciones, con el mismo motor de validación, problemas inline por bloque y la misma barra de carrito.
- Cambia entre ambos con el selector **Asistente / Experto** de la barra superior; la configuración y las vistas se conservan.
- **Restablecer** devuelve el estado por defecto del catálogo (primer arquetipo activo, en la semilla armario bajo escalera en cm, paso 1).
- La configuración se guarda en el `localStorage` del navegador (`infiniti.configurator.state.v2`) y al recargar se normaliza frente al catálogo actual y se revalida; si el arquetipo o un material ya no existen o cambiaron los límites, se ajusta al catálogo vigente y, si no es válida, se vuelve al estado por defecto.

---

## 9. Unidades cm / mm

![Paso 2 en milímetros: 1800 mm de ancho, 500 mm de fondo, 1900 mm y 1100 mm de altura](./img/08-unidades-mm.png)

- El selector **cm / mm** de la barra superior cambia solo la presentación: la geometría, el precio, el peso y el despiece se calculan en **milímetros internos** y no cambian al alternar unidades.
- En `cm` los campos admiten decimales y paso de 1 cm; en `mm` el paso es de 10 mm y los valores se redondean a milímetros.
- La cabecera de la vista 3D, las etiquetas de cotas y los campos del asistente usan la unidad activa. Los tamaños de tablero y espesores se muestran siempre en mm.
- El despiece interno (piezas, tableros y cortes) se calcula siempre en milímetros para costes y fabricación, aunque no se muestra al cliente.

---

## 10. Visor 3D, cotas y escala humana

- **Geometría:** los arquetipos activos del catálogo (en la semilla, armario bajo escalera y banco/mueble bajo) se generan de forma determinista a partir del estado JSON; la cubierta inclinada, el maletero, las repisas, las divisiones verticales por división horizontal y los frentes de cajón se reconstruyen al instante.
- **Materiales PBR:** color, rugosidad, metalicidad y textura (si existe) se toman del material seleccionado en el catálogo de Odoo. Los colores de acento, suelo, líneas de cota y etiquetas proceden del tema de Odoo aplicado como variables CSS y se regeneran al cambiar la versión del tema.
- **Cotas 3D:** etiquetas de ancho, fondo y alturas sobre el mueble (activables en Resumen o Experto). En la captura del paso 2 se ven `Ancho 180 cm`, `Fondo 50 cm`, `Alto 190 cm` y `Alto 110 cm`.
- **Cajones:** el deslizador **Abrir cajones (vista)** anima la apertura para revisar el interior; en la captura del paso 4 están al 100 %.
- **Escala humana:** activa la silueta de referencia y ajusta su estatura entre 100 y 230 cm para valorar proporciones.
- **Controles:** arrastra para orbitar y usa la rueda o pinza para ampliar; en móvil los gestos táctiles funcionan igual.

---

## 11. Despiece: facultad del fabricante (no visible al cliente)

El configurador del cliente **no muestra el despiece, las piezas, los tableros ni los cortes**. El motor determinista de `src/core` sigue calculando internamente el BOM y el plan de corte para:

- calcular costes (tableros, canto, herrajes), peso y el snapshot de fabricación que viaja al BFF/Odoo;
- generar el **documento histórico de despiece** (`infiniti.despiece.document`) con snapshot JSON, hash, imagen de referencia y PDF en Odoo, incluidas las piezas `División vertical nivel i - j` cuando están configuradas;
- alimentar la orden de fabricación, las operaciones por centro y el consumo de materiales.

El fabricante consulta el despiece desde Odoo:

- **Configurador → Despieces históricos** o **Fabricación → Operaciones → Despieces históricos**;
- botón **Despiece** en la orden de fabricación (PDF con piezas, componentes —incluidas las divisiones verticales—, tableros y referencia visual);
- componentes y operaciones en la ficha de la orden de fabricación.

El script de capturas verifica que el inspector del cliente no contiene `Despiece y cortes`, `Componentes y cantos` ni el visor de corte. El diseño del despiece (guillotina 2D, kerf, veta, variantes/lotes de tablero y retazos) se documenta en [`docs/02-domain-rules.md`](../../02-domain-rules.md) y [`docs/guias/guia-fabricacion-odoo.md`](./guia-fabricacion-odoo.md).

---

## 12. Precio, peso, añadir al carrito y verificación en Odoo

![Barra inferior de carrito con la confirmación Añadido al carrito y el número de pedido de Odoo](./img/11-carrito.png)

- La **barra inferior fija** muestra el **precio orientativo sin impuestos**, el peso estimado, los cajones y el botón **Añadir al carrito**.
- El desglose del inspector separa tableros, canto, herrajes, subtotal de materiales, **fee de fabricación**, **costo total**, margen y total sin impuestos; no muestra piezas, operaciones por centro ni cortes.
- Si la configuración tiene errores, el botón se deshabilita y muestra el primer error; si todo es válido, al pulsar **Añadir al carrito** la SPA envía el estado JSON al BFF con una cabecera `Idempotency-Key`.
- **El navegador nunca fija precios:** el BFF valida y recalcula el despiece, peso y precio con el catálogo de Odoo, crea o actualiza la línea del pedido en Odoo y devuelve `orderName`, `lineId` y `cartUrl`. Reintentar un envío fallido reutiliza la misma clave para no duplicar líneas.
- Al completarse se muestra **«Añadido al carrito»** con el **Pedido** (`S0000x`) y los botones **Ver carrito →** y **Seguir configurando**.

![Verificación en /shop/cart: el producto configurado aparece en el carrito de Odoo con subtotal, impuestos y total](./img/12-shop-cart.png)

- **Ver carrito →** abre `/shop/cart` en el mismo origen, con la sesión del visitante: allí Odoo aplica impuestos, muestra el producto configurado y permite continuar al checkout.
- En la captura de ejemplo se muestra el pedido borrador creado (`S0000x`); en la base de integración el impuesto por defecto es del 15 % y la moneda USD (configurables en Odoo).
- El carrito de `website_sale` utiliza la cookie de sesión del navegador; en un contexto nuevo de navegador (como el que usa el script de capturas) Odoo crea un pedido borrador nuevo.

---

## 13. Uso en móvil

![Vista móvil 390 × 844 del configurador con la barra superior y el paso 1](./img/13-movil.png)

![Vista móvil con los controles de parametrización apilados y la barra superior adaptada](./img/14-movil-parametros.png)

- En pantallas pequeñas el layout pasa a una columna: controles, visor 3D e inspector, con la barra de precio y carrito fija abajo.
- Los controles táctiles permiten escribir valores, usar los deslizadores, cambiar de paso y orbitar/ampliar la escena 3D con gestos.
- La barra superior envuelve sus controles (Asistente/Experto, cm/mm, Restablecer) para seguir siendo usable a 390 px de ancho.

---

## 14. Ejemplo completo 1 — Armario bajo escalera (`under_stairs_cabinet`)

Recorrido de las capturas 01–12. Todos los valores son válidos con el catálogo de ejemplo.

| Parámetro | Valor |
| --- | --- |
| Arquetipo | **Armario bajo escalera** (`under_stairs_cabinet`) |
| Unidades | `cm` (también comprobado en `mm` en la captura 08) |
| Ancho total | **180 cm** (1800 mm) |
| Fondo | **50 cm** (500 mm) |
| Alto lado izquierdo | **190 cm** (1900 mm) |
| Alto lado derecho | **110 cm** (1100 mm) |
| Maletero superior | **Activado**, alto **35 cm** |
| Repisas | **3** |
| Cajones | **2**, holgura **4 mm**, vista abierta al **100 %** |
| Tablero principal | **Melamina blanca 18 mm** (`mel-white-18`) |
| Tablero secundario | **Roble natural 18 mm** (`mel-oak-18`) |
| Herraje de cajones | **Kit de cajón premium** (`kit-drawer-premium`) |
| Cotas 3D | Activadas |
| Silueta humana | Desactivada (estatura de referencia 175 cm) |

**Resultado:** configuración válida sin errores ni avisos. El configurador muestra el resumen del mueble (precio, peso, cajones y desglose) sin exponer el despiece. Al añadir al carrito se creó un pedido borrador nuevo (`S0000x`) y `/shop/cart` mostró el producto configurado; el fabricante recibe el despiece histórico y el PDF en Odoo.

Configuración lista para pegar en **Importar JSON**:

```json
{
  "schemaVersion": "3.0.0",
  "type": "under_stairs_cabinet",
  "archetype": "under_stairs_cabinet",
  "units": "cm",
  "dimensions": {
    "widthCm": 180,
    "depthCm": 50,
    "heightLeftCm": 190,
    "heightRightCm": 110
  },
  "params": {
    "topCompartment": {
      "enabled": true,
      "heightCm": 35
    },
    "interior": {
      "shelvesCount": 3,
      "verticalDivisionsPerShelf": 1,
      "drawersCount": 2,
      "drawerGapMm": 4
    },
    "backPanel": {
      "enabled": false,
      "materialId": "mel-white-18",
      "thicknessMode": "custom",
      "thicknessMm": 3
    },
    "doors": {
      "mode": "none",
      "opening": "left"
    }
  },
  "materials": {
    "primaryId": "mel-white-18",
    "secondaryId": "mel-oak-18",
    "hardwareId": "kit-drawer-premium"
  },
  "viewport": {
    "mode": "wizard",
    "stepId": "resumen",
    "showDimensions": true,
    "showHumanScale": false,
    "humanHeightCm": 175,
    "openFactor": 1
  }
}
```

---

## 15. Ejemplo completo 2 — Banco / mueble bajo (`custom_bench`)

Ejemplo recto con una sola altura, un cajón y materiales con tableros de distinto tamaño (melamina grafito 2070 × 2800 mm y roble natural 2400 × 3050 mm).

![Resumen del banco con 140 × 40 × 45 cm, 1 repisa, 1 cajón y comprobaciones correctas](./img/15-banco-resumen.png)

| Parámetro | Valor |
| --- | --- |
| Arquetipo | **Banco / mueble bajo** (`custom_bench`) |
| Unidades | `cm` |
| Ancho total | **140 cm** |
| Fondo | **40 cm** |
| Alto | **45 cm** (altura uniforme en ambos lados) |
| Maletero superior | **Desactivado** |
| Repisas | **1** |
| Cajones | **1**, holgura **4 mm** |
| Tablero principal | **Melamina grafito 18 mm** (`mel-graphite-18`, variante Estándar 2070 × 2800 mm) |
| Tablero secundario | **Roble natural 18 mm** (`mel-oak-18`, variante Estándar 2400 × 3050 mm) |
| Herraje de cajones | **Kit de cajón básico** (`kit-drawer-basic`) |

**Resultado:** configuración válida. El cajón mide 120 mm de alto (mínimo permitido) y cabe de sobra en los 404 mm de altura interior. El despiece interno conserva las variantes/lotes de tablero configurados en Odoo (`Estándar · Habitual` en ambos casos) para el fabricante, pero no se muestra al cliente.

Configuración lista para pegar en **Importar JSON**:

```json
{
  "schemaVersion": "3.0.0",
  "type": "bench",
  "archetype": "custom_bench",
  "units": "cm",
  "dimensions": {
    "widthCm": 140,
    "depthCm": 40,
    "heightLeftCm": 45,
    "heightRightCm": 45
  },
  "params": {
    "topCompartment": {
      "enabled": false,
      "heightCm": 35
    },
    "interior": {
      "shelvesCount": 1,
      "verticalDivisionsPerShelf": 1,
      "drawersCount": 1,
      "drawerGapMm": 4
    },
    "backPanel": {
      "enabled": false,
      "materialId": "mel-white-18",
      "thicknessMode": "custom",
      "thicknessMm": 3
    },
    "doors": {
      "mode": "none",
      "opening": "left"
    }
  },
  "materials": {
    "primaryId": "mel-graphite-18",
    "secondaryId": "mel-oak-18",
    "hardwareId": "kit-drawer-basic"
  },
  "viewport": {
    "mode": "wizard",
    "stepId": "resumen",
    "showDimensions": true,
    "showHumanScale": false,
    "humanHeightCm": 175,
    "openFactor": 0
  }
}
```

---

## 16. Rangos válidos y comprobaciones

| Campo / regla | Rango o condición | Mensaje / efecto |
| --- | --- | --- |
| Ancho total | 40–400 cm | Error `OUT_OF_RANGE` si se sale del rango. |
| Fondo | 20–100 cm | Error `OUT_OF_RANGE` si se sale del rango. |
| Alto lado izquierdo / derecho | 30–300 cm | Error `OUT_OF_RANGE` si se sale del rango. |
| Alto en banco | 30–300 cm, igual en ambos lados | `BENCH_MUST_BE_FLAT` si difieren. |
| Ancho interior | ≥ 100 mm tras restar 2 × espesor | `WIDTH_TOO_SMALL` si no cabe. |
| Inclinación en bajo escalera | Alturas distintas | Aviso `SLOPE_NOT_SET` si son iguales (se muestra como mueble recto). |
| Maletero superior | 15–80 cm si está activado | `TOP_COMPARTMENT_TOO_TALL` si deja menos de 80 mm de cuerpo útil. |
| Repisas | 0–12 (entero) | Aviso `SHELVES_TOO_TIGHT` si no caben con holgura. |
| Divisiones verticales por división horizontal | 0–6 (entero) | Error `OUT_OF_RANGE` fuera de límites; aviso `VERTICAL_DIVISIONS_TOO_TIGHT` si el compartimento queda < 80 mm. Aplica a cada nivel del cuerpo (incluido el inferior con o sin cajones), divide los cajones en columnas y al maletero; con 0 no se generan paneles. |
| Cajones | 0–8 (entero) | `DRAWER_EXCEEDS_SLOPE` si la pila no cabe; `DRAWER_TOO_NARROW` si el frente mide menos de 50 mm; `DRAWER_TOO_SHORT` si el frente mide menos de 120 mm. |
| Holgura entre frentes | 3–20 mm | Error `OUT_OF_RANGE` fuera de 3–20 mm (el deslizador permite 0–20, pero la validación exige ≥ 3 mm). |
| Abrir cajones (vista) | 0–100 % | Solo visual; deshabilitado si no hay cajones. |
| Estatura de referencia | 100–230 cm | Solo visual (silueta humana). |
| Arquetipo | Debe existir en el catálogo de Odoo | `UNKNOWN_ARCHETYPE` si no existe. |
| Límites del arquetipo | Los define cada arquetipo en Odoo; la tabla muestra los de la semilla | `OUT_OF_RANGE` con los mínimos/máximos del arquetipo activo; el error aparece inline en su paso y bloquea **Siguiente →**. |
| Materiales permitidos | Si el arquetipo define tipos/colores permitidos, ambos materiales deben cumplirlos | `MATERIAL_TYPE_NOT_ALLOWED` / `MATERIAL_COLOR_NOT_ALLOWED` inline en el paso 5; el material debe tener color normalizado (`colorId`) si hay restricción de color. |
| Materiales y herraje | Deben existir en el catálogo de Odoo | `UNKNOWN_MATERIAL` / `UNKNOWN_HARDWARE` si no existen. |
| Peso, precio y despiece | Se recalculan siempre en el BFF con el catálogo de Odoo | El servidor puede rechazar una configuración inválida aunque el navegador la haya aceptado. |

---

## 17. Regenerar las capturas y el catálogo de ejemplo

Las 16 capturas de este instructivo (incluidas `04b-puertas.png` y `05c-respaldo.png`) en `docs/guias/img/` se regeneran con un solo comando, con el stack Docker levantado:

```bash
docker compose up -d
npm run docs:screenshots
```

- El script `scripts/capturas-instructivo.mjs` usa `playwright-core` con **Microsoft Edge, Google Chrome o Chromium** instalado en el sistema (no descarga navegadores). Si el navegador está en una ruta no estándar, define `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; si el stack no está en `http://localhost:8080`, define `INSTRUCTIVO_BASE_URL`.
- Abre un contexto limpio (sin `localStorage` ni cookies previas), espera el `canvas` 3D y los estados reales del configurador, rellena los controles reales de los pasos 1–6 (incluidos tarjetas de arquetipo, límites dinámicos y selectores de material/herraje), cambia a modo Experto y unidades `mm`, comprueba que el despiece **no** se muestra al cliente, pulsa **Añadir al carrito** y verifica `/shop/cart` en Odoo.
- También recorre el ejemplo `custom_bench` y toma capturas móviles a `390 × 844`; las de escritorio son `1440 × 900`.
- **Datos reales:** cada ejecución añade una línea a un pedido borrador nuevo de Odoo (como un visitante anónimo) y usa el catálogo, moneda, impuesto y tema vigentes (última verificación: catálogo `odoo-20261224233218314187`, pedido `S00031`, fee de fabricación y divisiones verticales incluidos). No se usan credenciales, tokens ni datos personales en las capturas.
- El script falla con código de salida ≠ 0 si algún ejemplo no es válido, si el despiece aparece en el inspector del cliente, si falla `/shop/cart` o si aparece algún error de consola/JavaScript.
- Las capturas reflejan el asistente mejorado: estado por pasos, tarjetas de arquetipo con dimensiones recomendadas, botón **Cargar valores recomendados**, límites dinámicos, filtro de materiales y resumen con materiales y accesos **Ir al paso**.
- Las 8 capturas de la guía de administración del catálogo (`docs/guias/img/odoo/`) se regeneran aparte con `npm run docs:screenshots:odoo` (solo lectura en Odoo, requiere administrador; ver [`guia-administracion-catalogo-odoo.md`](./guia-administracion-catalogo-odoo.md#10-regenerar-las-capturas-de-esta-guía)).

Capturas generadas:

| Archivo | Contenido |
| --- | --- |
| `01-arquetipo.png` | Vista inicial y paso 1 (Arquetipo). |
| `02-dimensiones.png` | Paso 2 con las medidas del armario bajo escalera. |
| `03-maletero.png` | Paso 3 con maletero de 35 cm. |
| `04-interior.png` | Paso 4 con 3 repisas, divisiones verticales por división horizontal, 2 cajones divididos en columnas y apertura al 100 %. |
| `04b-puertas.png` | Paso 4 con puertas por división vertical encima de los cajones, apertura derecha animada al 100 %. |
| `05-materiales.png` | Paso 5 con tableros y herraje seleccionados. |
| `05c-respaldo.png` | Sección **Respaldo trasero**: material/color y espesor personalizado (3 mm). |
| `05b-materiales-herraje.png` | Paso 5 desplazado al herraje de cajón premium y su nota. |
| `06-resumen.png` | Paso 6 con comprobaciones correctas. |
| `07-experto.png` | Modo Experto. |
| `08-unidades-mm.png` | Paso 2 en milímetros. |
| `11-carrito.png` | Confirmación de añadido al carrito con número de pedido. |
| `12-shop-cart.png` | Verificación en `/shop/cart` de Odoo. |
| `13-movil.png` | Vista móvil 390 × 844 (cabecera y paso 1). |
| `14-movil-parametros.png` | Vista móvil con los controles de parametrización apilados. |
| `15-banco-resumen.png` | Ejemplo `custom_bench` en el paso Resumen. |
