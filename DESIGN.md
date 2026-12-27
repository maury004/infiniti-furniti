# Manual de identidad visual | Infiniti Furniti

> Versión 1.0 · Guía de marca y sistema de diseño digital
>
> **Referencia:** logotipo proporcionado por el propietario. Los códigos de color son aproximaciones visuales de la imagen rasterizada y deben validarse frente al archivo vectorial original antes de imprimir.

## 1. Concepto de marca

**Marca:** Infiniti Furniti  
**Sector:** muebles a medida, insumos y accesorios.  
**Personalidad propuesta:** contemporánea, precisa, accesible, funcional y confiable.  
**Dirección creativa:** diseño limpio, superficies claras, detalles azules y fotografía de muebles como protagonista.

### Lectura del símbolo

El isotipo presenta dos curvas enlazadas que evocan continuidad y conexión. La forma redondeada sugiere flexibilidad y el remate gris aporta contraste. Esta es una interpretación de diseño, no una definición oficial del significado del logo.

## 2. Paleta cromática

### 2.1 Colores primarios

| Token | Nombre | HEX | RGB | Uso recomendado |
|---|---|---|---|---|
| `brand-primary` | Azul Infiniti | `#2FA7D8` | `47, 167, 216` | Identidad, iconografía, enlaces destacados |
| `brand-secondary` | Azul cielo | `#35A9DC` | `53, 169, 220` | Gradientes sutiles, acentos y gráficos |
| `brand-slate` | Gris azulado | `#708D99` | `112, 141, 153` | Detalles del isotipo, elementos de apoyo |

**Nota:** los dos azules son deliberadamente cercanos porque el logotipo parece utilizar una familia cromática casi uniforme. Para aplicaciones digitales, se recomienda usar un único azul principal y reservar el segundo para variaciones discretas.

### 2.2 Colores secundarios y neutros propuestos

| Token | Nombre | HEX | Uso recomendado |
|---|---|---|---|
| `blue-deep` | Azul profundo | `#126080` | Botones primarios, enlaces accesibles y estados activos |
| `blue-pale` | Azul hielo | `#EAF7FC` | Fondos de secciones y etiquetas |
| `slate-dark` | Pizarra | `#304852` | Títulos y texto de alto contraste |
| `slate-mid` | Gris medio | `#61717A` | Texto secundario |
| `surface` | Blanco | `#FFFFFF` | Superficies principales |
| `canvas` | Blanco cálido | `#F7F9FA` | Fondo general |
| `border` | Gris línea | `#DCE5E9` | Separadores y bordes |
| `wood-accent` | Arena natural | `#D9B995` | Acentos editoriales relacionados con mobiliario |

El tono arena es **complementario y opcional**: no debe sustituir al azul corporativo.

### 2.3 Proporción de uso sugerida

- 70 % superficies blancas y neutras.
- 20 % azul corporativo y sus variantes suaves.
- 10 % gris azulado y acentos puntuales.

Estas proporciones son orientativas, no una restricción matemática.

### 2.4 Colores semánticos para interfaces

| Estado | HEX | Uso |
|---|---|---|
| Éxito | `#207A57` | Confirmaciones |
| Aviso | `#9A6500` | Advertencias |
| Error | `#B42332` | Errores y validaciones |
| Información | `#126080` | Mensajes informativos |

No transmitir estados únicamente mediante color: acompañar con texto o iconos.

## 3. Logotipo

### Versiones autorizadas recomendadas

1. **Principal:** símbolo original azul y gris sobre blanco.
2. **Monocromática oscura:** una tinta azul profundo sobre fondo claro, tras disponer de vector aprobado.
3. **Monocromática clara:** blanco sobre fondo azul profundo, tras disponer de vector aprobado.

No recolorear arbitrariamente el archivo rasterizado original. Preparar las variantes desde el vector maestro.

### Área de seguridad

Reservar alrededor del isotipo un margen libre mínimo equivalente al **25 % de su altura** en cada lado, como norma inicial de aplicación.

### Tamaño mínimo recomendado

- Digital: **32 px** de altura para el isotipo aislado.
- Impresión: **10 mm** de altura, sujeto a prueba de legibilidad.

### Usos incorrectos

- No estirar ni comprimir.
- No rotar ni alterar la relación entre sus curvas.
- No añadir sombras, biseles ni contornos decorativos.
- No colocar sobre fondos complejos que reduzcan su legibilidad.
- No sustituir los colores corporativos sin una versión aprobada.

## 4. Tipografía

**Familia recomendada:** `Manrope` para títulos y `Inter` para texto e interfaces; alternativas locales: `Arial`, `sans-serif`.

| Nivel | Tamaño escritorio | Tamaño móvil | Peso | Interlineado |
|---|---|---|---|---|
| H1 | 48 px | 34 px | 700 | 1.15 |
| H2 | 36 px | 28 px | 700 | 1.2 |
| H3 | 26 px | 22 px | 600 | 1.25 |
| Cuerpo | 16 px | 16 px | 400 | 1.6 |
| Texto auxiliar | 14 px | 14 px | 400 | 1.5 |
| Botón | 15 px | 15 px | 600 | 1.2 |

Preferir títulos cortos, lenguaje directo y alineación izquierda. Evitar bloques extensos en mayúsculas.

## 5. Sistema de diseño digital

### 5.1 Retícula y espaciado

- Base de espaciado: **8 px**.
- Escala: `4, 8, 12, 16, 24, 32, 48, 64, 96 px`.
- Ancho máximo de contenido: **1200 px**.
- Padding horizontal: **20 px** móvil, **32 px** tableta, **48 px** escritorio.
- Tarjetas: radio **16 px**; botones y campos: radio **10 px**.

### 5.2 Botones

- **Primario:** fondo `#126080`, texto blanco, foco visible.
- **Secundario:** fondo blanco, borde `#126080`, texto `#126080`.
- **Terciario:** texto `#126080`, sin fondo, subrayado en enlaces.
- Altura táctil recomendada: al menos **44 px**.
- Estados: normal, hover, focus-visible, disabled y loading.

El azul original `#2FA7D8` se reserva preferentemente para superficies grandes, iconos y acentos: no usarlo como fondo de botones con texto blanco pequeño sin comprobar contraste.

### 5.3 Tarjetas y formularios

- Tarjetas blancas sobre `#F7F9FA`, borde `#DCE5E9` y sombra muy suave.
- Fotografías con luz natural, fondos ordenados y muebles reales.
- Etiquetas de formulario siempre visibles; no depender del placeholder.
- Errores junto al campo y explicados por escrito.

### 5.4 Iconografía y fotografía

- Iconos de trazo uniforme, esquinas redondeadas y geometría simple.
- Evitar mezclar estilos de iconos 3D, sólidos y lineales.
- Mostrar materiales, texturas, ensamblajes, detalles y muebles instalados.
- Preferir composiciones limpias, con proporciones realistas y buena iluminación.

## 6. Variables CSS listas para implementar

```css
:root {
  --brand-primary: #2FA7D8;
  --brand-secondary: #35A9DC;
  --brand-slate: #708D99;
  --blue-deep: #126080;
  --blue-pale: #EAF7FC;
  --slate-dark: #304852;
  --slate-mid: #61717A;
  --surface: #FFFFFF;
  --canvas: #F7F9FA;
  --border: #DCE5E9;
  --wood-accent: #D9B995;
  --success: #207A57;
  --warning: #9A6500;
  --error: #B42332;
  --info: #126080;

  --font-heading: 'Manrope', Arial, sans-serif;
  --font-body: 'Inter', Arial, sans-serif;
  --radius-control: 10px;
  --radius-card: 16px;
  --container-max: 1200px;
  --focus-ring: 0 0 0 3px #B6E7F7;
}

body {
  color: var(--slate-dark);
  background: var(--canvas);
  font-family: var(--font-body);
}

.btn-primary {
  background: var(--blue-deep);
  color: #fff;
  border: 1px solid var(--blue-deep);
  border-radius: var(--radius-control);
  min-height: 44px;
  padding: 12px 20px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover { background: #0D4C66; }
.btn-primary:focus-visible { outline: 3px solid #B6E7F7; outline-offset: 2px; }
.btn-primary:disabled { opacity: .55; cursor: not-allowed; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: 24px;
  box-shadow: 0 6px 20px rgba(48,72,82,.06);
}
```

## 7. Aplicaciones recomendadas

### Sitio web y tienda

- Cabecera blanca con isotipo original y navegación en gris oscuro.
- Hero con fotografía del mobiliario y CTA azul profundo.
- Categorías con tarjetas de fondo blanco y bordes discretos.
- Fichas de producto con medidas, materiales, acabados y llamada a presupuesto.
- Secciones alternas en blanco y azul hielo.

### Redes sociales

- Plantillas limpias con fotografías reales del producto.
- Franja o detalle azul corporativo constante.
- Mensajes breves, alto contraste y espacio libre alrededor del logo.

### Presupuestos y documentos

- Logo en cabecera sobre blanco.
- Títulos en azul profundo, líneas divisorias en gris claro.
- Tablas legibles y datos técnicos con jerarquía clara.

## 8. Accesibilidad y control de calidad

- Objetivo de contraste: **4.5:1** para texto normal y **3:1** para texto grande y componentes relevantes, según el caso.
- Validar contrastes reales antes de publicar; no asumir que todos los pares de esta paleta cumplen.
- Revisar navegación con teclado, foco visible y estados de error.
- Probar pantallas desde **320 px** de ancho.
- Mantener el logotipo legible en favicon, cabecera, tarjetas y documentos.

## 9. Reglas de gobierno de marca

- Mantener un archivo maestro vectorial del logotipo (`SVG` o equivalente).
- Conservar exportaciones PNG transparentes en tamaños normalizados.
- Centralizar los tokens cromáticos para web, documentos y campañas.
- No introducir nuevas tonalidades corporativas sin actualizar este manual.
- Revisar esta guía cuando se apruebe una versión oficial del logotipo y sus colores exactos.

---

**Estado del documento:** propuesta de sistema de identidad basada en la imagen facilitada. Las tipografías, tonos secundarios, dimensiones y aplicaciones son recomendaciones de diseño, no atributos previamente aprobados de la marca.
