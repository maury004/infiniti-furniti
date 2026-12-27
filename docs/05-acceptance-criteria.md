# 05 — Criterios de aceptación


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

- [ ] Cambiar `heightLeft` / `heightRight` actualiza en `< 16 ms` la malla, cotas y advertencias.
- [ ] Cambiar material actualiza color PBR, etiqueta (`RAL` / madera), precio y peso total.
- [ ] El despiece respeta `2400 × 3050 mm` por defecto, acepta tableros personalizados y reutiliza retazos previos.
- [ ] Ninguna pieza con veta bloqueada rota `90°` sin `allowGrainRotation: true`.
- [ ] Exportar/importar JSON restaura el mueble exacto sin pérdida.
- [ ] Sin fugas de memoria al alternar arquetipos y desmontar el visor.

## FIX-005 — Varios tamaños de tablero por material

- [x] Cada material puede tener varias variantes/lotes de tablero en Odoo (`infiniti.board.size`) y `/api/v1/catalog` las expone en `boardSizes[]`, manteniendo `boardWidthMm`/`boardHeightMm` como respaldo.
- [x] Las variantes inválidas (ancho/alto `1–99` o no enteros, coste negativo, código duplicado, campos vacíos) se rechazan en Odoo y en Zod antes de renderizar.
- [x] El optimizador elige el tamaño o combinación de variantes de menor coste y desperdicio, respetando `kerfMm`, veta bloqueada, retazos y determinismo independiente del orden de entrada.
- [x] El configurador muestra los tamaños disponibles por material y, en el despiece, la variante/lote elegido en cada tablero nuevo.
- [x] Tests core/BFF (63 en total), migración `19.0.1.4.0`, verificación RPC/API contra Odoo 19 real y capturas regeneradas.

## FIX-006 — Módulo interno de Odoo para parametrizar arquetipos, tipos de material y colores

- [x] El módulo **Configurador** de Odoo (menús, vistas y accesos de modelo) es exclusivo de administradores (`base.group_system`); un usuario interno no administrador no ve el menú ni puede leer los modelos del catálogo, y no quedan accesos `*_sales`.
- [x] Se pueden crear y editar tipos de material, colores y arquetipos desde Odoo; se rechazan códigos duplicados/inválidos, hexadecimales inválidos, límites incoherentes, recomendados fuera de rango, arquetipos rectos con alturas recomendadas distintas y materiales recomendados no permitidos.
- [x] `infiniti.material` queda enlazado a tipo y color normalizados; renombrar el código de un tipo actualiza sus materiales y cambiar el hexadecimal de un color propaga el color PBR a sus materiales.
- [x] `/api/v1/catalog` expone `materialTypes[]`, `colors[]`, `archetypes[]` y `colorId`/`colorLabel`; un arquetipo nuevo aparece en el configurador al expirar la caché del BFF sin recompilar la SPA y deja de aparecer al borrarlo.
- [x] El core valida con los límites y restricciones del arquetipo (tipo/color permitidos) y mantiene compatibilidad con catálogos antiguos mediante fallbacks integrados; el BFF usa la etiqueta del arquetipo del catálogo en el pedido.
- [x] Tests core/BFF (90 en total), migración `19.0.1.5.0`, verificación real RPC/API/permisos contra Odoo 19 y documentación actualizada.

## FIX-007 — Mejorar el asistente de parametrización de 6 pasos

- [x] El asistente mantiene los 6 pasos (Arquetipo, Dimensiones, Maletero, Interior, Materiales, Resumen), muestra el estado de cada paso (`ok`/`warning`/`error`) y lista inline las incidencias del paso actual (también en modo Experto).
- [x] **Siguiente** se deshabilita solo cuando el paso actual tiene errores bloqueantes; los avisos no bloquean el avance.
- [x] Cambiar de arquetipo conserva medidas e interior actuales ajustados a los nuevos límites y no resetea repisas/cajones; **Cargar valores recomendados** aplica los defaults del arquetipo conservando unidades y vista.
- [x] Los mínimos, máximos y pasos de los controles salen de `archetype.limits`; los materiales se filtran por tipo/color permitidos y usan etiquetas dinámicas de Odoo.
- [x] El paso Resumen muestra arquetipo, medidas, interior, maletero, materiales y estado por paso con accesos **Ir al paso**; un estado persistido/importado obsoleto se normaliza y valida antes de aplicarse.
- [x] Tests core/BFF (90 en total), build, capturas regeneradas sin errores de consola y verificación real en navegador contra Odoo 19 (pedido `S00007`).

## FIX-008 a FIX-016 - Fabricación bajo demanda en Odoo 19 Community

- [x] **FIX-008 — Inventario:** materiales, cantos y herrajes tienen producto almacenable `INF-MAT-*`/`INF-EDGE-*`/`INF-HW-*` con UoM `m²`/`m`/`ud`, coste sincronizado y sin duplicados.
- [x] **FIX-009 — Snapshot, variante y BOM:** `buildManufacturingSnapshot` + `canonicalJson` + SHA-256 son deterministas; el mismo estado/catálogo reutiliza variante `INF-CFG-*` y BOM `BOM-*`; el snapshot viaja en `POST /api/v1/cart` y se valida por hash en Odoo.
- [x] **FIX-010 — Despiece histórico:** cada configuración tiene documento inmutable con snapshot JSON, versión, hash y PDF QWeb; el adjunto de la MO es inmutable y se consulta/descarga con el botón **Despiece**.
- [x] **FIX-011 — Venta → MO:** confirmar el pedido crea exactamente una MO confirmada por la ruta MTO + Fabricar, con BOM, configuración y despiece adjunto; la disponibilidad de componentes se muestra con los indicadores estándar.
- [x] **FIX-012 — Centros y operaciones:** 6 centros semilla, mapeo configurable en `infiniti.material.type`, operaciones por tipo de material presente + Ensamblaje + Acabados si hay canto; una MO puede tener workorders en varios centros y se consultan por centro.
- [x] **FIX-013 — Empleados, estados y avance:** empleado responsable persistente por workorder, varias workorders por empleado, filtros por empleado/centro/estado, menús **Mis órdenes de trabajo** y **Trabajos por centro**, estados de negocio y avance calculados, inicio/fin con registro de tiempos.
- [x] **FIX-014 — Consumos y cierre:** no se puede cerrar con operaciones pendientes; el cierre consume el BOM, ingresa el terminado en stock, crea retazos enlazados a la MO y deja el picking de entrega listo.
- [x] **FIX-015 - Seguridad y calidad:** catálogo/configuración siguen solo `base.group_system`; grupos de producción con ACL de lectura; `npm run typecheck`, `npm test` (117/117), `npm run build`, `npm run server:build`, instalación/upgrade Odoo y E2E real en Docker en verde.
- [x] **FIX-016 - Guía y capturas:** `docs/guias/guia-fabricacion-odoo.md` con 9 capturas reales en `docs/guias/img/fabricacion/` y regeneración con `npm run docs:screenshots:fabricacion` (crea datos de prueba desde la UI y verifica el flujo completo; última ejecución: `S00017`, `WH/MO/00008` finalizada, 5 retazos e imagen de referencia).

## FIX-017 - Imagen de referencia del mueble a fabricar (Hecho)

- [x] El expediente de fabricación incluye una imagen de referencia del mueble configurado (render 3D/2D) adjunta a la configuración, al PDF histórico y a la orden de fabricación.
- [x] La imagen es inmutable en documentos/MOs existentes, no incluye precios/datos personales y tiene fallback documentado si WebGL no está disponible (referencia 2D en cliente y respaldo PNG en Odoo).
- [x] Pruebas core/BFF/Odoo (117/117), PDF con imagen embebida, adjunto bloqueado en MO y capturas/documentación actualizados (`S00017` / `WH/MO/00008`).

## FIX-018 - Imagen de referencia en el alta visual de arquetipos (Hecho)

- [x] El formulario visual de arquetipos en Odoo incluye `reference_image` (imagen de referencia) y la lista/vista de administración puede mostrar la miniatura.
- [x] Al guardar un arquetipo nuevo con imagen, `/api/v1/catalog` propaga `referenceImageDataUrl` y el cliente muestra la imagen en la tarjeta del arquetipo (icono como fallback si no hay imagen).
- [x] Verificación real: creación por formulario visual del arquetipo temporal `demo_imagen` con imagen, catálogo con `referenceImageDataUrl`, tarjeta renderizada con imagen cargada y eliminación posterior del temporal; sin errores de consola.
- [x] Guía de administración del catálogo actualizada con campo, procedimiento y verificación.

## FIX-019 - Despiece exclusivo del fabricante (Hecho)

- [x] El configurador del cliente no muestra piezas, planos de corte ni tabla de componentes/cantos; el inspector solo muestra precio, peso, cajones y desglose de costes.
- [x] El despiece sigue calculándose en core/BFF para costos, snapshot y fabricación; el fabricante lo consulta en Odoo (`infiniti.despiece.document`, PDF histórico, botón **Despiece** y componentes de la MO).
- [x] El script de capturas del instructivo verifica que el despiece no aparece en el cliente; guía del usuario actualizada (16 capturas, sin capturas de despiece al cliente).
- [x] Pruebas y flujo de carrito/fabricación verificados tras ocultar el despiece.

## FIX-020 - Flujo de estimación de costos con fee de fabricación y ejemplos (Hecho)

- [x] Flujo implementado en [`docs/10-estimacion-costos-fabricacion.md`](./10-estimacion-costos-fabricacion.md): arquetipo base → ingeniería/despiece → materiales/canto/herrajes → fee de fabricación (centros/operaciones + fee fijo) → margen → precio sin impuestos.
- [x] Fee y desglose deterministas en `src/core` (`bom.ts`, `manufacturing.ts`), catálogo/BFF y Odoo (`infiniti.archetype.fabrication_fee_fixed`, tarifas/hora de centros, snapshot y PDF interno de costos); tests core/BFF (117/117) y verificación real (`S00032`/`WH/MO/00013`, UI **464,49 / 667,13 / 264,88 USD**).
- [x] Cliente con desglose comercial agregado sin operaciones/despiece; fabricante con operaciones, fee, margen y PDF de costos.

## FIX-021 - Contenido del sitio web Odoo (Hecho)

- [x] Páginas publicadas en [`docs/11-contenido-sitio-web-odoo.md`](./11-contenido-sitio-web-odoo.md): Inicio, Fábrica, Muebles a medida, Guías, Contacto, gracias y legales, con menú, SEO y pie de página propio.
- [x] Tienda con 5 categorías y 8 productos de ejemplo + un producto configurable publicado por cada arquetipo activo (con imagen, ficha, SEO, precio de referencia y CTA al configurador); capturas reales en `docs/guias/img/web/` (7 PNG).
- [x] Enlaces cruzados verificados (0 fallos): productos → configuradores/arquetipos, páginas → configurador, arquetipos → `/configurador/?arquetipo=<code>` y a su producto de tienda, botón en Odoo y barra superior del configurador; producto de arquetipo con CTA **Configurar este arquetipo** y carrito directo oculto.
- [x] **Componentes del theme Odoo:** páginas, ficha de producto y pie (`views/website_templates.xml`) usan snippets y clases del theme de Odoo Website (`s_title`, `s_text_block`, `s_features`, `s_call_to_action`, `s_card`, `o_cc o_cc1..5`, `bg-o-color-*`/`text-o-color-*`, `btn-primary`, formularios `s_website_form`) sin colores hexadecimales ni gradientes fijos en el HTML; al cambiar la paleta/tema del Website se adaptan automáticamente.

## FIX-022 - Guardar arquetipo desde la configuración visual (Hecho)

- [x] El formulario visual de **Configurador → Arquetipos** incluye el botón **Guardar arquetipo** (`special="save"`) y **Guardar y abrir configurador visual** (abre `/configurador/?arquetipo=<code>&modo=arquetipo`).
- [x] En **modo arquetipo** la SPA muestra **Modo arquetipo**, oculta **Añadir al carrito** y muestra **Guardar arquetipo**; el guardado persiste los valores recomendados (dimensiones, maletero, repisas, divisiones verticales, cajones, holgura y materiales/herraje) y la **referencia visual** capturada (3D/fallback) en `infiniti.archetype.reference_image`.
- [x] Backend: `POST /api/v1/archetype` valida con Zod/core y reenvía cookie/host/proto a `POST /infiniti/api/v1/archetype`; Odoo exige `base.group_system` (403 para no administradores) y devuelve 400 ante configuración inválida/código incoherente.
- [x] Verificación real Playwright/Odoo: alta de arquetipo temporal, edición de repisas/divisiones, guardado desde la SPA con referencia visual guardada (JPEG) y persistencia de defaults; sin errores de consola; registros temporales eliminados.

## FIX-023 - Divisiones verticales por división horizontal en despiece y componentes (Hecho)

- [x] `interior.verticalDivisionsPerShelf` (default 1, límites 0–6 del arquetipo) con control en el paso 4 (**Divisiones verticales por división horizontal**) y límites en el arquetipo.
- [x] La geometría genera paneles `vertical_divider` en **cada división horizontal**: nivel inferior (también con cajones; si no hay repisas/cajones ese espacio se considera el nivel 1), vanos entre repisas, último vano y **maletero superior** cuando está activo.
- [x] Se incluyen en BOM, plan de corte, despiece, componentes, peso y costos; validación `VERTICAL_DIVISIONS_TOO_TIGHT` (<80 mm); pruebas 117/117.
- [x] Verificación real: pedido `S00032`/configuración `33`/`WH/MO/00013` con 14 piezas (4 frentes de cajón en 2 columnas, 3 divisiones verticales + respaldo) y PDF con piezas/componentes; `06-resumen.png` muestra **667,13 USD** (ejemplo B con 5 divisiones: 4 niveles + maletero).

## FIX-025 - Cajones divididos, puertas, precio de referencia y listado total de piezas (Hecho)

- [x] Con divisiones verticales, cada fila de cajones se divide en columnas (`Frente cajón i - j`), cada celda consume un kit y entra en BOM/peso/costos/PDF.
- [x] Puertas configurables (`doors.mode`: sin puertas, por división horizontal o vertical): usan el tablero secundario, nunca se superponen a un cajón y se dibujan en 3D e incluyen en BOM/despiece/PDF.
- [x] Precio de referencia definido por el uso de cada tablero (BOM de la configuración recomendada): el BFF lo recalcula al guardar el arquetipo y Odoo actualiza `website_price` y el producto de tienda.
- [x] Fabricación: asistente **Listado total de piezas** (menú y acción sobre órdenes de fabricación seleccionadas) que consolida piezas, cantidades totales y órdenes de origen.
- [x] Verificación: `npm test` **117/117**, E2E `S00032`/configuración `33`/`WH/MO/00013` con 14 piezas (4 frentes de cajón, 3 divisiones, respaldo), 4 kits, PDF 73,2 KB; puertas horizontales/verticales verificadas en UI; listado total consolidado con 2 órdenes (23 piezas, 15 líneas); capturas regeneradas (16 instructivo incluida `04b-puertas.png`, 8 Odoo, 9 fabricación, 7 web).

## FIX-026 - Apertura de puertas y animación en el visor (Hecho)

- [x] Nuevo sentido de apertura de puertas: izquierda, derecha, arriba y abajo, configurable en el paso 4 y como valor recomendado del arquetipo (`default_door_opening`).
- [x] Control **Abrir puertas (vista)** (0–100 %, análogo a **Abrir cajones (vista)**) que anima las puertas en 3D girando sobre la bisagra izquierda/derecha o arriba/abajo; solo visual, no altera medidas, despiece ni precio.
- [x] Verificación visual de los cuatro sentidos con puertas abiertas al 100 %, sin errores de consola; captura `04b-puertas.png` regenerada.

## FIX-027 - Silueta humana realista apoyada en el piso (Hecho)

- [x] La silueta humana de referencia usa una textura anatómica de persona adulta de pie (cabeza, cuello, torso, brazos, manos, piernas y pies), en lugar de cilindros y cápsulas.
- [x] Los pies quedan apoyados en el plano del suelo (`FLOOR_Y`) y se añade una sombra de contacto sutil; la altura total coincide exactamente con la estatura configurada (100–230 cm).
- [x] Verificación visual con 175 cm y 230 cm en el visor 3D, sin errores de consola; `npm test` 117/117 y builds en verde.

## FIX-024 - Respaldo trasero configurable y arquetipos como productos en Odoo (Hecho)

- [x] Campos de arquetipo: `back_panel_required`, `default_back_panel_material_id`, `default_back_panel_thickness_mode` (`same`/`custom`) y `default_back_panel_thickness_mm` (3 mm por defecto), editables en **Configurador → Arquetipos** junto a `website_price` y `website_product_id`; migración `19.0.1.10.0`.
- [x] El configurador muestra en el paso 5 la sección **Respaldo trasero** con toggle (bloqueado si el arquetipo lo requiere), selector de color/tipo de material y espesor igual al mueble o personalizado (0,5–50 mm, habitual 3 mm); el paso 6 resume el respaldo.
- [x] El panel `back_panel` se dibuja en el visor 3D y se incluye en BOM, plan de corte, snapshot, PDF, componentes, peso y costos; validación `BACK_PANEL_REQUIRED` y material/espesor.
- [x] Cada arquetipo se sincroniza como producto de Odoo (`INF-ARCH-<CODE>`) en la categoría **Muebles a medida**, visible en `/shop` con precio de referencia; su ficha muestra **Configurar este arquetipo** (`/configurador/?arquetipo=<code>`) y oculta el carrito directo.
- [x] Verificación real: `npm run typecheck`, `npm test` (**117/117**), builds; E2E `S00032`/configuración `33`/`WH/MO/00013` con pieza `Respaldo` (3 mm, `mel-white-18`) y PDF de 73,2 KB; producto de arquetipo visible en `/shop` y ficha con CTA; guardado visual de respaldo desde la SPA (material `mel-oak-18`, 5 mm) persistido en Odoo; capturas regeneradas (16 instructivo incluida `04b-puertas.png` y `05c-respaldo.png`, 8 Odoo, 9 fabricación, 7 web).
