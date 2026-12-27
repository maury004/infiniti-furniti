# 11 — Contenido del sitio web Odoo: fábrica de muebles, insumos y accesorios

- **Estado:** **Hecho** — contenido y funcionalidad publicados en Odoo Website/eCommerce (FIX-021, 2026-12-24); textos/precios/stock de ejemplo editables por el negocio.
- **Fecha:** 2026-12-24.

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.21.1 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**154/154** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- **Objetivo:** definir y publicar el contenido del sitio web de la fábrica de muebles en Odoo, incluyendo la presentación de la fábrica, el configurador de muebles a medida y una tienda de **insumos y accesorios** organizada al estilo de referencias como Kywi/IKEA (cajas/cestos plegables, organización y ferretería), sin copiar textos de terceros, con enlaces cruzados entre páginas, productos y configuradores.
- **Referencias de inspiración (solo estructura/comercial):**
  - Kywi — caja organizadora plegable 30×30 cm gris x1: <https://www.kywi.com.ec/caja-organizar-plegable-30x30cm-gris-x1/p>
  - IKEA — catálogo de cajas y cestos plegables: <https://www.ikea.com/es/es/cat/cajas-cestos-10550/f/cajas-cestos-plegable-f-feature--47467/>
- **Relacionados:** [`docs/08-next-steps.md`](./08-next-steps.md) (FIX-021), [`docs/manual-tecnico.md`](./manual-tecnico.md), [`docs/guias/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md), [`docs/guias/guia-administracion-catalogo-odoo.md`](./guias/guia-administracion-catalogo-odoo.md).

## 0. Implementación publicada y enlaces

- **Addon:** `odoo/addons/infiniti_configurator/website_content.py` crea/actualiza de forma idempotente páginas, menú, categorías y productos; migraciones `19.0.1.7.0`/`19.0.1.9.0`/`19.0.1.10.0`/`19.0.1.11.0` y `post_init_hook` lo ejecutan automáticamente (versión actual del addon `1.12.0`); los arquetipos sincronizan su producto de tienda al crearse/editándose. Las páginas sembradas llevan `data-infiniti-seed="1"` para actualizarse sin pisar ediciones del editor web; los productos se identifican por SKU `ORG-*`, `HER-*`, `INS-*` e `INF-ARCH-*` (este último por arquetipo).
- **Componentes del theme Odoo:** las páginas y la ficha de producto usan snippets/clases estándar del Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc o_cc1..5`, `o_colored_level`, `bg-o-color-*`/`text-o-color-*`, `btn-primary`, formularios `s_website_form`) y `views/website_templates.xml` usa las mismas clases en la llamada a la acción y el pie; no hay colores hexadecimales ni estilos inline fijos en el HTML, por lo que la paleta y tipografía del Website activo se aplican de forma automática.
- **Plantillas:** `views/website_templates.xml` añade en **todas las fichas de producto** el bloque **¿Necesitas un mueble a medida?** con botones a `/configurador/`, `/muebles-a-medida`, `/shop` y a cada configurador por arquetipo (`/configurador/?arquetipo=<code>`), además del pie de página con enlaces a fábrica, configurador, tienda y legales.
- **Páginas publicadas:** `/` (Inicio), `/fabrica`, `/muebles-a-medida`, `/guias`, `/contacto`, `/contacto-gracias` y legales `/privacidad`, `/terminos`, `/envios-devoluciones`, `/garantia`; metadatos SEO (`website_meta_title`/`description`) configurados.
- **Menú principal:** Inicio · Fábrica · Muebles a medida · Tienda · Guías · Contacto · **Configurar mi mueble** (`/configurador/`).
- **Enlaces entre arquetipos y definidor visual:** las tarjetas de arquetipos de `/muebles-a-medida` y la portada enlazan a `/configurador/?arquetipo=<code>` (el configurador abre con ese arquetipo preseleccionado y limpia el parámetro de la URL); el formulario de `infiniti.archetype` en Odoo incorpora el botón **Guardar y abrir configurador visual** (y **Guardar arquetipo**, FIX-022) y la lista el acceso al mismo destino. El configurador incluye en su barra superior enlaces a Inicio, Muebles a medida y Tienda.
- **Tienda publicada:** 5 categorías (`Muebles a medida`, `Organización y cajas`, `Tableros y cantos`, `Herrajes y mecanismos`, `Accesorios de organización`) y **8 productos de ejemplo** publicados con imagen generada, ficha/descripción HTML, especificaciones, SEO, precio e inventario inicial de ejemplo (25 ud en `WH/Stock`): caja plegable 30×30 gris, caja plegable 30×20 beige, caja con tapa 40×30×25, cesto plegable 40×30×25, set 3 cajas 30×30, organizador de cajón 5 compartimentos, corredera telescópica 45 cm y tablero de melamina 18 mm.
- **Arquetipos como productos configurables (FIX-024):** cada arquetipo sincroniza un `product.template` (`INF-ARCH-<CODE>`, tipo servicio, publicado si está activo, precio de referencia `website_price`) en la categoría **Muebles a medida** (`/shop`): p. ej. **Armario bajo escalera a medida** (464,49 USD) y **Banco / mueble bajo a medida** (264,88 USD); el precio de referencia se recalcula desde el BOM según el uso de cada tablero, más los arquetipos activos que cree el negocio. Su ficha muestra **Configura tu … a medida** con botón **Configurar este arquetipo** (`/configurador/?arquetipo=<code>`), explica qué se puede personalizar (incluido el respaldo) y oculta el carrito directo para que la compra se configure en 3D; en `/muebles-a-medida` cada tarjeta enlaza al configurador y a la ficha del producto.
- **Capturas reales:** `docs/guias/img/web/` (`01-inicio.png` a `07-producto-arquetipo.png`), regenerables con `npm run docs:screenshots:web` (solo lectura, sin crear pedidos).

![Inicio del sitio web con hero, configurador y productos destacados](./guias/img/web/01-inicio.png)

![Muebles a medida con tarjetas de arquetipo y enlaces al configurador visual](./guias/img/web/02-muebles-a-medida.png)

![Ficha de producto con bloque de enlaces a configuradores por arquetipo](./guias/img/web/06-producto-enlaces-configurador.png)

![Producto de arquetipo con CTA para configurar a medida y sin carrito directo](./guias/img/web/07-producto-arquetipo.png)

## 1. Arquitectura del sitio (Odoo Website + eCommerce)

| Menú | Ruta publicada | Tipo de página |
| --- | --- | --- |
| **Inicio** | `/` | Página Website con bloques (hero, beneficios, categorías, CTA configurador). |
| **Fábrica** | `/fabrica` | Página informativa: historia, proceso, materiales, calidad, sostenibilidad. |
| **Muebles a medida** | `/muebles-a-medida` | Página + botón/CTA al configurador (`/configurador/`). |
| **Tienda / Insumos y accesorios** | `/shop` | Catálogo eCommerce con categorías y productos. |
| **Organización y cajas** | `/shop/category/organizacion-y-cajas-<id>` | Categoría de productos (cajas/cestos plegables). |
| **Tableros y cantos** | `/shop/category/tableros-y-cantos-<id>` | Categoría de insumos de madera. |
| **Herrajes y mecanismos** | `/shop/category/herrajes-y-mecanismos-<id>` | Categoría de herrajes y mecanismos. |
| **Accesorios de organización** | `/shop/category/accesorios-de-organizacion-<id>` | Categoría de accesorios de organización. |
| **Proyectos / Guías** | `/guias` | Página de guías y artículos de organización y bricolaje (sin `website_blog`; opcional migrar a blog). |
| **Contacto** | `/contacto` | Formulario de contacto/cotización + datos de fábrica (redirige a `/contacto-gracias`). |
| **Legales** | `/privacidad`, `/terminos`, `/envios-devoluciones`, `/garantia` | Páginas legales enlazadas desde el pie de página. |

Menú principal sugerido: **Inicio · Fábrica · Muebles a medida · Tienda · Guías · Contacto** y botón destacado **Configurar mi mueble**.

## 2. Página de inicio

### 2.1 Hero

- **Eyebrow:** Diseño y fabricación propia
- **Título:** Muebles a medida y todo para organizar tu espacio
- **Texto:** Diseñamos y fabricamos muebles a medida en nuestra fábrica y te acercamos tableros, herrajes, cantos y soluciones de organización para tu casa, oficina o proyecto. Configura tu mueble en 3D y compra los insumos en un mismo lugar.
- **Botones:** `Configurar mueble a medida` → `/configurador/` · `Comprar insumos y accesorios` → `/shop`
- **Banner/imagen:** render del configurador (armario bajo escalera) + composición de cajas organizadoras plegables y tableros.

### 2.2 Beneficios (4 tarjetas)

| Icono | Título | Texto breve |
| --- | --- | --- |
| Regla/diseño | **Fabricación a medida** | Muebles hechos en nuestra fábrica con las medidas, materiales y acabados que elijas. |
| Precio | **Precio transparente** | Configura y ve el precio orientativo; la cotización final se calcula con el catálogo y los impuestos de Odoo. |
| Caja | **Insumos y accesorios** | Tableros, cantos, herrajes, cajas y cestos plegables para completar tu mueble o tu proyecto. |
| Entrega | **Del taller a tu puerta** | Producción propia y entrega coordinada con seguimiento de tu pedido. |

### 2.3 Secciones

1. **Configura tu mueble en 3D:** texto corto + CTA `/configurador/`; menciones a arquetipos disponibles (armario bajo escalera, banco/mueble bajo y nuevos arquetipos que la fábrica publique).
2. **Categorías destacadas de la tienda:** 4 tarjetas: **Cajas y cestos plegables**, **Organización y almacenaje**, **Tableros y cantos**, **Herrajes y tornillería**; botón `Ver categoría`.
3. **Productos destacados:** carrusel/grid de eCommerce con 4–8 productos (cajas plegables, cesto, organizador de cajón, kit de herrajes).
4. **Así fabricamos tu mueble:** 4 pasos resumidos (diseño/parametrización → corte y canteado → armado y acabados → entrega) + enlace a **Fábrica**.
5. **Hecho en casa, pensado para durar:** materiales certificados, herrajes de calidad, garantía y atención cercana.
6. **Banner CTA doble:** `¿Necesitas un mueble especial? Configúralo ahora` / `¿Buscas repuestos o accesorios? Visita la tienda`.
7. **Footer:** contacto, dirección/showroom, horarios, redes, política de envíos/devoluciones, garantía, términos y privacidad.

## 3. Página “Fábrica de muebles”

- **Hero:** *Nuestra fábrica: tecnología, oficio y materiales para muebles que duran.*
- **Historia:** somos una fábrica local dedicada al diseño y fabricación de muebles a medida y a la venta de insumos para carpintería y organización del hogar.
- **Proceso de fabricación (4 pasos):**
  1. **Diseño y parametrización:** definimos medidas, materiales, herrajes y distribución con el configurador y nuestro equipo.
  2. **Corte y mecanizado:** optimización de tableros, corte preciso, canteado y perforado con control de calidad.
  3. **Armado y acabados:** ensamblaje, instalación de herrajes y revisión de acabados y funcionamiento.
  4. **Entrega y montaje:** embalaje protegido, entrega coordinada y guía de montaje/instalación.
- **Materiales:** tableros de melamina, MDF lacado, contrachapado y madera maciza; cantos PVC/ABS; herrajes y correderas de calidad; proveedores responsables y trazabilidad por lote.
- **Calidad y garantía:** control de calidad en cada etapa, garantía por escrito en muebles y herrajes, repuestos disponibles.
- **Sostenibilidad:** optimización del corte para reducir desperdicio, aprovechamiento de retazos y gestión responsable de residuos.
- **CTA:** `Configura tu mueble` / `Compra insumos`.

## 4. Página “Muebles a medida”

- **Hero:** *Tu mueble, tus medidas, tu estilo.*
- **Cómo funciona:** 1) Elige el arquetipo; 2) Ajusta medidas, maletero, repisas y cajones; 3) Selecciona tableros, herrajes y acabados; 4) Revisa el precio orientativo en 3D y añade al carrito.
- **Tipos disponibles (semilla):** Armario bajo escalera, Banco/mueble bajo y nuevos arquetipos que la fábrica publique.
- **Aviso:** el precio mostrado es orientativo sin impuestos; el pedido y la cotización final se confirman con el catálogo de Odoo.
- **CTA principal:** `Configurar mi mueble` → `/configurador/`.
- **Preguntas frecuentes (FAQ):** ¿Cómo tomo las medidas? ¿Qué materiales puedo elegir? ¿Cuánto tarda la fabricación? ¿Hacen envíos/instalación? ¿Puedo pedir repuestos?

## 5. Tienda de insumos y accesorios (eCommerce)

### 5.1 Categorías

| Categoría | Ejemplos de productos | Texto introductorio |
| --- | --- | --- |
| **Organización y cajas** | Cajas plegables 30×30, cajas con tapa, cestos plegables, organizadores de cajón | Ordena clósets, baños, escritorios y dormitorios con soluciones plegables y apilables. |
| **Tableros y cantos** | Tableros de melamina/MDF/contrachapado, cantos PVC/ABS | Insumos para carpintería y proyectos a medida; consulta medidas y espesores. |
| **Herrajes y mecanismos** | Bisagras, correderas, tiradores, tornillería, escuadras | Repuestos y herrajes para muebles y montajes. |
| **Accesorios de organización** | Separadores, ganchos, cajas pequeñas, organizadores modulares | Complementos para aprovechar cada espacio. |

### 5.2 Productos de ejemplo (tipo Kywi/IKEA)

#### Ejemplo 1 — Caja organizadora plegable 30×30 cm gris x1

- **SKU:** `ORG-CAJA-PLEG-30-GRIS`
- **Precio ejemplo:** USD 6,90 (impuestos según Odoo)
- **Nombre comercial:** Caja organizadora plegable 30×30 cm gris x1
- **Descripción corta:** Caja plegable y apilable para organizar ropa, juguetes, ropa de cama, productos de baño o accesorios. Se pliega cuando no se usa.
- **Descripción larga:** Diseño práctico de 30×30 cm con estructura reforzada, asas laterales para transportar y acabado en tela gris. Ideal para estanterías, clósets, cuartos de bebé o escritorios. Incluye 1 unidad.
- **Ficha técnica:** dimensiones 30×30×30 cm aprox.; material: poliéster/polipropileno rígido con refuerzo; color gris; plegable; apilable; asas laterales; incluye 1 caja; limpieza con paño húmedo; carga recomendada hasta 5 kg.
- **Beneficios (bullets):** se pliega y guarda sin ocupar espacio; mantiene la forma; fácil de limpiar; combina con otras medidas de la línea.
- **SEO:** `title`: Caja Organizadora Plegable 30×30 cm Gris x1 | Organización | [Marca] · `description`: Organiza y ahorra espacio con la caja plegable 30×30 cm gris con asas y refuerzo. Compra en línea en nuestra tienda de insumos y accesorios.

#### Ejemplo 2 — Caja organizadora plegable 30×20 cm beige x1

- **SKU:** `ORG-CAJA-PLEG-30-20-BEIGE`
- **Precio ejemplo:** USD 5,50
- **Descripción corta:** Tamaño ideal para estanterías estrechas, medicamentos, accesorios de baño o cables.
- **Ficha:** 30×20×20 cm aprox.; color beige; plegable; asas; incluye 1.

#### Ejemplo 3 — Caja plegable con tapa 40×30×25 cm gris

- **SKU:** `ORG-CAJA-PLEG-TAPA-40`
- **Precio ejemplo:** USD 9,90
- **Descripción corta:** Caja con tapa para guardar ropa, juguetes o documentos, protegiendo del polvo.
- **Ficha:** 40×30×25 cm; tapa con cierre; plegable; apilable; material textil reforzado; color gris; incluye 1.

#### Ejemplo 4 — Cesto organizador plegable tejido 40×30×25 cm

- **SKU:** `ORG-CESTO-PLEG-40`
- **Precio ejemplo:** USD 8,50
- **Descripción corta:** Cesto de tejido neutro con asas, plegable y ligero para ropa, toallas o juguetes.
- **Ficha:** 40×30×25 cm; tejido tipo lino sintético; plegable; asas; lavable a mano; incluye 1.

#### Ejemplo 5 — Set 3 cajas plegables 30×30 cm (gris + beige + blanco)

- **SKU:** `ORG-SET-3-CAJAS-30`
- **Precio ejemplo:** USD 17,90
- **Descripción corta:** Pack de 3 cajas plegables de 30×30 cm en tonos neutros para organizar toda la estantería.
- **Ficha:** 3 unidades; 30×30×30 cm; colores gris/beige/blanco; plegables; apilables.

#### Ejemplo 6 — Organizador de cajón modular 5 compartimentos

- **SKU:** `ORG-CAJON-MOD-5`
- **Precio ejemplo:** USD 4,20
- **Descripción corta:** Divide cajones de cocina, baño o escritorio para tener cada accesorio a la vista.
- **Ficha:** 5 compartimentos; plástico rígido; 32×24×5 cm aprox.; apilable.

#### Ejemplo 7 — Corredera telescópica 45 cm para cajón (par)

- **SKU:** `HER-CORR-TEL-45`
- **Precio ejemplo:** USD 12,80
- **Descripción corta:** Corredera metálica de extracción total con cierre suave, para cajones de muebles y proyectos de carpintería.
- **Ficha:** 45 cm; acero; carga hasta 35 kg por par; extracción total; cierre suave; incluye par y tornillos; color metálico.

#### Ejemplo 8 — Tablero de melamina 18 mm (precio por m² o tablero según Odoo)

- **SKU:** `INS-TAB-MEL-18`
- **Precio ejemplo:** USD 28,00/m² (referencia; ajustar a presentación por tablero 2400×3050 mm en Odoo)
- **Descripción corta:** Tablero de melamina decorativa de 18 mm para muebles, estanterías y proyectos a medida.
- **Ficha:** espesor 18 mm; formato estándar 2400×3050 mm (u otras variantes/lotes disponibles); densidad 680 kg/m³; color según acabado; consultar disponibilidad y corte a medida.
- **Variantes:** blanco, roble, grafito, gris perla, antracita, abedul.

### 5.3 Ficha de producto (estructura recomendada en Odoo)

1. Galería de imágenes (producto en uso + detalle de medidas).
2. Título, SKU, precio sin impuestos y botón **Añadir al carrito** (eCommerce Odoo).
3. Bullets de beneficios (3–5).
4. Descripción corta y descripción larga.
5. Tabla de especificaciones (medidas, material, color, capacidad, incluye, cuidado).
6. Envío/devolución y garantía.
7. Productos relacionados (misma categoría / complementarios).
8. CTA cruzado: `¿Necesitas un mueble a medida? Configúralo aquí` → `/configurador/`.

## 6. Página “Contacto / Proyecto”

- Formulario: nombre, email, teléfono, tipo de consulta (mueble a medida / insumos y accesorios / repuestos / proyecto), medidas o SKU, mensaje, aceptación de privacidad.
- Datos de contacto: dirección de fábrica/showroom, teléfono/WhatsApp, horario de atención, correo; mapa opcional.
- CTA: `Configurar mueble` / `Comprar insumos`.

## 7. Guías / Blog (opcional)

Títulos sugeridos:
1. *Cómo medir tu armario bajo escalera antes de configurarlo.*
2. *Melamina, MDF o contrachapado: cómo elegir el tablero adecuado.*
3. *5 ideas para organizar un clóset pequeño con cajas plegables.*
4. *Cómo cuidar y limpiar tus muebles de melamina.*
5. *Guía de herrajes: bisagras, correderas y tiradores.*
6. *Del configurador a tu casa: así fabricamos tu mueble a medida.*

Cada guía: introducción, pasos numerados, imágenes, enlaces internos a `/configurador/` y `/shop` y CTA final.

## 8. Implementación en Odoo (FIX-021)

- **Páginas:** crear `website.page` o editar las existentes usando bloques estándar de Website (banner, text image, cards, product carousel, CTA, contact form); usar el tema del Website activo (colores/fuentes que ya consume el configurador).
- **Tienda:** crear categorías `product.public.category` y productos en `product.template` con `is_published=True`, `sale_ok=True`, `website_id`, tipo almacenable o servicio según corresponda, precio, impuesto, `website_sequence`, imágenes y descripciones (cortas/largas) de este documento; activar filtros por atributos (color, medida, material) y productos destacados.
- **Configurador en menú:** enlace directo a `/configurador/` (SPA en el mismo origen) desde el menú y CTAs.
- **Precios/moneda/impuestos:** usar la moneda e impuestos de la empresa Odoo (los valores de ejemplo son USD y deben ajustarse al negocio); no duplicar precios de muebles a medida (se calculan en el BFF).
- **SEO:** meta títulos/descripciones por página/categoría/producto; URLs amigables; imágenes con `alt`; texto alternativo en español; `sitemap.xml` de Odoo.
- **Legal:** páginas de política de privacidad, términos, envíos/devoluciones y garantía.
- **Multidioma/SEO local:** español por defecto; opcional inglés si el negocio lo requiere.

## 9. Criterios de aceptación (FIX-021)

- [x] Páginas **Inicio**, **Fábrica**, **Muebles a medida** y **Contacto** publicadas en Odoo Website con los textos de este documento.
- [x] Tienda con categorías y al menos 8 productos de ejemplo (cajas/cestos plegables + insumos) publicados con ficha completa, imágenes, precio y stock inicial de ejemplo.
- [x] Menú principal y CTAs al configurador (`/configurador/`) y a los configuradores por arquetipo (`/configurador/?arquetipo=<code>`) y enlaces internos revisados sin errores (0 fallos), incluidos los productos de arquetipo y su CTA al configurador.
- [x] SEO básico (títulos, descripciones, URLs) y páginas legales enlazadas desde el footer.
- [x] Enlaces cruzados entre productos publicados, páginas de configurador y arquetipos hacia el definidor visual; botón de arquetipos en Odoo y deep link del configurador verificados.

> **A tener en cuenta:** textos de ejemplo revisados por el negocio, sin copiar contenido literal de terceros; precios, stock, envíos y condiciones definitivos configurados en Odoo.

## 10. Verificación real (FIX-021, 2026-12-24)

- `-u infiniti_configurator` aplicó las migraciones `19.0.1.7.0`, `19.0.1.8.0`, `19.0.1.9.0` y `19.0.1.10.0` (addon v1.12.0) y publicó/regeneró páginas, menú, 5 categorías, 8 productos de ejemplo y los productos de los arquetipos activos (2 semilla + `org_001` en la base local); las páginas usan los componentes/snippets del theme Odoo Website (sin colores hexadecimales ni estilos inline fijos) y las páginas de muebles a medida y portada mencionan las divisiones verticales por división horizontal. Todas las páginas y fichas responden `200` con 0 errores de consola.
- **Enlaces:** comprobación HTTP de páginas, categorías, productos, configurador y `?arquetipo=` con **0 fallos**; portada, fábrica, muebles a medida, guías, contacto, legales, tienda y fichas de producto responden `200`. Los productos de ejemplo incluyen el bloque **¿Necesitas un mueble a medida?** con enlaces a `/configurador/`, `/muebles-a-medida`, `/shop` y ambos arquetipos; los productos de arquetipo muestran **Configurar este arquetipo**, enlazan a `/configurador/?arquetipo=<code>` y tienen el carrito directo oculto (`#add_to_cart_wrap` con `display:none`).
- **Deep link del configurador:** `GET /configurador/?arquetipo=custom_bench` carga **Banco / mueble bajo** con el arquetipo preseleccionado, limpia el parámetro de la URL, muestra **264,88 USD** (ejemplo C con división vertical) y 0 errores de consola; los enlaces `Inicio · Muebles a medida · Tienda` de la barra superior están presentes.
- **Capturas:** `npm run docs:screenshots:web` genera las 7 capturas reales en `docs/guias/img/web/` (incluida `07-producto-arquetipo.png`) sin errores de consola y sin modificar Odoo.
