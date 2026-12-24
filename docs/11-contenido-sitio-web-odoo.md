# 11 — Contenido del sitio web Odoo: fábrica de muebles, insumos y accesorios

- **Estado:** propuesta de contenido para **FIX-021 (Propuesto)** — listo para cargar en Odoo Website/eCommerce; pendiente de publicación en Odoo.
- **Fecha:** 2026-12-24.
- **Objetivo:** definir el contenido del sitio web de la fábrica de muebles en Odoo, incluyendo la presentación de la fábrica, el configurador de muebles a medida y una tienda de **insumos y accesorios** organizada al estilo de referencias como Kywi/IKEA (cajas/cestos plegables, organización y ferretería), sin copiar textos de terceros.
- **Referencias de inspiración (solo estructura/comercial):**
  - Kywi — caja organizadora plegable 30×30 cm gris x1: <https://www.kywi.com.ec/caja-organizar-plegable-30x30cm-gris-x1/p>
  - IKEA — catálogo de cajas y cestos plegables: <https://www.ikea.com/es/es/cat/cajas-cestos-10550/f/cajas-cestos-plegable-f-feature--47467/>
- **Relacionados:** [`docs/08-next-steps.md`](./08-next-steps.md) (FIX-021), [`docs/manual-tecnico.md`](./manual-tecnico.md), [`docs/guia-fabricacion-odoo.md`](./guias/guia-fabricacion-odoo.md).

## 1. Arquitectura del sitio (Odoo Website + eCommerce)

| Menú | Ruta propuesta | Tipo de página |
| --- | --- | --- |
| **Inicio** | `/` | Página Website con bloques (hero, beneficios, categorías, CTA configurador). |
| **Fábrica** | `/fabrica` | Página informativa: historia, proceso, materiales, calidad, sostenibilidad. |
| **Muebles a medida** | `/muebles-a-medida` | Página + botón/CTA al configurador (`/configurador/`). |
| **Tienda / Insumos y accesorios** | `/shop` | Catálogo eCommerce con categorías y productos. |
| **Organización y cajas** | `/shop/categoria/organizacion-cajas` | Categoría de productos (cajas/cestos plegables). |
| **Tableros y cantos** | `/shop/categoria/tableros-cantos` | Categoría de insumos de madera. |
| **Herrajes** | `/shop/categoria/herrajes` | Categoría de herrajes y mecanismos. |
| **Proyectos / Guías** | `/guias` | Listado tipo blog/artículos de organización y bricolaje (opcional `website_blog`). |
| **Contacto** | `/contacto` | Formulario de contacto/cotización + datos de fábrica. |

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

## 8. Implementación en Odoo (notas para FIX-021)

- **Páginas:** crear `website.page` o editar las existentes usando bloques estándar de Website (banner, text image, cards, product carousel, CTA, contact form); usar el tema del Website activo (colores/fuentes que ya consume el configurador).
- **Tienda:** crear categorías `product.public.category` y productos en `product.template` con `is_published=True`, `sale_ok=True`, `website_id`, tipo almacenable o servicio según corresponda, precio, impuesto, `website_sequence`, imágenes y descripciones (cortas/largas) de este documento; activar filtros por atributos (color, medida, material) y productos destacados.
- **Configurador en menú:** enlace directo a `/configurador/` (SPA en el mismo origen) desde el menú y CTAs.
- **Precios/moneda/impuestos:** usar la moneda e impuestos de la empresa Odoo (los valores de ejemplo son USD y deben ajustarse al negocio); no duplicar precios de muebles a medida (se calculan en el BFF).
- **SEO:** meta títulos/descripciones por página/categoría/producto; URLs amigables; imágenes con `alt`; texto alternativo en español; `sitemap.xml` de Odoo.
- **Legal:** páginas de política de privacidad, términos, envíos/devoluciones y garantía.
- **Multidioma/SEO local:** español por defecto; opcional inglés si el negocio lo requiere.

## 9. Criterios de aceptación propuestos (FIX-021)

- [ ] Páginas **Inicio**, **Fábrica**, **Muebles a medida** y **Contacto** publicadas en Odoo Website con los textos de este documento.
- [ ] Tienda con categorías y al menos 8 productos de ejemplo (cajas/cestos plegables + insumos) publicados con ficha completa, imágenes, precio y stock según negocio.
- [ ] Menú principal y CTAs al configurador (`/configurador/`) operativos; enlaces internos sin errores.
- [ ] SEO básico (títulos, descripciones, URLs) y páginas legales enlazadas desde el footer.
- [ ] A tener en cuenta: textos de ejemplo revisados por el negocio, sin copiar contenido literal de terceros; precios, stock, envíos y condiciones definitivos configurados en Odoo.
