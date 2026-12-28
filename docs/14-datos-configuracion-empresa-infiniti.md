# 14 — Datos para configurar Odoo de Infiniti Furniti

> **Cómo usar este documento:** completa los campos entre corchetes (`[ ... ]`) o marca las casillas. Los datos marcados con **(requerido)** son necesarios para operar en producción; el resto se puede definir más adelante. Cuando termines, guarda el archivo o envíalo de vuelta para cargar la configuración en Odoo.

## A. Datos ya cargados en el entorno

| Dato | Valor actual | Estado |
| --- | --- | --- |
| Nombre comercial | Infiniti Furniti | Cargado en empresa y Website |
| Logo | `docs/logo/logo.png` (copia en `docs/logos/logo.PNG`) | Cargado en Website y empresa |
| Color primario / botones | `#126080` (Azul profundo) | Cargado en tema Odoo |
| Color de marca / acento | `#2FA7D8` (Azul Infiniti) | Cargado en tema Odoo |
| Fondo suave / secciones | `#EAF7FC` (Azul hielo) | Cargado en tema Odoo |
| Texto principal | `#304852` (Pizarra) | Cargado en tema Odoo |
| Superficie / tarjetas | `#FFFFFF` / borde `#DCE5E9` | Cargado en tema Odoo |
| Fondo general | `#F7F9FA` (Blanco cálido) | Cargado en tema Odoo |
| Colores semánticos | Éxito `#207A57` · Aviso `#9A6500` · Error `#B42332` · Info `#126080` | Cargado en tema Odoo |
| Tipografías | Títulos **Manrope**, texto **Inter** | Cargado en tema Odoo |
| Instancia WhatsApp (Evolution API) | `Infiniti` · número `593963777289` | Conectada en el VPS |
| WhatsApp para avisos internos | `593963777289` | Cargado en Ajustes del configurador |
| URL del configurador | `https://taller.adtr3s.tech/configurador/` | Publicada |
| Webhook de ubicación | `https://taller.adtr3s.tech/evolution/webhook/<token>` | Configurado en Evolution API |
| Moneda base actual | USD (configurable) | Por confirmar si facturas en otra moneda |
| Impuesto actual del catálogo | 15 % (impuesto por defecto de Odoo) | Por confirmar según tu régimen fiscal |
| Correo saliente SMTP | `smtp.hostinger.com:587` STARTTLS estricto · cuenta `contacto@adtr3s.tech` | Configurado en Odoo; contraseña guardada solo en Odoo |
| Correo de empresa / resumen diario | `contacto@adtr3s.tech` | Configurado y probado con envío real |

---

## B. Identidad legal y fiscal de la empresa (requerido)

| Campo | Respuesta | Dónde se usa |
| --- | --- | --- |
| Razón social exacta | `[ ... ]` | Facturas, contratos, documentos legales |
| Nombre comercial | `[ Infiniti Furniti ]` | Web, correos, documentos (confirmar si cambia) |
| RUC / RIF / NIT / Cédula | `[ ... ]` | Facturación y documentos tributarios |
| Régimen tributario / tipo de contribuyente | `[ ... ]` | Impuestos y facturación |
| País | `[ ... ]` | Dirección, moneda, impuestos |
| Provincia / Estado / Ciudad | `[ ... ]` | Dirección fiscal y entregas |
| Dirección matriz (calle, número, sector) | `[ ... ]` | Facturación, web, documentos |
| Código postal / referencia | `[ ... ]` | Facturación y envíos |
| Teléfono fijo / celular de la empresa | `[ ... ]` | Web, documentos, notificaciones |
| WhatsApp comercial (público) | `[ ... ]` | Web y atención al cliente |
| Correo principal de la empresa | `[ ... ]` | Notificaciones, facturación, web |
| Correo de facturación / contabilidad | `[ ... ]` | Facturación electrónica / contabilidad |
| Representante legal (nombre y documento) | `[ ... ]` | Contratos y facturación |
| Persona de contacto / administrador Odoo | `[ ... ]` | Usuarios y accesos |
| Sitio web actual (si existe) | `[ https://taller.adtr3s.tech ]` | Dominio y configuración web |
| Redes sociales (Instagram, Facebook, TikTok, etc.) | `[ ... ]` | Pie de página y contacto |

### B.1 Facturación electrónica / impuestos (si aplica)

| Campo | Respuesta |
| --- | --- |
| ¿Facturas electrónicas? (Sí/No) | `[ ] Sí  [ ] No` |
| Proveedor / sistema de facturación electrónica | `[ ... ]` |
| Ambiente (pruebas / producción) | `[ ... ]` |
| Resolución / autorización / certificado | `[ ... ]` |
| IVA / impuesto principal y tarifa | `[ ... ] %` |
| ¿Precios de la tienda incluyen impuesto? | `[ ] Sí  [ ] No` |
| Retenciones aplicables | `[ ... ]` |
| Moneda de facturación | `[ USD / EUR / otra ]` |
| Método de numeración de facturas/pedidos | `[ ... ]` |

---

## C. Configuración general de Odoo

| Campo | Respuesta | Valor actual / nota |
| --- | --- | --- |
| Idioma principal de Odoo y del sitio web | `[ ... ]` | Español (actual) |
| Zona horaria | `[ ... ]` | `[ ... ]` (VPS en UTC) |
| Moneda de la empresa | `[ ... ]` | USD actual |
| Formato de fecha / números | `[ ... ]` | Por defecto `es_ES` / Odoo |
| Nombre del administrador Odoo | `[ ... ]` | `admin` actual |
| Correo del administrador | `[ ... ]` | Pendiente en producción |
| Dominio definitivo de la tienda | `[ ... ]` | `taller.adtr3s.tech` actual |
| ¿Múltiples empresas o sucursales? | `[ ] No  [ ] Sí: ... ]` | Una empresa actual |
| ¿Múltiples almacenes? | `[ ] No  [ ] Sí: ... ]` | Un almacén actual |
| Respaldo / frecuencia de copias | `[ ... ]` | Por definir |

---

## D. Marca, sitio web y contenido

| Campo | Respuesta | Nota |
| --- | --- | --- |
| ¿Apruebas la paleta y tipografías de `DESIGN.md`? | `[ ] Sí  [ ] Ajustar: ... ]` | Ya aplicadas al tema |
| Logo para cabecera / documentos | `docs/logo/logo.png` | Ya cargado |
| ¿Necesitas versión monocromática o favicon adicional? | `[ ... ]` | Opcional |
| Dirección del taller / showroom | `[ ... ]` | Contacto y mapa |
| Horario de atención | `[ ... ]` | Web y correos |
| Correo del formulario de contacto | `[ ... ]` | Formulario web |
| Textos legales: política de privacidad | `[ A revisar / proveer texto ]` | Página actual de ejemplo |
| Textos legales: términos y condiciones | `[ A revisar / proveer texto ]` | Página actual de ejemplo |
| Política de envíos y devoluciones | `[ ... ]` | Página actual de ejemplo |
| Política de garantía | `[ ... ]` | Página actual de ejemplo |
| ¿WhatsApp público para pedidos/presupuestos? | `[ ... ]` | Web y CTA |
| Mapa / coordenadas del taller | `[ latitud, longitud o enlace ]` | Web |
| Redes sociales y enlaces | `[ ... ]` | Pie de página |

---

## E. Catálogo de muebles y tienda

| Campo | Respuesta | Nota |
| --- | --- | --- |
| Tipos de mueble visibles en la web | `[ ] Organizador  [ ] Closet  [ ] Velador  [ ] Cómoda  [ ] Zapatera  [ ] Escritorio  [ ] Peinadora  [ ] Esquinero  [ ] Bajo escalera  [ ] Banco` | Los 10 tipos están activos |
| ¿Todos los arquetipos actuales se mantienen? | `[ ] Sí  [ ] Ajustar: ... ]` | Se administran en **Configurador → Arquetipos** |
| Materiales y precios por m² | `[ Confirmar / actualizar tabla ]` | Catálogo actual de 7 materiales |
| Tableros y lotes disponibles | `[ Confirmar / actualizar ]` | 15 variantes actuales |
| Cantos y precios por metro | `[ Confirmar / actualizar ]` | 3 cantos actuales |
| Herrajes y precios | `[ Confirmar / actualizar ]` | Incluye kit LED `led-light-kit` |
| ¿Activar luces LED en todos los tipos aplicables? | `[ ] Sí  [ ] No` | Activo en Organizador, Closet, Velador, Cómoda, Peinadora |
| Productos de tienda / insumos y accesorios | `[ ... ]` | 8 productos de ejemplo actuales |
| Categorías de tienda | `[ ... ]` | 5 categorías actuales |
| Fotos/imágenes de productos | `[ ... ]` | Se pueden subir desde Odoo |
| Stock inicial y política de inventario | `[ ... ]` | 25 ud en productos de ejemplo |
| ¿Ventas solo a consumidor final o también a empresas? | `[ ... ]` | Precios y listas de precios |

---

## F. Precios, costos y producción

| Campo | Respuesta | Valor actual |
| --- | --- | --- |
| Margen de utilidad (%) | `[ ... ]` | 30 % |
| Fee fijo de fabricación global | `[ ] Desactivado  [ ] Activado: [ ... ] USD` | Desactivado (0) |
| Sueldo mensual base de referencia | `[ ... ]` | 620 USD |
| Horas laborables al mes | `[ ... ]` | 160 h |
| Tarifa horaria derivada | `[ ... ]` | 3.875 USD/h |
| Modo de costo de tableros | `[ ] Área usada (recomendado)  [ ] Otro: ...` | Área usada |
| Valoración de retazos (%) | `[ ... ]` | 100 % |
| Merma de canto (%) | `[ ... ]` | 5 % |
| Regla de redondeo de precios | `[ ... ]` | Centavos |
| Centros de trabajo / tarifas por hora | `[ ... ]` | 6 centros semilla |
| Duración de ensamblaje / acabados | `[ ... ]` | 45 min / 30 min |
| Operarios y roles | `[ ... ]` | Por crear en Odoo |
| Tiempo estándar de fabricación | `[ ... ]` | Por definir |
| Capacidad de producción diaria / semanal | `[ ... ]` | Por definir |

---

## G. Entregas, ubicación y agenda

| Campo | Respuesta | Nota |
| --- | --- | --- |
| Zonas de cobertura de entrega | `[ ... ]` | Por definir |
| Costo de transporte local / nacional | `[ ... ]` | Por definir |
| ¿Ofreces instalación o montaje? | `[ ] Sí  [ ] No  [ ] Opcional` | Texto web y proceso |
| Días y horarios de entrega | `[ ... ]` | Se usa al agendar en **Configurador → Entregas** |
| Dirección de retiro en taller (si aplica) | `[ ... ]` | Cliente que retira |
| Transportistas / mensajeros | `[ ... ]` | Por definir |
| ¿Solicitar ubicación por WhatsApp al confirmar/terminar fabricación? | `[ ] Manual  [ ] Automático` | Hoy se solicita con el botón del pedido |
| WhatsApp para avisos internos de nuevos pedidos | `[ 593963777289 ]` | Confirmar o cambiar |
| ¿Notificar al cliente cuando se agenda la entrega? | `[ ] Sí  [ ] No` | Función opcional futura |

---

## H. Correo saliente y notificaciones

| Campo | Respuesta | Nota |
| --- | --- | --- |
| Servidor SMTP (host) | `smtp.hostinger.com` | Configurado en Odoo |
| Puerto / cifrado (SSL/TLS) | `587` · STARTTLS con validación de certificado | Configurado (465 no disponible desde el VPS) |
| Usuario SMTP | `contacto@adtr3s.tech` | Configurado en Odoo (`ir.mail_server`) |
| Contraseña / app password SMTP | `[ configurada en Odoo ]` | No se documenta ni versiona en el repositorio |
| Correo remitente (`From`) | `Infiniti Furniti <contacto@adtr3s.tech>` | Configurado y verificado con prueba de recepción |
| Correos destinatarios del resumen diario | `contacto@adtr3s.tech` | Toma el correo de la empresa; se puede cambiar en Ajustes |
| ¿Resumen diario por WhatsApp? | `[ ] Sí  [ ] No` | Activo; destinatario actual `593963777289` |
| Hora preferida del resumen diario | `[ ... ]` | El cron corre cada 24 h |
| Plantillas de mensajes a personalizar | `[ ... ]` | 8 plantillas disponibles |
| ¿Mantener automatización de n8n / Telegram? | `[ ] Sí  [ ] No` | El webhook de Odoo reenvía a n8n |

---

## I. Usuarios, permisos y seguridad

| Usuario | Nombre / correo | Rol | Notas |
| --- | --- | --- | --- |
| `[ ... ]` | `[ ... ]` | Administrador | |
| `[ ... ]` | `[ ... ]` | Ventas | |
| `[ ... ]` | `[ ... ]` | Producción / Responsable de producción | |
| `[ ... ]` | `[ ... ]` | Operario de taller | |
| `[ ... ]` | `[ ... ]` | Facturación / contabilidad | |

- ¿Se requiere autenticación de dos factores? `[ ] Sí  [ ] No`
- ¿Se requiere restringir acceso por IP o VPN? `[ ... ]`
- ¿Se requiere integración con pasarela de pagos? `[ ] Sí, cuál: ...  [ ] No`

---

## J. Lista mínima para salir a producción (requerido)

Marca los datos que ya tienes listos:

- [ ] Razón social y RUC/RIF/NIT
- [ ] Dirección fiscal y dirección del taller/showroom
- [ ] Teléfono/WhatsApp comercial y correo principal
- [ ] Impuesto a aplicar y moneda de facturación
- [ ] SMTP y correo destinatario del resumen diario
- [ ] Datos bancarios / métodos de pago
- [ ] Políticas legales revisadas (privacidad, términos, envíos, garantía)
- [ ] Precios y materiales confirmados
- [ ] Horario y zonas de entrega
- [ ] Usuarios y permisos definidos

## K. Notas adicionales / cambios solicitados

`[ ... ]`
