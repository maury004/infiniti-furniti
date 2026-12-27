"""Contenido web sembrado de forma idempotente para Odoo Website/eCommerce (FIX-021).

Las páginas, categorías y productos de ejemplo se crean solo si faltan y se
marcan con ``data-infiniti-seed="1"`` / referencia interna para poder
actualizarlos sin pisar ajustes comerciales hechos por el negocio.
"""

import base64
import logging
from io import BytesIO

_logger = logging.getLogger(__name__)

SEED_MARKER = 'data-infiniti-seed="1"'
SEED_INTERNAL_NOTE = "[infiniti-seed] Contenido de ejemplo editable por el negocio."


def _wrap_page(key, content, *, title_attr=""):
    return """<t t-name="%s" %s>
    <t t-call="website.layout">
        <div id="wrap" %s>
%s
        </div>
    </t>
</t>""" % (
        key,
        title_attr,
        SEED_MARKER,
        content,
    )


def _home_arch():
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <div class="row align-items-center g-5">
      <div class="col-lg-7">
        <span class="badge rounded-pill bg-o-color-3 text-o-color-1 px-3 py-2 mb-3">Diseño y fabricación propia</span>
        <h1 class="display-4 fw-bold mb-3">Muebles a medida y todo para organizar tu espacio</h1>
        <p class="lead mb-4">Diseñamos y fabricamos muebles a medida en nuestra fábrica y te acercamos tableros, herrajes, cantos y soluciones de organización para tu casa, oficina o proyecto. Configura tu mueble en 3D y compra los insumos en un mismo lugar.</p>
        <div class="d-flex flex-wrap gap-3">
          <a class="btn btn-primary btn-lg" href="/configurador/">Configurar mueble a medida</a>
          <a class="btn btn-light btn-lg" href="/shop">Comprar insumos y accesorios</a>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="s_card card o_cc o_cc1 h-100 my-0">
          <div class="card-body p-4">
            <p class="text-uppercase small fw-semibold text-primary mb-2">Configurador 3D + tienda</p>
            <h3 class="h4">De la idea al taller en un mismo lugar</h3>
            <ul class="list-unstyled mb-0">
              <li class="mb-2"><i class="fa fa-check-circle text-primary me-2"/>Elige el tipo de mueble y ajusta medidas, repisas, divisiones verticales, cajones y luces LED.</li>
              <li class="mb-2"><i class="fa fa-check-circle text-primary me-2"/>Selecciona tableros, cantos y herrajes del catálogo.</li>
              <li class="mb-2"><i class="fa fa-check-circle text-primary me-2"/>Mira el precio orientativo y añade tu mueble al carrito.</li>
              <li><i class="fa fa-check-circle text-primary me-2"/>Completa tu proyecto con cajas, cestos y ferretería.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="s_features o_cc o_cc1 o_colored_level pt48 pb48" data-snippet="s_features" data-name="Ventajas">
  <div class="container">
    <div class="row g-4">
      <div class="col-md-6 col-lg-3">
        <i class="s_features_icon fa fa-ruler-combined mb-3 rounded bg-o-color-3" role="img"/>
        <h3 class="h5-fs">Fabricación a medida</h3>
        <p>Muebles hechos en nuestra fábrica con las medidas, materiales y acabados que elijas.</p>
      </div>
      <div class="col-md-6 col-lg-3">
        <i class="s_features_icon fa fa-tag mb-3 rounded bg-o-color-3" role="img"/>
        <h3 class="h5-fs">Precio transparente</h3>
        <p>Configura y ve el precio orientativo; la cotización final se calcula con el catálogo y los impuestos de Odoo.</p>
      </div>
      <div class="col-md-6 col-lg-3">
        <i class="s_features_icon fa fa-cube mb-3 rounded bg-o-color-3" role="img"/>
        <h3 class="h5-fs">Insumos y accesorios</h3>
        <p>Tableros, cantos, herrajes, cajas y cestos plegables para completar tu mueble o tu proyecto.</p>
      </div>
      <div class="col-md-6 col-lg-3">
        <i class="s_features_icon fa fa-truck mb-3 rounded bg-o-color-3" role="img"/>
        <h3 class="h5-fs">Del taller a tu puerta</h3>
        <p>Producción propia y entrega coordinada con seguimiento de tu pedido.</p>
      </div>
    </div>
  </div>
</section>

<section class="s_text_block o_cc o_cc2 o_colored_level pt48 pb48" data-snippet="s_text_block" data-name="Configurador">
  <div class="container s_allow_columns">
    <div class="row align-items-center g-5">
      <div class="col-lg-6">
        <span class="text-uppercase small fw-semibold text-primary">Configura tu mueble en 3D</span>
        <h2 class="display-6 fw-bold mt-2 mb-3">Tu mueble, tus medidas, en tiempo real</h2>
        <p class="lead">Elige un tipo de mueble, ajusta las medidas, el maletero, las repisas, las divisiones verticales por división horizontal, los cajones y las luces LED, y selecciona los tableros y herrajes. El visor 3D se actualiza al instante con el catálogo real de Odoo.</p>
        <t t-set="home_types" t-value="env['infiniti.furniture.type'].sudo().search([('active', '=', True), ('customer_visible', '=', True)], order='sequence, id')"/>
        <div class="row row-cols-2 row-cols-md-3 g-2 mb-4">
          <t t-foreach="home_types" t-as="ftype">
            <div class="col">
              <a t-if="ftype.has_visible_models" class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" t-attf-href="/configurador/?tipo=#{ftype.code}">
                <div class="card-body p-2 p-md-3 d-flex flex-column h-100">
                  <span class="fs-4 mb-1" t-out="ftype.icon or '▭'"/>
                  <strong class="small" t-out="ftype.name"/>
                  <small class="text-muted" t-out="ftype.description or ''"/>
                  <span class="small fw-semibold text-primary mt-auto pt-2">Personalizar →</span>
                </div>
              </a>
              <div t-else="" class="s_card card h-100 o_cc o_cc1 my-0">
                <div class="card-body p-2 p-md-3 d-flex flex-column h-100">
                  <span class="fs-4 mb-1" t-out="ftype.icon or '▭'"/>
                  <strong class="small" t-out="ftype.name"/>
                  <small class="text-muted" t-out="ftype.description or ''"/>
                  <span class="small fw-semibold text-muted mt-auto pt-2">Consultar disponibilidad</span>
                </div>
              </div>
            </div>
          </t>
        </div>
        <a class="btn btn-primary btn-lg" href="/configurador/">Abrir configurador 3D</a>
        <a class="btn btn-link btn-lg" href="/muebles-a-medida">Ver todos los muebles a medida</a>
      </div>
      <div class="col-lg-6">
        <div class="s_card card o_cc o_cc1 my-0">
          <div class="card-body p-4">
            <div class="row g-3">
              <div class="col-6"><i class="fa fa-cubes fa-2x text-primary mb-2"/><h3 class="h6 mt-2">Catálogo dinámico</h3><p class="small mb-0">Materiales, tipos, colores, tableros y herrajes administrados desde Odoo.</p></div>
              <div class="col-6"><i class="fa fa-calculator fa-2x text-primary mb-2"/><h3 class="h6 mt-2">Precio y peso</h3><p class="small mb-0">Cálculo determinista en el servidor con el desglose orientativo sin impuestos.</p></div>
              <div class="col-6"><i class="fa fa-cart-plus fa-2x text-primary mb-2"/><h3 class="h6 mt-2">Carrito Odoo</h3><p class="small mb-0">Añade tu configuración al carrito y confirma el pedido en Odoo eCommerce.</p></div>
              <div class="col-6"><i class="fa fa-industry fa-2x text-primary mb-2"/><h3 class="h6 mt-2">Fabricación integrada</h3><p class="small mb-0">Del pedido a la orden de fabricación con materiales, operaciones y retazos.</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Tienda">
  <div class="container s_allow_columns">
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <span class="text-uppercase small fw-semibold text-primary">Tienda de insumos y accesorios</span>
        <h2 class="display-6 fw-bold mb-0">Organiza y completa tus proyectos</h2>
      </div>
      <a class="btn btn-outline-primary" href="/shop">Ver toda la tienda</a>
    </div>
    <div class="row g-4 mb-4">
      <div class="col-md-6 col-lg-3"><a class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" href="/shop"><div class="card-body p-4"><i class="fa fa-archive fa-2x text-primary mb-3"/><h3 class="h5">Cajas y cestos plegables</h3><p class="small mb-2">Cajas, cestos y sets apilables para clósets, estanterías y dormitorios.</p><span class="small fw-semibold text-primary">Ver categoría</span></div></a></div>
      <div class="col-md-6 col-lg-3"><a class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" href="/shop"><div class="card-body p-4"><i class="fa fa-th-large fa-2x text-primary mb-3"/><h3 class="h5">Organización y almacenaje</h3><p class="small mb-2">Organizadores de cajón, separadores y accesorios modulares.</p><span class="small fw-semibold text-primary">Ver categoría</span></div></a></div>
      <div class="col-md-6 col-lg-3"><a class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" href="/shop"><div class="card-body p-4"><i class="fa fa-th fa-2x text-primary mb-3"/><h3 class="h5">Tableros y cantos</h3><p class="small mb-2">Melamina, MDF, contrachapado y cantos PVC/ABS para tus proyectos.</p><span class="small fw-semibold text-primary">Ver categoría</span></div></a></div>
      <div class="col-md-6 col-lg-3"><a class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" href="/shop"><div class="card-body p-4"><i class="fa fa-wrench fa-2x text-primary mb-3"/><h3 class="h5">Herrajes y tornillería</h3><p class="small mb-2">Correderas, bisagras, tiradores y repuestos para muebles y montajes.</p><span class="small fw-semibold text-primary">Ver categoría</span></div></a></div>
    </div>
    <t t-set="home_products" t-value="env['product.template'].sudo().search([('is_published', '=', True), ('sale_ok', '=', True), ('default_code', '!=', 'INFINITI-CUSTOM-FURNITURE')], order='website_sequence, id', limit='8')"/>
    <div t-if="home_products" class="row g-4">
      <t t-foreach="home_products" t-as="product">
        <div class="col-6 col-md-4 col-lg-3">
          <a class="s_card card h-100 o_cc o_cc1 my-0 text-decoration-none" t-att-href="product.website_url or '/shop'">
            <div class="ratio ratio-1x1">
              <img class="o_card_img card-img-top object-fit-cover" t-att-src="'/web/image/product.template/%s/image_512' % product.id" t-att-alt="product.name"/>
            </div>
            <div class="card-body p-3">
              <h3 class="h6 mb-1" t-out="product.name"/>
              <p class="small fw-semibold text-primary mb-0" t-out="'%s %.2f' % (res_company.currency_id.symbol, product.list_price)"/>
            </div>
          </a>
        </div>
      </t>
    </div>
  </div>
</section>

<section class="s_features o_cc o_cc2 o_colored_level pt48 pb48" data-snippet="s_features" data-name="Proceso">
  <div class="container">
    <div class="text-center mb-5">
      <span class="text-uppercase small fw-semibold text-primary">Así fabricamos tu mueble</span>
      <h2 class="display-6 fw-bold mt-2">Del diseño a tu casa en cuatro pasos</h2>
    </div>
    <div class="row g-4">
      <div class="col-md-6 col-lg-3"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">01</span><h3 class="h5-fs">Diseño y parametrización</h3><p class="mb-0">Definimos medidas, materiales, herrajes y distribución con el configurador y nuestro equipo.</p></div></div></div>
      <div class="col-md-6 col-lg-3"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">02</span><h3 class="h5-fs">Corte y mecanizado</h3><p class="mb-0">Optimización de tableros, corte preciso, canteado y perforado con control de calidad.</p></div></div></div>
      <div class="col-md-6 col-lg-3"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">03</span><h3 class="h5-fs">Armado y acabados</h3><p class="mb-0">Ensamblaje, instalación de herrajes y revisión de acabados y funcionamiento.</p></div></div></div>
      <div class="col-md-6 col-lg-3"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">04</span><h3 class="h5-fs">Entrega y montaje</h3><p class="mb-0">Embalaje protegido, entrega coordinada y guía de montaje o instalación.</p></div></div></div>
    </div>
    <div class="text-center mt-4"><a class="btn btn-link" href="/fabrica">Conoce nuestra fábrica</a></div>
  </div>
</section>

<section class="s_call_to_action o_cc o_cc5 o_colored_level pt48 pb48" data-snippet="s_call_to_action" data-name="Llamada a la acción">
  <div class="container">
    <div class="row align-items-center g-4">
      <div class="col-lg-6"><h2 class="display-6 fw-bold mb-2">¿Necesitas un mueble especial?</h2><p class="lead mb-0">Configúralo a tu medida y comprueba el precio orientativo al instante.</p></div>
      <div class="col-lg-6"><div class="d-flex flex-wrap gap-3 justify-content-lg-end"><a class="btn btn-primary btn-lg" href="/configurador/">Configurar mi mueble</a><a class="btn btn-light btn-lg" href="/shop">Comprar insumos</a><a class="btn btn-link btn-lg" href="/contacto">Hablar con el equipo</a></div></div>
    </div>
  </div>
</section>

<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Calidad">
  <div class="container s_allow_columns">
    <div class="row align-items-center g-5">
      <div class="col-lg-7">
        <h2 class="display-6 fw-bold mb-3">Hecho en casa, pensado para durar</h2>
        <p class="lead">Trabajamos con tableros de melamina, MDF lacado, contrachapado y madera maciza; cantos PVC/ABS y herrajes seleccionados. Cada mueble se fabrica bajo pedido, con control de calidad en cada etapa y garantía por escrito.</p>
        <a class="btn btn-outline-primary" href="/fabrica">Conocer materiales y proceso</a>
      </div>
      <div class="col-lg-5">
        <div class="s_card card o_cc o_cc2 my-0">
          <div class="card-body p-4">
            <h3 class="h5">¿Tienes dudas antes de configurar?</h3>
            <p class="small mb-3">Revisa las guías de medidas, materiales y organización o escríbenos.</p>
            <div class="d-flex flex-wrap gap-2">
              <a class="btn btn-sm btn-primary" href="/guias">Ver guías</a>
              <a class="btn btn-sm btn-outline-primary" href="/contacto">Contacto</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
"""
    return """<t name="Homepage" t-name="website.homepage">
    <t t-call="website.layout" pageName.f="homepage">
        <div id="wrap" %s>
%s
        </div>
    </t>
</t>""" % (SEED_MARKER, content)


def _fabrica_arch():
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">Nuestra fábrica</span>
    <h1 class="display-5 fw-bold mb-3">Nuestra fábrica: tecnología, oficio y materiales para muebles que duran</h1>
    <p class="lead mb-0">Somos una fábrica local dedicada al diseño y fabricación de muebles a medida y a la venta de insumos para carpintería y organización del hogar.</p>
  </div>
</section>

<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Proceso y materiales">
  <div class="container s_allow_columns">
    <div class="row g-5">
      <div class="col-lg-7">
        <span class="text-uppercase small fw-semibold text-primary">Proceso de fabricación</span>
        <h2 class="display-6 fw-bold mt-2 mb-4">Cómo nace tu mueble</h2>
        <div class="d-grid gap-3">
          <div class="s_card card o_cc o_cc1 my-0"><div class="card-body d-flex gap-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start p-2">1</span><div><h3 class="h5 mb-1">Diseño y parametrización</h3><p class="mb-0">Definimos medidas, materiales, herrajes y distribución con el configurador y nuestro equipo.</p></div></div></div>
          <div class="s_card card o_cc o_cc1 my-0"><div class="card-body d-flex gap-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start p-2">2</span><div><h3 class="h5 mb-1">Corte y mecanizado</h3><p class="mb-0">Optimización de tableros, corte preciso, canteado y perforado con control de calidad.</p></div></div></div>
          <div class="s_card card o_cc o_cc1 my-0"><div class="card-body d-flex gap-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start p-2">3</span><div><h3 class="h5 mb-1">Armado y acabados</h3><p class="mb-0">Ensamblaje, instalación de herrajes y revisión de acabados y funcionamiento.</p></div></div></div>
          <div class="s_card card o_cc o_cc1 my-0"><div class="card-body d-flex gap-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start p-2">4</span><div><h3 class="h5 mb-1">Entrega y montaje</h3><p class="mb-0">Embalaje protegido, entrega coordinada y guía de montaje o instalación.</p></div></div></div>
        </div>
      </div>
      <div class="col-lg-5">
        <span class="text-uppercase small fw-semibold text-primary">Materiales</span>
        <h2 class="display-6 fw-bold mt-2 mb-3">Elegimos bien para que dure</h2>
        <ul class="list-group list-group-flush mb-4">
          <li class="list-group-item"><strong>Tableros:</strong> melamina, MDF lacado, contrachapado y madera maciza, con trazabilidad por lote.</li>
          <li class="list-group-item"><strong>Cantos:</strong> PVC y ABS a juego con el tablero.</li>
          <li class="list-group-item"><strong>Herrajes:</strong> bisagras, correderas, tiradores y tornillería de calidad.</li>
          <li class="list-group-item"><strong>Proveedores:</strong> responsables, con fichas técnicas y reposición de repuestos.</li>
        </ul>
        <div class="s_card card o_cc o_cc2 my-0">
          <div class="card-body"><h3 class="h5">Calidad y garantía</h3><p class="mb-0">Control de calidad en cada etapa, garantía por escrito en muebles y herrajes, y repuestos disponibles para alargar la vida de cada pieza.</p></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="s_features o_cc o_cc2 o_colored_level pt48 pb48" data-snippet="s_features" data-name="Sostenibilidad">
  <div class="container">
    <div class="row g-4 align-items-stretch">
      <div class="col-lg-4"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4"><i class="s_features_icon fa fa-leaf mb-3 rounded bg-o-color-3" role="img"/><h2 class="h4">Sostenibilidad</h2><p class="mb-0">Optimizamos el corte para reducir desperdicio, aprovechamos retazos en nuevos proyectos y gestionamos responsablemente los residuos del taller.</p></div></div></div>
      <div class="col-lg-4"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4"><i class="s_features_icon fa fa-check-circle mb-3 rounded bg-o-color-3" role="img"/><h2 class="h4">Hecho a medida</h2><p class="mb-0">Cada mueble se fabrica bajo pedido con las medidas, materiales y herrajes elegidos por ti. Sin medidas estándar que sobren o falten.</p></div></div></div>
      <div class="col-lg-4"><div class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4"><i class="s_features_icon fa fa-shopping-bag mb-3 rounded bg-o-color-3" role="img"/><h2 class="h4">Insumos para tu proyecto</h2><p class="mb-0">Además de muebles a medida, encontrarás tableros, cantos, herrajes, cajas y accesorios de organización en nuestra tienda en línea.</p></div></div></div>
    </div>
    <div class="d-flex flex-wrap gap-3 mt-4">
      <a class="btn btn-primary btn-lg" href="/configurador/">Configura tu mueble</a>
      <a class="btn btn-outline-primary btn-lg" href="/shop">Compra insumos</a>
      <a class="btn btn-link btn-lg" href="/muebles-a-medida">Muebles a medida</a>
    </div>
  </div>
</section>
"""
    return _wrap_page("infiniti_website.page_fabrica", content)


def _muebles_medida_arch():
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">Muebles a medida</span>
    <h1 class="display-5 fw-bold mb-3">Tu mueble, tus medidas, tu estilo</h1>
    <p class="lead mb-4">Elige un tipo de mueble, ajusta las medidas y el interior (repisas, divisiones verticales y cajones), selecciona materiales y herrajes, y revisa el precio orientativo en 3D antes de añadirlo al carrito.</p>
    <a class="btn btn-primary btn-lg" href="/configurador/">Configurar mi mueble</a>
  </div>
</section>

<section class="s_features o_cc o_cc1 o_colored_level pt48 pb48" data-snippet="s_features" data-name="Cómo funciona">
  <div class="container">
    <div class="text-center mb-4">
      <span class="text-uppercase small fw-semibold text-primary">Cómo funciona</span>
      <h2 class="display-6 fw-bold mt-2">De la idea a tu carrito en cuatro pasos</h2>
    </div>
    <div class="row g-4 mb-5">
      <div class="col-md-6 col-lg-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-2">1</span><h3 class="h5-fs">Elige el tipo de mueble</h3><p>Parte de un closet, velador, cómoda, escritorio, peinadora, esquinero, organizador o mueble bajo escalera.</p></div>
      <div class="col-md-6 col-lg-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-2">2</span><h3 class="h5-fs">Ajusta medidas e interior</h3><p>Configura ancho, fondo, alturas, maletero, repisas, divisiones verticales por división horizontal, cajones y holguras dentro de los límites del tipo y modelo.</p></div>
      <div class="col-md-6 col-lg-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-2">3</span><h3 class="h5-fs">Selecciona materiales y herrajes</h3><p>Elige tableros principal y secundario, herrajes y acabados disponibles en el catálogo.</p></div>
      <div class="col-md-6 col-lg-3"><span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-2">4</span><h3 class="h5-fs">Revisa y añade al carrito</h3><p>Consulta el precio orientativo sin impuestos en 3D y añade la configuración al carrito de Odoo.</p></div>
    </div>

    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <span class="text-uppercase small fw-semibold text-primary">Tipos de mueble</span>
        <h2 class="display-6 fw-bold mb-0">Elige tu tipo de mueble</h2>
      </div>
      <span class="small text-muted">Solo se muestran los tipos visibles y publicados desde Odoo.</span>
    </div>
    <t t-set="visible_types" t-value="env['infiniti.furniture.type'].sudo().search([('active', '=', True), ('customer_visible', '=', True)], order='sequence, id')"/>
    <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-3">
      <t t-foreach="visible_types" t-as="ftype">
        <div class="col">
          <div class="s_card card h-100 o_cc o_cc1 my-0">
            <div class="o_card_img_wrapper ratio ratio-16x9 d-flex align-items-center justify-content-center bg-o-color-3">
              <span class="display-4 text-o-color-1" t-out="ftype.icon or '▭'"/>
            </div>
            <div class="card-body p-3 d-flex flex-column">
              <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2" t-out="ftype.category"/>
              <h3 class="h5 mb-1" t-out="ftype.name"/>
              <p class="small text-muted mb-2" t-out="ftype.description or ''"/>
              <p class="small mb-3" t-out="ftype.long_description or ''"/>
              <div class="mt-auto d-grid gap-2">
                <a t-if="ftype.has_visible_models" class="btn btn-primary btn-sm" t-attf-href="/configurador/?tipo=#{ftype.code}">Personalizar este mueble</a>
                <a t-if="ftype.website_product_id" class="btn btn-outline-primary btn-sm" t-attf-href="#{ftype.website_product_id.website_url or '/shop'}">Ver producto en la tienda</a>
                <a t-if="not ftype.has_visible_models" class="btn btn-outline-secondary btn-sm" href="/contacto">Consultar disponibilidad</a>
              </div>
            </div>
          </div>
        </div>
      </t>
    </div>
  </div>
</section>

<section class="s_text_block o_cc o_cc2 o_colored_level pt48 pb48" data-snippet="s_text_block" data-name="Preguntas frecuentes">
  <div class="container s_allow_columns">
    <div class="row g-4">
      <div class="col-lg-7">
        <h2 class="display-6 fw-bold mb-3">Preguntas frecuentes</h2>
        <div class="accordion" id="faqInfiniti">
          <div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq1">¿Cómo tomo las medidas?</button></h3><div id="faq1" class="accordion-collapse collapse" data-bs-parent="#faqInfiniti"><div class="accordion-body">Mide ancho, fondo y alto en el punto más desfavorable del espacio. Si tienes escalera o desnivel, toma la altura a izquierda y derecha; el configurador te avisa si la combinación no cabe.</div></div></div>
          <div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq2">¿Qué materiales puedo elegir?</button></h3><div id="faq2" class="accordion-collapse collapse" data-bs-parent="#faqInfiniti"><div class="accordion-body">Depende del catálogo disponible: melamina, melamina texturizada, MDF lacado, contrachapado o madera maciza. Cada tipo de mueble puede restringir tipos de material y colores.</div></div></div>
          <div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq3">¿Cuánto tarda la fabricación?</button></h3><div id="faq3" class="accordion-collapse collapse" data-bs-parent="#faqInfiniti"><div class="accordion-body">El plazo se confirma al revisar el pedido según materiales y carga del taller. La fabricación es bajo pedido y se coordina la entrega contigo.</div></div></div>
          <div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq4">¿Hacen envíos e instalación?</button></h3><div id="faq4" class="accordion-collapse collapse" data-bs-parent="#faqInfiniti"><div class="accordion-body">Sí, coordinamos entrega y montaje según tu ubicación. Escríbenos desde la página de contacto para confirmar condiciones.</div></div></div>
          <div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq5">¿Puedo pedir repuestos o insumos?</button></h3><div id="faq5" class="accordion-collapse collapse" data-bs-parent="#faqInfiniti"><div class="accordion-body">Sí. En la tienda encontrarás tableros, cantos, herrajes, cajas y accesorios. Si necesitas una pieza concreta, contáctanos indicando medidas o SKU.</div></div></div>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="s_card card h-100 o_cc o_cc1 my-0">
          <div class="card-body p-4 d-flex flex-column">
            <span class="text-uppercase small fw-semibold text-primary">Aviso importante</span>
            <h3 class="h4 mt-2">Precio orientativo</h3>
            <p>El precio que ves en el configurador es orientativo y se muestra sin impuestos. El pedido y la cotización final se confirman con el catálogo, las promociones y los impuestos configurados en Odoo.</p>
            <p>El configurador no muestra el despiece interno; esa información es de uso exclusivo del fabricante.</p>
            <div class="mt-auto d-grid gap-2">
              <a class="btn btn-primary btn-lg" href="/configurador/">Abrir configurador 3D</a>
              <a class="btn btn-outline-primary" href="/contacto">Hablar con un asesor</a>
              <a class="btn btn-link" href="/shop">Ver insumos y accesorios</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
"""
    return _wrap_page("infiniti_website.page_muebles_a_medida", content)


def _guias_arch():
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">Guías y proyectos</span>
    <h1 class="display-5 fw-bold mb-3">Ideas, medidas y cuidados para tus muebles</h1>
    <p class="lead mb-0">Guías prácticas para medir, elegir materiales, organizar tus espacios y acompañar tu mueble a medida desde el configurador hasta casa.</p>
  </div>
</section>

<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Guías">
  <div class="container s_allow_columns">
    <div class="row g-4">
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Medidas</span>
          <h2 class="h4">Cómo medir tu armario bajo escalera antes de configurarlo</h2>
          <p>Toma ancho, fondo y alturas a izquierda y derecha; revisa desniveles, zócalos y obstáculos antes de elegir el tipo de mueble.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/muebles-a-medida">Ver muebles a medida →</a>
        </div></article>
      </div>
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Materiales</span>
          <h2 class="h4">Melamina, MDF o contrachapado: cómo elegir el tablero adecuado</h2>
          <p>Compara resistencia, acabado, humedad y mantenimiento para elegir el material principal y secundario de tu mueble.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/configurador/">Probar en el configurador →</a>
        </div></article>
      </div>
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Organización</span>
          <h2 class="h4">5 ideas para organizar un clóset pequeño con cajas plegables</h2>
          <p>Agrupa por categorías, usa cajas apilables y aprovecha la altura con cestos ligeros que se pliegan cuando no se usan.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/shop">Ver cajas y cestos →</a>
        </div></article>
      </div>
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Cuidados</span>
          <h2 class="h4">Cómo cuidar y limpiar tus muebles de melamina</h2>
          <p>Limpia con un paño suave y evita productos abrasivos o exceso de humedad para conservar el color y el canto.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/fabrica">Conocer materiales →</a>
        </div></article>
      </div>
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Herrajes</span>
          <h2 class="h4">Guía de herrajes: bisagras, correderas y tiradores</h2>
          <p>Revisa qué buscar en una corredera, cómo elegir bisagras según el uso y cuándo conviene un tirador u otro.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/shop">Ver herrajes →</a>
        </div></article>
      </div>
      <div class="col-md-6 col-lg-4">
        <article class="s_card card h-100 o_cc o_cc1 my-0"><div class="card-body p-4 d-flex flex-column">
          <span class="badge rounded-pill bg-o-color-3 text-o-color-1 align-self-start mb-2">Fabricación</span>
          <h2 class="h4">Del configurador a tu casa: así fabricamos tu mueble a medida</h2>
          <p>Conoce el recorrido desde la configuración 3D y el pedido hasta el corte, armado, acabados y entrega.</p>
          <a class="mt-auto fw-semibold text-decoration-none" href="/fabrica">Ver proceso de fábrica →</a>
        </div></article>
      </div>
    </div>
    <div class="s_call_to_action o_cc o_cc2 o_colored_level mt-5 p-4" data-snippet="s_call_to_action" data-name="CTA">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div><h2 class="h4 mb-1">¿Listo para empezar tu proyecto?</h2><p class="mb-0">Configura tu mueble a medida o compra los insumos que necesitas.</p></div>
        <div class="d-flex flex-wrap gap-2"><a class="btn btn-primary" href="/configurador/">Configurar mi mueble</a><a class="btn btn-outline-primary" href="/shop">Ir a la tienda</a></div>
      </div>
    </div>
  </div>
</section>
"""
    return _wrap_page("infiniti_website.page_guias", content)


def _contacto_arch():
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">Contacto</span>
    <h1 class="display-5 fw-bold mb-3">Hablemos de tu proyecto</h1>
    <p class="lead mb-0">Cuéntanos si necesitas un mueble a medida, insumos o accesorios, repuestos o asesoría para tu espacio. Te responderemos lo antes posible.</p>
  </div>
</section>

<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Formulario de contacto">
  <div class="container s_allow_columns">
    <div class="row g-5">
      <div class="col-lg-7">
        <h2 class="h3 fw-bold mb-3">Escríbenos</h2>
        <div class="s_card card o_cc o_cc1 my-0">
          <div class="card-body">
            <section class="s_website_form" data-vcss="001" data-snippet="s_website_form" data-name="Contacto">
              <form id="contactus_form" action="/website/form/" method="post" enctype="multipart/form-data" class="o_mark_required" data-mark="*" data-model_name="mail.mail" data-success-mode="redirect" data-success-page="/contacto-gracias" data-pre-fill="true">
                <input type="hidden" name="csrf_token" t-att-value="request.csrf_token()"/>
                <input id="contact_email_to" type="hidden" name="email_to" t-att-value="res_company.email or 'ventas@infinitifurniti.example'"/>
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label fw-semibold" for="contact_name">Nombre <span class="text-danger">*</span></label>
                    <input id="contact_name" type="text" class="form-control s_website_form_input" name="name" required="" data-fill-with="name"/>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label fw-semibold" for="contact_phone">Teléfono / WhatsApp</label>
                    <input id="contact_phone" type="tel" class="form-control s_website_form_input" name="phone" data-fill-with="phone"/>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label fw-semibold" for="contact_email">Email <span class="text-danger">*</span></label>
                    <input id="contact_email" type="email" class="form-control s_website_form_input" name="email_from" required="" data-fill-with="email"/>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label fw-semibold" for="contact_type">Tipo de consulta <span class="text-danger">*</span></label>
                    <select id="contact_type" class="form-select s_website_form_input" name="subject" required="">
                      <option value="">Selecciona una opción</option>
                      <option value="Mueble a medida">Mueble a medida</option>
                      <option value="Insumos y accesorios">Insumos y accesorios</option>
                      <option value="Repuestos">Repuestos</option>
                      <option value="Proyecto / instalación">Proyecto / instalación</option>
                      <option value="Otra consulta">Otra consulta</option>
                    </select>
                  </div>
                  <div class="col-12">
                    <label class="form-label fw-semibold" for="contact_measures">Medidas o SKU (opcional)</label>
                    <input id="contact_measures" type="text" class="form-control s_website_form_input" name="company" placeholder="Ej.: armario 120×45×180/100 cm o SKU ORG-CAJA-PLEG-30-GRIS"/>
                  </div>
                  <div class="col-12">
                    <label class="form-label fw-semibold" for="contact_message">Mensaje <span class="text-danger">*</span></label>
                    <textarea id="contact_message" class="form-control s_website_form_input" name="description" required="" rows="6" placeholder="Cuéntanos qué necesitas, medidas, materiales o dudas."/>
                  </div>
                  <div class="col-12">
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="contact_privacy" required=""/>
                      <label class="form-check-label" for="contact_privacy">He leído la <a href="/privacidad">política de privacidad</a> y acepto que me contacten sobre esta consulta.</label>
                    </div>
                  </div>
                  <div class="col-12 d-flex flex-wrap gap-3 align-items-center">
                    <button type="submit" class="btn btn-primary btn-lg s_website_form_send">Enviar consulta</button>
                    <span id="s_website_form_result"/>
                  </div>
                </div>
              </form>
            </section>
          </div>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="s_card card h-100 o_cc o_cc2 my-0">
          <div class="card-body p-4">
            <h2 class="h4 fw-bold">Datos de contacto</h2>
            <p>Estos datos son de ejemplo y pueden actualizarse en Odoo (empresa y páginas del sitio).</p>
            <ul class="list-unstyled mb-4">
              <li class="mb-3"><i class="fa fa-envelope fa-fw text-primary me-2"/><a t-att-href="'mailto:%s' % (res_company.email or 'ventas@infinitifurniti.example')" t-out="res_company.email or 'ventas@infinitifurniti.example'"/></li>
              <li class="mb-3"><i class="fa fa-phone fa-fw text-primary me-2"/><span t-out="res_company.phone or '+593 00 000 0000'"/></li>
              <li class="mb-3"><i class="fa fa-map-marker fa-fw text-primary me-2"/>Fábrica y showroom: atención con cita previa.</li>
              <li><i class="fa fa-clock-o fa-fw text-primary me-2"/>Lunes a viernes, horario de taller.</li>
            </ul>
            <hr/>
            <h3 class="h6 text-uppercase">Atajos útiles</h3>
            <div class="d-grid gap-2">
              <a class="btn btn-primary" href="/configurador/">Configurar un mueble a medida</a>
              <a class="btn btn-outline-primary" href="/shop">Comprar insumos y accesorios</a>
              <a class="btn btn-link" href="/muebles-a-medida">Ver tipos de mueble disponibles</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
"""
    return _wrap_page("infiniti_website.page_contacto", content)


def _contacto_gracias_arch():
    content = """
<section class="s_title o_cc o_cc2 o_colored_level pt64 pb64" data-snippet="s_title" data-name="Gracias">
  <div class="container s_allow_columns text-center">
    <span class="s_features_icon fa fa-paper-plane fa-2x mb-4 rounded bg-o-color-3" role="img"/>
    <h1 class="display-6 fw-bold mb-3">¡Gracias por escribirnos!</h1>
    <p class="lead">Hemos recibido tu consulta y te responderemos lo antes posible.</p>
    <div class="d-flex flex-wrap justify-content-center gap-3 mt-4">
      <a class="btn btn-primary btn-lg" href="/">Volver al inicio</a>
      <a class="btn btn-outline-primary btn-lg" href="/configurador/">Ir al configurador</a>
      <a class="btn btn-link btn-lg" href="/shop">Visitar la tienda</a>
    </div>
  </div>
</section>
"""
    return _wrap_page("infiniti_website.page_contacto_gracias", content)


def _legal_arch(key, title, body):
    content = """
<section class="s_title o_cc o_cc5 o_colored_level pt48 pb48" data-snippet="s_title" data-name="Hero">
  <div class="container s_allow_columns">
    <span class="badge rounded-pill bg-o-color-3 text-o-color-1 mb-3">Información legal</span>
    <h1 class="display-5 fw-bold mb-0">%s</h1>
  </div>
</section>
<section class="s_text_block pt48 pb48" data-snippet="s_text_block" data-name="Contenido legal">
  <div class="container s_allow_columns">
    <div class="row"><div class="col-lg-9">
    %s
    <div class="mt-4 d-flex flex-wrap gap-2">
      <a class="btn btn-outline-primary" href="/contacto">Contacto</a>
      <a class="btn btn-link" href="/">Volver al inicio</a>
      <a class="btn btn-link" href="/shop">Tienda</a>
    </div>
    </div></div>
  </div>
</section>
""" % (
        title,
        body,
    )
    return _wrap_page(key, content)


PAGE_SEEDS = [
    {
        "name": "Inicio",
        "url": "/",
        "key": "website.homepage",
        "arch": _home_arch,
        "meta_title": "Infiniti Furniti · Muebles a medida, insumos y accesorios",
        "meta_description": "Muebles a medida fabricados en nuestra fábrica y tienda de tableros, herrajes, cajas y accesorios para organizar tu espacio. Configura tu mueble en 3D.",
    },
    {
        "name": "Fábrica",
        "url": "/fabrica",
        "key": "infiniti_website.page_fabrica",
        "arch": _fabrica_arch,
        "meta_title": "Nuestra fábrica de muebles a medida · Infiniti Furniti",
        "meta_description": "Conoce nuestro proceso de fabricación, materiales, control de calidad y sostenibilidad para muebles a medida que duran.",
    },
    {
        "name": "Muebles a medida",
        "url": "/muebles-a-medida",
        "key": "infiniti_website.page_muebles_a_medida",
        "arch": _muebles_medida_arch,
        "meta_title": "Muebles a medida: configura tu mueble en 3D · Infiniti Furniti",
        "meta_description": "Elige un tipo de mueble, ajusta medidas, materiales y herrajes y revisa el precio orientativo en el configurador 3D.",
    },
    {
        "name": "Guías",
        "url": "/guias",
        "key": "infiniti_website.page_guias",
        "arch": _guias_arch,
        "meta_title": "Guías de medidas, materiales y organización · Infiniti Furniti",
        "meta_description": "Consejos prácticos para medir tu mueble, elegir tableros, cuidar la melamina y organizar tus espacios con cajas y cestos.",
    },
    {
        "name": "Contacto",
        "url": "/contacto",
        "key": "infiniti_website.page_contacto",
        "arch": _contacto_arch,
        "meta_title": "Contacto · Infiniti Furniti",
        "meta_description": "Escríbenos para muebles a medida, insumos y accesorios, repuestos o asesoría para tu proyecto.",
    },
    {
        "name": "Contacto enviado",
        "url": "/contacto-gracias",
        "key": "infiniti_website.page_contacto_gracias",
        "arch": _contacto_gracias_arch,
        "meta_title": "Gracias por escribirnos · Infiniti Furniti",
        "meta_description": "Hemos recibido tu consulta y te responderemos lo antes posible.",
        "in_menu": False,
    },
    {
        "name": "Privacidad",
        "url": "/privacidad",
        "key": "infiniti_website.page_privacidad",
        "arch": lambda: _legal_arch(
            "infiniti_website.page_privacidad",
            "Política de privacidad",
            """<p class="lead">Usamos tus datos únicamente para responder consultas, gestionar pedidos y prestar soporte.</p>
            <h2 class="h4 mt-4">Datos que recogemos</h2>
            <p class="text-muted">Los datos que nos facilitas en el formulario de contacto o al finalizar un pedido: nombre, correo electrónico, teléfono, dirección de entrega y detalles del proyecto o pedido.</p>
            <h2 class="h4 mt-4">Uso de los datos</h2>
            <p class="text-muted">Utilizamos la información para atender tu solicitud, preparar cotizaciones, coordinar la fabricación/entrega y enviarte comunicaciones relacionadas con tu pedido. No vendemos tus datos a terceros.</p>
            <h2 class="h4 mt-4">Conservación y derechos</h2>
            <p class="text-muted">Conservamos los datos durante el tiempo necesario para la relación comercial y obligaciones legales. Puedes solicitar acceso, corrección o eliminación escribiéndonos desde la página de contacto.</p>
            <p class="small text-muted">Texto de ejemplo editable por el negocio y revisado por asesoría legal antes de publicar en producción.</p>""",
        ),
        "meta_title": "Política de privacidad · Infiniti Furniti",
        "meta_description": "Información sobre el tratamiento de datos personales en Infiniti Furniti.",
        "in_menu": False,
    },
    {
        "name": "Términos y condiciones",
        "url": "/terminos",
        "key": "infiniti_website.page_terminos",
        "arch": lambda: _legal_arch(
            "infiniti_website.page_terminos",
            "Términos y condiciones",
            """<p class="lead">Estas condiciones regulan la compra de muebles a medida e insumos en nuestra tienda en línea.</p>
            <h2 class="h4 mt-4">Precios y cotización</h2>
            <p class="text-muted">Los precios del configurador son orientativos y se muestran sin impuestos. El precio final del pedido se calcula en Odoo con el catálogo, impuestos y condiciones vigentes al confirmar la compra.</p>
            <h2 class="h4 mt-4">Muebles a medida</h2>
            <p class="text-muted">Los muebles a medida se fabrican bajo pedido según la configuración confirmada. Revisa medidas, materiales y acabados antes de confirmar el pedido.</p>
            <h2 class="h4 mt-4">Pedidos e insumos</h2>
            <p class="text-muted">Los insumos y accesorios están sujetos a disponibilidad. Informamos de cualquier cambio relevante en el pedido.</p>
            <p class="small text-muted">Texto de ejemplo editable por el negocio y revisado por asesoría legal antes de publicar en producción.</p>""",
        ),
        "meta_title": "Términos y condiciones · Infiniti Furniti",
        "meta_description": "Condiciones de compra de muebles a medida, insumos y accesorios en Infiniti Furniti.",
        "in_menu": False,
    },
    {
        "name": "Envíos y devoluciones",
        "url": "/envios-devoluciones",
        "key": "infiniti_website.page_envios",
        "arch": lambda: _legal_arch(
            "infiniti_website.page_envios",
            "Envíos y devoluciones",
            """<p class="lead">Coordinamos la entrega según el tipo de producto y tu ubicación.</p>
            <h2 class="h4 mt-4">Envíos</h2>
            <p class="text-muted">Los muebles a medida se entregan en el plazo acordado al confirmar el pedido; los insumos y accesorios se preparan para envío o retiro según disponibilidad. El costo y tiempo de envío se confirman antes de finalizar la compra.</p>
            <h2 class="h4 mt-4">Devoluciones</h2>
            <p class="text-muted">Los productos estándar de la tienda pueden devolverse si están sin usar y en su embalaje original dentro del plazo que indique la empresa. Los muebles a medida se fabrican según la configuración del cliente; cualquier incidencia de calidad o pieza faltante se resuelve mediante revisión y reposición.</p>
            <h2 class="h4 mt-4">¿Necesitas ayuda?</h2>
            <p class="text-muted">Escríbenos desde la página de contacto indicando tu pedido o SKU.</p>
            <p class="small text-muted">Texto de ejemplo editable por el negocio y revisado por asesoría legal antes de publicar en producción.</p>""",
        ),
        "meta_title": "Envíos y devoluciones · Infiniti Furniti",
        "meta_description": "Información sobre entrega y devoluciones de muebles a medida, insumos y accesorios.",
        "in_menu": False,
    },
    {
        "name": "Garantía",
        "url": "/garantia",
        "key": "infiniti_website.page_garantia",
        "arch": lambda: _legal_arch(
            "infiniti_website.page_garantia",
            "Garantía y postventa",
            """<p class="lead">Respaldamos la fabricación de nuestros muebles y la calidad de los insumos que vendemos.</p>
            <h2 class="h4 mt-4">Cobertura</h2>
            <p class="text-muted">Los muebles fabricados a medida cuentan con garantía por escrito frente a defectos de fabricación o materiales. Los herrajes y accesorios mantienen la garantía de su fabricante según uso normal.</p>
            <h2 class="h4 mt-4">Uso y mantenimiento</h2>
            <p class="text-muted">La garantía cubre el uso doméstico o de oficina adecuado. Recomendamos seguir las pautas de limpieza y cuidado de cada material indicadas en nuestras guías.</p>
            <h2 class="h4 mt-4">Repuestos y repuestos de herrajes</h2>
            <p class="text-muted">Si necesitas una pieza, canto o herraje de reposición, indícanos las medidas, material o SKU y te ayudamos a gestionarlo.</p>
            <p class="small text-muted">Texto de ejemplo editable por el negocio y revisado por asesoría legal antes de publicar en producción.</p>""",
        ),
        "meta_title": "Garantía y postventa · Infiniti Furniti",
        "meta_description": "Garantía de muebles a medida y calidad de insumos y accesorios de Infiniti Furniti.",
        "in_menu": False,
    },
]

# Menú principal: (nombre, url, secuencia, clave de página opcional, es_acción)
MENU_SEEDS = [
    ("Inicio", "/", 10, "website.homepage", False),
    ("Fábrica", "/fabrica", 20, "infiniti_website.page_fabrica", False),
    ("Muebles a medida", "/muebles-a-medida", 30, "infiniti_website.page_muebles_a_medida", False),
    ("Tienda", "/shop", 40, None, False),
    ("Guías", "/guias", 50, "infiniti_website.page_guias", False),
    ("Contacto", "/contacto", 60, "infiniti_website.page_contacto", False),
    ("Configurar mi mueble", "/configurador/", 70, None, True),
]

CATEGORY_SEEDS = [
    {
        "name": "Muebles a medida",
        "sequence": 5,
        "website_description": "<p>Tipos de mueble a medida publicados como productos configurables: elige el tipo que necesitas y personaliza medidas, respaldo, materiales, luces y herrajes en 3D.</p><p><a class=\"btn btn-primary btn-sm\" href=\"/configurador/\">Abrir configurador 3D</a></p>",
    },
    {
        "name": "Organización y cajas",
        "sequence": 10,
        "website_description": "<p>Cajas plegables, cestos, sets y organizadores para clósets, baños, escritorios y dormitorios.</p><p><a href=\"/configurador/\">Configura también un mueble a medida</a></p>",
    },
    {
        "name": "Tableros y cantos",
        "sequence": 20,
        "website_description": "<p>Tableros de melamina, MDF y contrachapado, además de cantos PVC/ABS para tus proyectos de carpintería.</p><p><a href=\"/muebles-a-medida\">¿Buscas un mueble terminado? Elige el tipo y configúralo a medida</a></p>",
    },
    {
        "name": "Herrajes y mecanismos",
        "sequence": 30,
        "website_description": "<p>Correderas, bisagras, tiradores, tornillería y escuadras para muebles y montajes.</p><p><a href=\"/configurador/\">Prueba herrajes y tableros en el configurador</a></p>",
    },
    {
        "name": "Accesorios de organización",
        "sequence": 40,
        "website_description": "<p>Separadores, ganchos, cajas pequeñas y organizadores modulares para aprovechar cada espacio.</p><p><a href=\"/configurador/\">Diseña un mueble a medida</a></p>",
    },
]

PRODUCT_SEEDS = [
    {
        "sku": "ORG-CAJA-PLEG-30-GRIS",
        "name": "Caja organizadora plegable 30×30 cm gris x1",
        "category": "Organización y cajas",
        "price": 6.90,
        "sequence": 10,
        "image_kind": "box",
        "image_color": "#6B7280",
        "short": "Caja plegable y apilable para organizar ropa, juguetes, ropa de cama, productos de baño o accesorios. Se pliega cuando no se usa.",
        "long": "Diseño práctico de 30×30 cm con estructura reforzada, asas laterales para transportar y acabado en tela gris. Ideal para estanterías, clósets, cuartos de bebé o escritorios. Incluye 1 unidad.",
        "bullets": [
            "Se pliega y guarda sin ocupar espacio",
            "Mantiene la forma gracias a su refuerzo",
            "Fácil de limpiar con un paño húmedo",
            "Combina con otras medidas de la línea",
        ],
        "specs": [
            ("Medidas aproximadas", "30 × 30 × 30 cm"),
            ("Material", "Poliéster/polipropileno rígido con refuerzo"),
            ("Color", "Gris"),
            ("Incluye", "1 caja"),
            ("Carga recomendada", "Hasta 5 kg"),
            ("Cuidado", "Limpiar con paño húmedo"),
        ],
        "seo_title": "Caja Organizadora Plegable 30×30 cm Gris x1 | Organización",
        "seo_desc": "Organiza y ahorra espacio con la caja plegable 30×30 cm gris con asas y refuerzo. Compra en línea en nuestra tienda de insumos y accesorios.",
        "keywords": "caja plegable, organizador, 30x30, gris, closet, almacenaje",
    },
    {
        "sku": "ORG-CAJA-PLEG-30-20-BEIGE",
        "name": "Caja organizadora plegable 30×20 cm beige x1",
        "category": "Organización y cajas",
        "price": 5.50,
        "sequence": 20,
        "image_kind": "box",
        "image_color": "#D6C7B2",
        "short": "Tamaño ideal para estanterías estrechas, medicamentos, accesorios de baño o cables.",
        "long": "Caja plegable de formato compacto 30×20 cm en tono beige neutro. Aprovecha espacios estrechos y mantiene tus accesorios ordenados y a la vista.",
        "bullets": [
            "Formato compacto para estantes y muebles estrechos",
            "Se pliega cuando no se usa",
            "Asas laterales para transportar",
            "Acabado neutro que combina con cualquier estancia",
        ],
        "specs": [
            ("Medidas aproximadas", "30 × 20 × 20 cm"),
            ("Material", "Textil reforzado"),
            ("Color", "Beige"),
            ("Incluye", "1 caja"),
            ("Cuidado", "Limpiar con paño húmedo"),
        ],
        "seo_title": "Caja Organizadora Plegable 30×20 cm Beige x1 | Infiniti Furniti",
        "seo_desc": "Caja plegable beige 30×20 cm para estantes estrechos, baño y escritorio. Compra en línea junto a tus muebles a medida.",
        "keywords": "caja plegable, 30x20, beige, organizador pequeño",
    },
    {
        "sku": "ORG-CAJA-PLEG-TAPA-40",
        "name": "Caja plegable con tapa 40×30×25 cm gris",
        "category": "Organización y cajas",
        "price": 9.90,
        "sequence": 30,
        "image_kind": "box_lid",
        "image_color": "#7C858E",
        "short": "Caja con tapa para guardar ropa, juguetes o documentos, protegiendo del polvo.",
        "long": "Caja plegable de 40×30×25 cm con tapa y cierre. Su estructura reforzada y acabado textil permiten apilarla y mantener tus objetos protegidos del polvo.",
        "bullets": [
            "Tapa con cierre para protección extra",
            "Plegable y apilable",
            "Asas para transportar con comodidad",
            "Ideal para ropa, juguetes y documentos",
        ],
        "specs": [
            ("Medidas aproximadas", "40 × 30 × 25 cm"),
            ("Material", "Textil reforzado"),
            ("Color", "Gris"),
            ("Incluye", "1 caja con tapa"),
            ("Cuidado", "Limpiar con paño húmedo"),
        ],
        "seo_title": "Caja Plegable con Tapa 40×30×25 cm Gris | Organización",
        "seo_desc": "Guarda ropa, juguetes o documentos con la caja plegable con tapa 40×30×25 cm gris. Compra en línea en nuestra tienda.",
        "keywords": "caja con tapa, plegable, 40x30, gris, almacenamiento",
    },
    {
        "sku": "ORG-CESTO-PLEG-40",
        "name": "Cesto organizador plegable tejido 40×30×25 cm",
        "category": "Organización y cajas",
        "price": 8.50,
        "sequence": 40,
        "image_kind": "basket",
        "image_color": "#B9A58C",
        "short": "Cesto de tejido neutro con asas, plegable y ligero para ropa, toallas o juguetes.",
        "long": "Cesto organizador de 40×30×25 cm con tejido de aspecto lino sintético y asas reforzadas. Ligero, plegable y fácil de colocar en armarios, baños o habitaciones infantiles.",
        "bullets": [
            "Tejido neutro que aporta calidez al espacio",
            "Plegable y ligero",
            "Asas para moverlo con facilidad",
            "Lavable a mano",
        ],
        "specs": [
            ("Medidas aproximadas", "40 × 30 × 25 cm"),
            ("Material", "Tejido tipo lino sintético"),
            ("Color", "Neutro"),
            ("Incluye", "1 cesto"),
            ("Cuidado", "Lavable a mano"),
        ],
        "seo_title": "Cesto Organizador Plegable Tejido 40×30×25 cm | Infiniti Furniti",
        "seo_desc": "Cesto plegable de tejido neutro con asas para ropa, toallas o juguetes. Compra en línea junto a nuestros muebles a medida.",
        "keywords": "cesto plegable, organizador tejido, ropa, juguetes",
    },
    {
        "sku": "ORG-SET-3-CAJAS-30",
        "name": "Set 3 cajas plegables 30×30 cm (gris + beige + blanco)",
        "category": "Organización y cajas",
        "price": 17.90,
        "sequence": 50,
        "image_kind": "set",
        "image_color": "#8E857B",
        "short": "Pack de 3 cajas plegables de 30×30 cm en tonos neutros para organizar toda la estantería.",
        "long": "Juego de 3 cajas plegables de 30×30 cm en gris, beige y blanco. Una solución completa para ordenar estantes, clósets y escritorios con un estilo coordinado.",
        "bullets": [
            "3 unidades en tonos neutros combinables",
            "Plegables y apilables",
            "Estructura reforzada con asas",
            "Ahorra espacio cuando no se usan",
        ],
        "specs": [
            ("Medidas aproximadas", "30 × 30 × 30 cm cada una"),
            ("Material", "Textil reforzado"),
            ("Colores", "Gris, beige y blanco"),
            ("Incluye", "3 cajas plegables"),
        ],
        "seo_title": "Set 3 Cajas Plegables 30×30 cm Neutras | Infiniti Furniti",
        "seo_desc": "Pack de 3 cajas plegables 30×30 cm en gris, beige y blanco para ordenar estanterías y clósets. Compra en línea.",
        "keywords": "set cajas plegables, 30x30, organizador, pack 3",
    },
    {
        "sku": "ORG-CAJON-MOD-5",
        "name": "Organizador de cajón modular 5 compartimentos",
        "category": "Accesorios de organización",
        "price": 4.20,
        "sequence": 60,
        "image_kind": "organizer",
        "image_color": "#E7E2DA",
        "short": "Divide cajones de cocina, baño o escritorio para tener cada accesorio a la vista.",
        "long": "Organizador modular de 5 compartimentos en plástico rígido. Encaja en cajones de distintas medidas y mantiene separados accesorios pequeños, cables o utensilios.",
        "bullets": [
            "5 compartimentos para separar por categorías",
            "Plástico rígido fácil de limpiar",
            "Formato modulable y apilable",
            "Ideal para cocina, baño o escritorio",
        ],
        "specs": [
            ("Medidas aproximadas", "32 × 24 × 5 cm"),
            ("Material", "Plástico rígido"),
            ("Compartimentos", "5"),
            ("Incluye", "1 organizador"),
        ],
        "seo_title": "Organizador de Cajón Modular 5 Compartimentos | Infiniti Furniti",
        "seo_desc": "Organizador modular de cajón con 5 compartimentos para cocina, baño o escritorio. Compra en línea en nuestra tienda.",
        "keywords": "organizador cajón, 5 compartimentos, modular, almacenaje",
    },
    {
        "sku": "HER-CORR-TEL-45",
        "name": "Corredera telescópica 45 cm para cajón (par)",
        "category": "Herrajes y mecanismos",
        "price": 12.80,
        "sequence": 70,
        "image_kind": "slide",
        "image_color": "#9CA3AF",
        "short": "Corredera metálica de extracción total con cierre suave, para cajones de muebles y proyectos de carpintería.",
        "long": "Par de correderas telescópicas de 45 cm en acero con extracción total y cierre suave. Aportan deslizamiento estable y resistencia para cajones de muebles a medida y reparaciones.",
        "bullets": [
            "Extracción total para acceder a todo el cajón",
            "Cierre suave y funcionamiento silencioso",
            "Carga recomendada de hasta 35 kg por par",
            "Incluye tornillos de montaje",
        ],
        "specs": [
            ("Longitud", "45 cm"),
            ("Material", "Acero"),
            ("Carga recomendada", "Hasta 35 kg por par"),
            ("Extracción", "Total"),
            ("Incluye", "Par de correderas y tornillos"),
        ],
        "seo_title": "Corredera Telescópica 45 cm para Cajón (Par) | Herrajes",
        "seo_desc": "Par de correderas telescópicas 45 cm con extracción total y cierre suave. Compra herrajes en línea en Infiniti Furniti.",
        "keywords": "corredera telescópica, 45 cm, cajón, cierre suave, herrajes",
    },
    {
        "sku": "INS-TAB-MEL-18",
        "name": "Tablero de melamina 18 mm",
        "category": "Tableros y cantos",
        "price": 28.00,
        "sequence": 80,
        "image_kind": "board",
        "image_color": "#D9B77C",
        "short": "Tablero de melamina decorativa de 18 mm para muebles, estanterías y proyectos a medida.",
        "long": "Tablero de melamina decorativa de 18 mm de espesor, con acabado resistente y fácil de limpiar. Disponible en varios colores y formatos según lote; consulta disponibilidad y corte a medida.",
        "bullets": [
            "Espesor de 18 mm para muebles y estanterías",
            "Acabado decorativo resistente y fácil de limpiar",
            "Varios colores y formatos según disponibilidad",
            "Precio de referencia por m²; consulta presentación por tablero",
        ],
        "specs": [
            ("Espesor", "18 mm"),
            ("Formato estándar", "2400 × 3050 mm (u otras variantes/lotes disponibles)"),
            ("Densidad", "680 kg/m³"),
            ("Color", "Según acabado: blanco, roble, grafito, gris perla, antracita, abedul"),
            ("Venta", "Precio de ejemplo por m²; presentación por tablero en Odoo"),
        ],
        "seo_title": "Tablero de Melamina 18 mm para Muebles y Proyectos | Infiniti Furniti",
        "seo_desc": "Tablero de melamina decorativa 18 mm en varios colores y formatos. Compra insumos para tus muebles y proyectos a medida.",
        "keywords": "tablero melamina, 18 mm, madera, muebles, insumos",
    },
]

PRODUCT_BODY_TEMPLATE = """
<div class="infiniti-product-description s_text_block">
  <p class="lead">%s</p>
  <p>%s</p>
  <h4 class="h5">Beneficios</h4>
  <ul>%s</ul>
  <h4 class="h5">Ficha técnica</h4>
  <table class="table table-sm"><tbody>%s</tbody></table>
  <div class="s_card card o_cc o_cc1 my-0 mt-4">
    <div class="card-body">
      <h4 class="h4">¿Buscas un mueble a medida?</h4>
      <p>Configura tu mueble en 3D con tus medidas, materiales y herrajes, y consulta el precio orientativo al instante.</p>
      <p class="mb-2"><a class="btn btn-primary" href="/configurador/">Configurar mi mueble</a>
         <a class="btn btn-outline-primary" href="/muebles-a-medida">Ver tipos de mueble</a>
         <a class="btn btn-outline-primary" href="/shop">Seguir comprando</a></p>
      <p class="mb-0 small">También puedes abrir directamente el configurador:
        <a href="/configurador/">Configurador 3D</a> o ver
        <a href="/muebles-a-medida">tipos de mueble a medida</a>.
      </p>
    </div>
  </div>
</div>
"""


def _render_product_html(product):
    bullets = "".join("<li>%s</li>" % item for item in product["bullets"])
    specs = "".join(
        '<tr><th class="w-50 fw-semibold">%s</th><td>%s</td></tr>' % (label, value)
        for label, value in product["specs"]
    )
    body = PRODUCT_BODY_TEMPLATE % (
        product["short"],
        product["long"],
        bullets,
        specs,
    )
    return body


def _generate_product_image(kind, color, label):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception:  # pragma: no cover
        return False
    width = height = 1024
    image = Image.new("RGB", (width, height), "#F6F3EE")
    draw = ImageDraw.Draw(image)
    draw.ellipse((120, 120, 904, 904), fill="#EFE8DF")
    try:
        font_title = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 44
        )
        font_small = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 30
        )
    except Exception:
        font_title = ImageFont.load_default()
        font_small = ImageFont.load_default()
    fill = color
    line = "#3A3440"
    stripe = "#FFFFFF"
    if kind in ("box", "box_lid"):
        draw.rounded_rectangle((280, 330, 744, 690), radius=26, fill=fill, outline=line, width=8)
        draw.rectangle((300, 350, 360, 670), fill=stripe)
        draw.rectangle((664, 350, 724, 670), fill=stripe)
        if kind == "box_lid":
            draw.rounded_rectangle((250, 280, 774, 360), radius=24, fill="#5B5560", outline=line, width=8)
            draw.ellipse((470, 300, 554, 384), fill="#C9B28A", outline=line, width=6)
        for x in range(400, 640, 42):
            draw.line((x, 360, x, 660), fill="#FFFFFF", width=10)
    elif kind == "basket":
        draw.rounded_rectangle((250, 360, 774, 700), radius=45, fill=fill, outline=line, width=8)
        for x in range(310, 740, 52):
            draw.line((x, 390, x, 670), fill="#6B5E4E", width=8)
        for y in range(420, 690, 56):
            draw.line((280, y, 744, y), fill="#6B5E4E", width=8)
        draw.arc((380, 260, 644, 440), 200, 340, fill=line, width=16)
    elif kind == "set":
        colors = ["#6B7280", "#D6C7B2", "#FFFFFF"]
        x0 = 190
        for index, box_color in enumerate(colors):
            x = x0 + index * 215
            draw.rounded_rectangle((x, 360, x + 190, 680), radius=18, fill=box_color, outline=line, width=7)
            draw.rectangle((x + 24, 390, x + 170, 416), fill="#8B7E70")
    elif kind == "organizer":
        draw.rounded_rectangle((220, 390, 804, 670), radius=24, fill=fill, outline=line, width=8)
        for x in (330, 440, 550, 660):
            draw.line((x, 400, x, 660), fill=line, width=8)
    elif kind == "slide":
        draw.rounded_rectangle((190, 470, 834, 540), radius=14, fill=fill, outline=line, width=7)
        draw.rounded_rectangle((250, 420, 774, 470), radius=12, fill="#C7CCD3", outline=line, width=7)
        draw.rounded_rectangle((310, 370, 714, 420), radius=12, fill="#E5E7EB", outline=line, width=7)
        for x in range(250, 790, 90):
            draw.ellipse((x, 488, x + 22, 510), fill=line)
    else:  # board
        draw.rounded_rectangle((220, 280, 804, 704), radius=18, fill=fill, outline=line, width=8)
        for offset in range(0, 380, 46):
            draw.arc((240, 300 + offset, 784, 420 + offset), 0, 180, fill="#B58B55", width=6)
        draw.rectangle((220, 280, 804, 340), fill="#C79D65", outline=line, width=6)
    # Etiqueta inferior legible sin depender de acentos en el nombre de archivo.
    label = label[:52]
    draw.rounded_rectangle((120, 820, 904, 940), radius=28, fill="#FFFFFF", outline="#E3D8CC", width=2)
    draw.text((160, 862), label, fill="#2F2933", font=font_title if len(label) <= 26 else font_small)
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue())


def _find_or_create_page(env, website, seed):
    Page = env["website.page"].sudo()
    View = env["ir.ui.view"].sudo()
    arch = seed["arch"]()
    page = Page.search(
        [("view_id.key", "=", seed["key"]), ("website_id", "=", website.id)], limit=1
    )
    if not page and seed["url"] == "/":
        page = Page.search([("url", "=", "/"), ("website_id", "=", website.id)], limit=1)
    if not page:
        view = View.create(
            {
                "name": seed["name"],
                "key": seed["key"],
                "type": "qweb",
                "website_id": website.id,
                "arch": arch,
            }
        )
        page = Page.create(
            {
                "name": seed["name"],
                "url": seed["url"],
                "view_id": view.id,
                "website_id": website.id,
                "is_published": True,
                "website_indexed": True,
                "website_meta_title": seed.get("meta_title"),
                "website_meta_description": seed.get("meta_description"),
            }
        )
        return page, True
    # Actualiza solo páginas sembradas por el addon (marcador presente) para no
    # pisar ediciones realizadas desde el editor web de Odoo. La portada por
    # defecto de Odoo 19 (vacía) se sustituye por la portada sembrada.
    view = page.view_id
    arch_db = view.arch or "" if view else ""
    is_default_home = (
        seed["url"] == "/"
        and SEED_MARKER not in arch_db
        and len(arch_db.strip()) < 1000
        and "oe_structure oe_empty" in arch_db
    )
    if not view or (SEED_MARKER not in arch_db and not is_default_home):
        return page, False
    vals = {}
    if view.arch != arch:
        vals["arch"] = arch
    if view.name != seed["name"]:
        vals["name"] = seed["name"]
    if vals:
        view.write(vals)
    page_vals = {}
    if page.name != seed["name"]:
        page_vals["name"] = seed["name"]
    if page.url != seed["url"]:
        page_vals["url"] = seed["url"]
    if not page.is_published:
        page_vals["is_published"] = True
    if page.website_meta_title != seed.get("meta_title"):
        page_vals["website_meta_title"] = seed.get("meta_title")
    if page.website_meta_description != seed.get("meta_description"):
        page_vals["website_meta_description"] = seed.get("meta_description")
    if page_vals:
        page.write(page_vals)
    return page, False


def _ensure_menu(env, website, name, url, sequence, page, highlight=False):
    Menu = env["website.menu"].sudo()
    root = website.menu_id
    if not root:
        root = Menu.search([("website_id", "=", website.id), ("parent_id", "=", False)], limit=1)
    if not root:
        root = Menu.create(
            {
                "name": "Top Menu for Website %s" % website.id,
                "url": "#",
                "sequence": 0,
                "website_id": website.id,
            }
        )
        website.write({"menu_id": root.id})
    aliases = {
        "/": ["/", "/inicio"],
        "/fabrica": ["/fabrica", "/fábrica"],
        "/muebles-a-medida": ["/muebles-a-medida"],
        "/shop": ["/shop", "/tienda"],
        "/guias": ["/guias", "/guías"],
        "/contacto": ["/contacto", "/contactus"],
        "/configurador/": ["/configurador/", "/configurador", "/configurator"],
    }
    domain = [("parent_id", "=", root.id), ("website_id", "=", website.id)]
    menu = Menu.search(domain + [("url", "in", aliases.get(url, [url]))], limit=1)
    if not menu:
        menu = Menu.search(domain + [("name", "=", name)], limit=1)
    if not menu and url == "/shop":
        menu = Menu.search(domain + [("name", "=", "Shop")], limit=1)
    if not menu and url == "/contacto":
        menu = Menu.search(domain + [("url", "=", "/contactus")], limit=1)
    vals = {
        "name": name,
        "url": url,
        "sequence": sequence,
        "website_id": website.id,
        "parent_id": root.id,
        "page_id": page.id if page else False,
    }
    if menu:
        menu.write(vals)
        return menu
    return Menu.create(vals)


def _ensure_website_pages(env, website):
    pages_by_key = {}
    created = 0
    for seed in PAGE_SEEDS:
        page, was_created = _find_or_create_page(env, website, seed)
        pages_by_key[seed["key"]] = page
        if was_created:
            created += 1
    for name, url, sequence, page_key, _highlight in MENU_SEEDS:
        _ensure_menu(
            env,
            website,
            name,
            url,
            sequence,
            pages_by_key.get(page_key) if page_key else None,
        )
    return created, pages_by_key


def _ensure_categories(env, website):
    Category = env["product.public.category"].sudo()
    categories = {}
    for seed in CATEGORY_SEEDS:
        category = Category.search(
            [
                ("name", "=", seed["name"]),
                "|",
                ("website_id", "=", website.id),
                ("website_id", "=", False),
            ],
            limit=1,
        )
        vals = {
            "name": seed["name"],
            "sequence": seed["sequence"],
            "website_id": website.id,
            "website_description": seed["website_description"],
            "show_category_description": True,
            "website_meta_title": "%s | Infiniti Furniti" % seed["name"],
            "website_meta_description": "Compra %s en línea en Infiniti Furniti." % seed["name"].lower(),
        }
        if not category:
            category = Category.create(vals)
        else:
            # Solo actualiza el contenido de ejemplo si la descripción sigue vacía
            # o fue sembrada por el addon; conserva ediciones del negocio.
            current = category.website_description or ""
            if not current or "configurador" in current.lower() or "muebles a medida" in current.lower():
                category.write(
                    {
                        "sequence": seed["sequence"],
                        "website_description": seed["website_description"],
                        "show_category_description": True,
                    }
                )
        categories[seed["name"]] = category
    return categories


def _ensure_products(env, website, categories):
    Template = env["product.template"].sudo()
    products = {}
    tax = env.company.account_sale_tax_id
    warehouse = (
        env["stock.warehouse"].sudo().search([], limit=1)
        if "stock.warehouse" in env
        else False
    )
    stock_location = warehouse.lot_stock_id if warehouse else False
    for seed in PRODUCT_SEEDS:
        product = Template.with_context(active_test=False).search(
            [("default_code", "=", seed["sku"])], limit=1
        )
        description_html = _render_product_html(seed)
        vals = {
            "name": seed["name"],
            "default_code": seed["sku"],
            "type": "consu",
            "is_storable": True,
            "sale_ok": True,
            "purchase_ok": True,
            "list_price": seed["price"],
            "description_sale": seed["short"],
            "description_ecommerce": seed["short"],
            "website_description": description_html,
            "description": SEED_INTERNAL_NOTE,
            "public_categ_ids": [(6, 0, [categories[seed["category"]].id])],
            "is_published": True,
            "website_id": website.id,
            "website_sequence": seed["sequence"],
            "website_meta_title": seed["seo_title"],
            "website_meta_description": seed["seo_desc"],
            "website_meta_keywords": seed["keywords"],
        }
        if tax:
            vals["taxes_id"] = [(6, 0, tax.ids)]
        if not product:
            vals["image_1920"] = _generate_product_image(
                seed["image_kind"], seed["image_color"], seed["name"]
            )
            product = Template.create(vals)
            variant = product.product_variant_id
            if variant and stock_location:
                try:
                    env["stock.quant"].sudo()._update_available_quantity(
                        variant, stock_location, 25.0
                    )
                except Exception:
                    _logger.warning("No se pudo sembrar stock de ejemplo para %s", seed["sku"])
        else:
            # Actualiza textos, SEO y publicación sin pisar precio, nombre ni
            # existencias que el negocio haya podido ajustar tras la semilla.
            update_vals = {
                "description_sale": seed["short"],
                "description_ecommerce": seed["short"],
                "website_description": description_html,
                "public_categ_ids": [(6, 0, [categories[seed["category"]].id])],
                "is_published": True,
                "website_id": website.id,
                "website_meta_title": seed["seo_title"],
                "website_meta_description": seed["seo_desc"],
                "website_meta_keywords": seed["keywords"],
            }
            if not product.image_1920:
                update_vals["image_1920"] = _generate_product_image(
                    seed["image_kind"], seed["image_color"], seed["name"]
                )
            product.with_context(infiniti_website_seed=True).write(update_vals)
        products[seed["sku"]] = product
    return products


def _archetype_category(env, website):
    """Categoría pública de tienda para los arquetipos configurables."""
    Category = env["product.public.category"].sudo()
    category = Category.search(
        [
            ("name", "=", "Muebles a medida"),
            "|",
            ("website_id", "=", website.id if website else False),
            ("website_id", "=", False),
        ],
        limit=1,
    )
    if category:
        return category
    return Category.create(
        {
            "name": "Muebles a medida",
            "sequence": 5,
            "website_id": website.id if website else False,
            "website_description": (
                "<p>Arquetipos de muebles a medida publicados como productos "
                "configurables: elige tu punto de partida y personaliza medidas, "
                "respaldo, materiales y herrajes en 3D.</p>"
            ),
            "show_category_description": True,
            "website_meta_title": "Muebles a medida | Infiniti Furniti",
            "website_meta_description": (
                "Elige el tipo de mueble a medida que necesitas y configúralo a tu gusto en 3D."
            ),
        }
    )


def _archetype_product_html(archetype):
    description = archetype.description or (
        "Mueble configurable a medida: ajusta medidas, respaldo, materiales y herrajes."
    )
    back_panel = (
        "Incluye respaldo trasero configurable (material, color y espesor)."
        if getattr(archetype, "back_panel_required", False)
        else "Respaldo trasero opcional configurable (material, color y espesor)."
    )
    return """
<div class="infiniti-product-description s_text_block">
  <p class="lead">%s</p>
  <p>Producto configurable: elige este arquetipo como punto de partida, parametriza medidas, interior y respaldo, selecciona materiales y herrajes, y revisa el precio orientativo en 3D antes de añadirlo al carrito.</p>
  <div class="s_features o_cc o_cc1 o_colored_level p-4 rounded">
    <h4 class="h5 mb-3">Qué puedes personalizar</h4>
    <ul class="mb-0">
      <li>Medidas, alturas, maletero superior, repisas y cajones.</li>
      <li>Divisiones verticales en cada división horizontal.</li>
      <li>Tablero principal, tablero secundario y herrajes del catálogo.</li>
      <li>%s</li>
    </ul>
  </div>
</div>
""" % (
        description,
        back_panel,
    )


def hide_legacy_archetype_product(env, archetype):
    """Los arquetipos ya no se publican como producto; el producto es el tipo."""
    product = getattr(archetype, "website_product_id", False)
    if product and (product.is_published or product.active):
        product.write({"is_published": False})
    return True


def sync_archetype_product(env, archetype, website=None):
    """Compatibilidad: oculta el producto de arquetipo y sincroniza su tipo."""
    hide_legacy_archetype_product(env, archetype)
    if getattr(archetype, "furniture_type_id", False):
        sync_furniture_type_product(env, archetype.furniture_type_id, website=website)
    return None


def _visible_archetypes_for_type(furniture_type):
    return furniture_type.archetype_ids.filtered(
        lambda arch: arch.active and arch.customer_visible
    )


def _furniture_type_product_html(furniture_type, visible_archetypes):
    description = (
        furniture_type.long_description
        or furniture_type.description
        or "Mueble configurable a medida: ajusta medidas, materiales, herrajes y acabados."
    )
    configurator_cta = ""
    if visible_archetypes:
        configurator_cta = (
            '<p class="mb-2"><a class="btn btn-primary" href="/configurador/?tipo=%s">'
            "Personalizar este tipo de mueble</a></p>" % furniture_type.code
        )
    else:
        configurator_cta = (
            '<p class="mb-2"><a class="btn btn-outline-primary" href="/contacto">'
            "Consultar disponibilidad</a></p>"
        )
    return """
<div class="infiniti-product-description s_text_block">
  <p class="lead">%s</p>
  <p>Producto configurable: elige este tipo de mueble y personaliza medidas, interior, materiales, herrajes, luces y respaldo en el configurador 3D antes de añadirlo al carrito.</p>
  <div class="s_features o_cc o_cc1 o_colored_level p-4 rounded">
    <h4 class="h5 mb-3">Qué puedes personalizar</h4>
    <ul class="mb-0">
      <li>Medidas, alturas, distribución interior, cajones y puertas.</li>
      <li>Tableros, respaldo, cantos y herrajes del catálogo.</li>
      <li>Opciones del tipo como espejo, pasacables o luces LED cuando aplique.</li>
    </ul>
  </div>
  <div class="mt-3">%s</div>
</div>
""" % (
        description,
        configurator_cta,
    )


def sync_furniture_type_product(env, furniture_type, website=None):
    """Crea/actualiza el producto de tienda que representa un tipo de mueble visible."""
    if not furniture_type or "product.template" not in env:
        return None
    website = website or env["website"].sudo().search([], order="id", limit=1)
    if not website:
        return None
    Template = env["product.template"].sudo().with_context(active_test=False)
    sku = "INF-TYPE-%s" % furniture_type.code.upper()
    product = (
        furniture_type.website_product_id
        if getattr(furniture_type, "website_product_id", False)
        else Template.browse()
    )
    if not product:
        product = Template.search([("default_code", "=", sku)], limit=1)
    visible_archetypes = _visible_archetypes_for_type(furniture_type)
    has_configurator = bool(visible_archetypes)
    category = _archetype_category(env, website)
    html = _furniture_type_product_html(furniture_type, visible_archetypes)
    is_active = bool(furniture_type.active and furniture_type.customer_visible)
    price = float(getattr(furniture_type, "website_price", 0.0) or 0.0)
    short_description = (
        furniture_type.description
        or "Mueble configurable a medida: elige el tipo y personaliza medidas y acabados."
    )
    base_vals = {
        "name": "%s a medida" % furniture_type.name,
        "default_code": sku,
        "description_sale": short_description,
        "description_ecommerce": short_description,
        "website_description": html,
        "website_meta_title": "%s a medida | Infiniti Furniti" % furniture_type.name,
        "website_meta_description": short_description,
        "website_meta_keywords": "mueble a medida, configurador, %s" % furniture_type.code,
        "public_categ_ids": [(6, 0, category.ids)],
        "website_id": website.id,
        "website_sequence": furniture_type.sequence,
        "is_published": is_active,
    }
    if product:
        update_vals = dict(base_vals)
        if not product.description:
            update_vals["description"] = SEED_INTERNAL_NOTE
        image = False
        for archetype in visible_archetypes:
            if archetype.reference_image:
                image = archetype.reference_image
                break
        if image:
            update_vals["image_1920"] = image
        elif not product.image_1920:
            update_vals["image_1920"] = _generate_product_image(
                "board", "#B88A5A", "%s a medida" % furniture_type.name
            )
        if price > 0:
            update_vals["list_price"] = price
        product.write(update_vals)
    else:
        if not is_active:
            return None
        tax = env.company.account_sale_tax_id
        vals = dict(base_vals)
        vals.update(
            {
                "type": "service",
                "sale_ok": True,
                "purchase_ok": False,
                "list_price": price,
                "website_sequence": furniture_type.sequence,
                "description": SEED_INTERNAL_NOTE,
            }
        )
        if tax:
            vals["taxes_id"] = [(6, 0, tax.ids)]
        vals["image_1920"] = _generate_product_image(
            "board", "#B88A5A", "%s a medida" % furniture_type.name
        )
        product = Template.create(vals)
    if getattr(furniture_type, "website_product_id", False) and furniture_type.website_product_id.id == product.id:
        return product
    furniture_type.with_context(infiniti_skip_furniture_type_product_sync=True).write(
        {"website_product_id": product.id}
    )
    return product


def _ensure_furniture_type_products(env, website):
    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    products = []
    for furniture_type in Type.search([], order="sequence, id"):
        product = sync_furniture_type_product(env, furniture_type, website=website)
        if product:
            products.append(product)
    # Ocultar productos legados de arquetipo (INF-ARCH-*)
    Template = env["product.template"].sudo().with_context(active_test=False)
    legacy = Template.search([("default_code", "=like", "INF-ARCH-%")])
    if legacy:
        legacy.write({"is_published": False})
    return len(products)


def ensure_website_content(env):
    """Crea/actualiza el contenido web de fábrica, configurador y tienda."""
    if "website" not in env or "product.template" not in env:
        return {"pages": 0, "products": 0}
    website = env["website"].sudo().search([], order="id", limit=1)
    if not website:
        _logger.warning("No hay Website en Odoo; se omite el contenido web de ejemplo")
        return {"pages": 0, "products": 0}
    pages_created, _pages = _ensure_website_pages(env, website)
    categories = _ensure_categories(env, website)
    products = _ensure_products(env, website, categories)
    type_products = _ensure_furniture_type_products(env, website)
    return {
        "pages": pages_created,
        "products": len(products),
        "type_products": type_products,
        "website": website.id,
    }
