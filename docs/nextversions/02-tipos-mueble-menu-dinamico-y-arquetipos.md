# 02 — Tipos de mueble, menú dinámico en Odoo y administración de arquetipos

**Estado:** Especificación propuesta para implementar (no iniciada).  

> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

**Fecha:** 2026-12-26.  
**Ámbito:** Core / Odoo `infiniti_configurator` / BFF / UI / Scene / BOM / Contenido web / Docs.  
**Prototipo visual de referencia:** [`docs/prototipo/tipos-mueble.html`](../prototipo/tipos-mueble.html) y capturas en `docs/prototipo/capturas/`.  
**Estrategia de entrega:** desarrollo y pruebas en local; despliegue en la VPS solo con versiones estables y aprobación manual del entorno `production` del flujo de GitHub Actions ([`docs/12-github-actions-despliegue.md`](../12-github-actions-despliegue.md)).  
**Pricing de la misma versión:** el modelo de costeo y las features `FIX-041` a `FIX-049` se especifican en [`03-modelo-costeo-pricing.md`](./03-modelo-costeo-pricing.md).

---

## 1. Decisiones aprobadas

1. **Separar Tipo de mueble de Arquetipo.**
   - El **Tipo de mueble** define qué es el mueble, su geometría/blueprint, sus capacidades, pasos del menú, campos, opciones, etiquetas y condiciones de visibilidad.
   - El **Arquetipo** es un preset comercial dentro de un tipo: valores recomendados, límites, materiales, precio de referencia, fee, imagen y producto de tienda.
2. **Toda la configuración del menú y de las opciones se administra desde Odoo**, en el módulo **Configurador**, y pertenece al **Tipo de mueble**, nunca al arquetipo.
   - Orden de pasos, pasos opcionales/ocultos, campos por paso, tipo de campo, etiquetas, unidades, obligatoriedad, opciones permitidas y condiciones se guardan en el tipo.
   - Los arquetipos heredan el menú y los campos de su tipo; no pueden duplicarlos ni sobrescribirlos.
3. **Los administradores pueden crear nuevos arquetipos** para cualquier tipo existente desde Odoo, sin tocar código ni duplicar pasos del menú.
   - Un tipo nuevo que requiera geometría o cálculos nuevos sí necesita un blueprint/solver versionado en `src/core/`.
4. **Tipos iniciales:** Organizador, Closet, Velador, Esquinero, Escritorio, Cómoda, Zapatera, Peinadora, Bajo escalera y Banco.
   - Cómoda, Zapatera y Peinadora forman parte del catálogo inicial.
   - Bajo escalera y Banco actuales se conservan como tipos con sus arquetipos existentes.
5. **Los pasos se pueden reordenar desde Odoo** y los pasos opcionales se pueden ocultar; el configurador refleja el orden y la visibilidad configurados.
6. **Ampliar el catálogo de herrajes/insumos** (barras de colgar, patas, correderas, bisagras, tiradores, pasacables, etc.) para que entren en la geometría, BOM, peso, costos, PDF y listado de fabricación.
7. **Desarrollo local y despliegue controlado:** ninguna versión se despliega en la VPS hasta estar validada y autorizada mediante el flujo de aprobación ya implantado.

---

## 2. Principios de diseño

- **Odoo es la fuente de verdad de la configuración comercial y del menú:** pasos, campos, opciones, etiquetas, orden, visibilidad y presets.
- **El core es la fuente de verdad del contrato técnico:** blueprints, tipos de datos, validaciones deterministas, geometría, BOM y cálculo de precio.
- **Un tipo puede tener N arquetipos; un arquetipo pertenece a un único tipo.**
- **Los campos del menú referencian claves del contrato del tipo** (`field_key`); Odoo puede ordenar, etiquetar, ocultar, hacer obligatorio o condicionar esos campos, pero no puede inventar una clave que el solver no sepa calcular.
- **Estado determinista y versionado:** el mismo estado normalizado produce siempre la misma geometría, precio, peso y despiece.
- **Sin JSX/React/Three en `src/core` ni en `server`;** el renderizado de menús es genérico en la UI y los campos se resuelven por metadatos del catálogo.
- **Compatibilidad hacia atrás:** los arquetipos y deep links actuales (`?arquetipo=under_stairs_cabinet`, `?arquetipo=custom_bench`) siguen funcionando tras la migración.

---

## 3. Modelo de datos y propiedad de la configuración

### 3.1 Odoo: modelos del Configurador

#### `infiniti.furniture.type` (Tipo de mueble)

Nuevo modelo administrado solo por `base.group_system`:

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `code` | Char único | `organizer`, `closet`, `nightstand`, `corner_cabinet`, `desk`, `dresser`, `shoe_rack`, `vanity`, `under_stairs_cabinet`, `bench` |
| `name` | Char | Nombre visible: Organizador, Closet, Velador… |
| `description` | Text | Descripción corta y larga para la tarjeta del tipo |
| `category` | Selection/Char | Organización, Dormitorio, Trabajo, Especiales |
| `icon` | Char/Image | Icono o silueta para catálogo y menú |
| `sequence` | Integer | Orden en el catálogo y selector de tipos |
| `active` | Boolean | Publicado/oculto |
| `blueprint` | Selection | Solver que lo calcula: `sloped_cabinet`, `flat_bench`, `box_layout`, `desk`, `modular_closet`, `corner_cabinet` |
| `capabilities_json` | Text/JSON | Capacidades habilitadas del tipo: `doors`, `drawers`, `shelves`, `plinth`, `legs`, `worktop`, `hanging_rod`, `shoe_rack`, `cable_grommet`, `repeatable_bays`, etc. |
| `material_roles_json` | Text/JSON | Roles de material del tipo (principal, secundario, frente, fondo, tablero, espejo…). |
| `hardware_roles_json` | Text/JSON | Herrajes/insumos esperados (correderas, bisagras, barras, patas, tiradores, pasacables…). |
| `step_ids` | One2many | Pasos del menú ordenados por `sequence`. |
| `default_contract_version` | Char | Versión del contrato del blueprint en `src/core` que usa el tipo. |

#### `infiniti.furniture.type.step` (Paso del menú del tipo)

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `type_id` | Many2one `infiniti.furniture.type` | Tipo al que pertenece el paso. |
| `sequence` | Integer | Orden del paso; editable con flechas/drag en Odoo. |
| `code` | Char | Identificador estable del paso: `type`, `model`, `dimensions`, `distribution`, `doors`, `materials`, `summary`… |
| `title` | Char | Título mostrado en el asistente. |
| `hint` | Char/Text | Texto de ayuda del paso. |
| `fixed_mode` | Selection | `start` (Tipo/Modelo), `end` (Resumen) o vacío (configurable). |
| `optional` | Boolean | Si puede ocultarse/se omite según configuración del tipo. |
| `visible` | Boolean | Si está visible en el menú. |
| `visible_condition_json` | Text/JSON | Condición declarativa opcional (`all`/`any`/`not` + `field`/`op`/`value`). |
| `field_ids` | One2many | Campos del paso ordenados por `sequence`. |

**Regla:** el orden de `step_ids` es el orden real del asistente. Los pasos fijos de selección (`type`, `model`) y el paso final `summary` no se mueven entre sí; el resto sí puede reordenarse en Odoo.

#### `infiniti.furniture.type.field` (Campo del paso / opción del tipo)

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `step_id` | Many2one `infiniti.furniture.type.step` | Paso al que pertenece. |
| `sequence` | Integer | Orden dentro del paso. |
| `field_key` | Char | Clave del contrato del tipo: `dimensions.widthCm`, `params.supports.right`, `params.bays[].widthCm`, etc. |
| `label` | Char | Etiqueta visible en el configurador. |
| `hint` | Char | Texto de ayuda opcional. |
| `kind` | Selection | `number`, `integer`, `toggle`, `segmented`, `select`, `material`, `hardware`, `repeatable`. |
| `unit` | Selection | `cm`, `mm`, `ud`, etc. |
| `required` | Boolean | Si el campo es obligatorio en el paso. |
| `visible_condition_json` | Text/JSON | Condición de visibilidad. |
| `enabled_condition_json` | Text/JSON | Condición de habilitación. |
| `required_condition_json` | Text/JSON | Condición de obligatoriedad. |
| `options_json` | Text/JSON | Opciones para `segmented`/`select` u opciones de presentación (valor, etiqueta, icono). |
| `item_fields_json` | Text/JSON | Subcampos para `repeatable` (por ejemplo una bahía: ancho y módulos). |
| `validators_json` | Text/JSON | Restricciones de presentación/validación delegadas al contrato del tipo. |

**Reglas de validación en Odoo:**

- `field_key` debe existir en el catálogo de campos permitidos por el `blueprint` del tipo; si no, Odoo rechaza el guardado.
- No se pueden duplicar `field_key` dentro del mismo paso salvo campos de una colección repetible.
- Los pasos `fixed_mode` no se pueden eliminar ni ocultar.
- Un campo desconocido o una condición inválida deben fallar en Odoo y, como segunda barrera, en el BFF/core al validar el catálogo.

#### `infiniti.archetype` (Arquetipo)

Se amplía el modelo existente:

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `furniture_type_id` | Many2one `infiniti.furniture.type` | **Obligatorio.** Tipo al que pertenece el arquetipo. |
| `defaults_json` | Text/JSON | Valores recomendados del tipo concreto: dimensiones y parámetros. |
| `limits_json` | Text/JSON | Límites del tipo concreto por parámetro/dimensión. |
| `allowed_material_type_ids` / `allowed_color_ids` | M2M | Restricciones de materiales existentes. |
| `default_*_material_id`, `default_hardware_id`, `back_panel_required`, `fabrication_fee_fixed`, `website_price`, `website_product_id`, `reference_image` | Existentes | Se conservan y se validan contra el tipo. |

**Importante:** el arquetipo **no** tiene `step_ids` editables ni campos de menú propios. En el formulario de Odoo muestra el menú del tipo en modo lectura con un enlace **Editar menú del tipo**.

Los campos históricos de dimensiones/interior del arquetipo (`default_width_cm`, etc.) se mantienen como compatibilidad y se sincronizan desde/hacia `defaults_json` para los tipos que usen esas dimensiones; el API sigue exponiendo los campos normalizados.

### 3.2 Contrato técnico en `src/core`

Estructura propuesta:

```text
src/core/
  furnitureTypes/
    registry.ts          # Registro de blueprints y field_keys permitidos
    conditions.ts        # Condiciones declarativas (all/any/not, field/op/value)
    organizer.ts         # blueprint box_layout, dimensiones/params, solver, validadores
    nightstand.ts
    dresser.ts
    shoeRack.ts
    desk.ts
    vanity.ts
    closet.ts            # blueprint modular_closet, colecciones repetibles
    corner.ts            # blueprint corner_cabinet
    underStairs.ts       # adapta la geometría actual
    bench.ts             # adapta la geometría actual
```

Cada definición de tipo/blueprint exporta:

```ts
interface FurnitureTypeDefinition<TDims, TParams> {
  blueprint: BlueprintId;
  contractVersion: string;
  dimensionsSchema: z.ZodType<TDims>;
  paramsSchema: z.ZodType<TParams>;
  allowedFieldKeys: readonly string[];
  defaultSteps: MenuStepSeed[];     // semilla para Odoo
  defaultDimensions: TDims;
  defaultParams: TParams;
  solve(state, catalog): FurnitureModel;
  validate(state, catalog, archetype): ValidationIssue[];
  buildBom(state, model, catalog): BomContribution;
}
```

### 3.3 Estado `ConfiguratorState` v3

Unión discriminada por `type`:

```ts
type ConfiguratorState = EnvelopeCommon & (
  | { type: "organizer"; dimensions: OrganizerDimensions; params: OrganizerParams }
  | { type: "closet"; dimensions: ClosetDimensions; params: ClosetParams }
  | { type: "nightstand"; dimensions: NightstandDimensions; params: NightstandParams }
  | { type: "corner_cabinet"; dimensions: CornerDimensions; params: CornerParams }
  | { type: "desk"; dimensions: DeskDimensions; params: DeskParams }
  | { type: "dresser"; dimensions: DresserDimensions; params: DresserParams }
  | { type: "shoe_rack"; dimensions: ShoeDimensions; params: ShoeParams }
  | { type: "vanity"; dimensions: VanityDimensions; params: VanityParams }
  | { type: "under_stairs_cabinet"; dimensions: CabinetDimensions; params: CabinetParams }
  | { type: "bench"; dimensions: BenchDimensions; params: BenchParams }
);

type EnvelopeCommon = {
  schemaVersion: "3.0.0";
  archetype: string;
  units: "cm" | "mm";
  materials: { primaryId: string; secondaryId: string; hardwareId: string };
  viewport: {
    mode: "wizard" | "expert";
    stepId: string;              // sustituye a stepIndex
    showDimensions: boolean;
    showHumanScale: boolean;
    humanHeightCm: number;
    openFactor: number;
    openDoorsFactor: number;
  };
};
```

La migración `2.0.0 → 3.0.0` convierte los estados actuales en `type: "under_stairs_cabinet"` o `type: "bench"` según su arquetipo, conservando medidas, interior, materiales, respaldo y puertas.

### 3.4 Condiciones declarativas

```ts
type Condition =
  | { field: string; op: "eq" | "neq" | "in" | "gt" | "gte" | "lt" | "lte" | "truthy"; value?: unknown }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };
```

Se evalúan en `src/core` (no solo en React) para que UI, BFF y pruebas compartan el mismo resultado.

---

## 4. Catálogo inicial de tipos

| Código | Nombre | Blueprint | Dimensiones | Opciones características |
| --- | --- | --- | --- | --- |
| `organizer` | Organizador | `box_layout` | ancho, fondo, alto | Columnas/filas, cubos, repisas, fondo, puertas/cajones opcionales, zócalo |
| `closet` | Closet | `modular_closet` | ancho, fondo, alto | Bahías repetibles, repisas, colgar, cajones, zapatero, puertas batientes/corredizas |
| `nightstand` | Velador | `box_layout` | ancho, fondo, alto | 1–2 cajones, nicho, puerta opcional, patas/zócalo/colgado, pasacables |
| `corner_cabinet` | Esquinero | `corner_cabinet` | tramo A/B, fondos, alto, ángulo | Forma L o diagonal, módulo de esquina, repisas/cajones por tramo, puertas/frentes |
| `desk` | Escritorio | `desk` | ancho, fondo, alto de trabajo | Tablero, soportes, hueco de piernas, cajonera, panel frontal, pasacables, repisa |
| `dresser` | Cómoda | `box_layout` | ancho, fondo, alto | Filas/columnas de cajones, tiradores, espejo opcional, patas/zócalo |
| `shoe_rack` | Zapatera | `box_layout` | ancho, fondo, alto | Niveles abiertos, banco, puertas opcionales, torre |
| `vanity` | Peinadora | `desk` | ancho, fondo, alto | Tablero, espejo, iluminación opcional, cajones, nicho |
| `under_stairs_cabinet` | Bajo escalera | `sloped_cabinet` | ancho, fondo, alto izq./der. | Maletero, repisas, divisiones verticales, cajones, puertas, respaldo |
| `bench` | Banco | `flat_bench` | ancho, fondo, alto | Altura uniforme, repisas, cajones, puertas, respaldo |

Semilla inicial sugerida por tipo: 2–3 arquetipos (como en el prototipo), con precios y referencias de ejemplo revisables. Los arquetipos actuales conservan sus códigos para no romper deep links ni productos Odoo.

---

## 5. Flujo de selección y configuración

```text
Paso 1: Tipo de mueble (categorías)
   ↓
Paso 2: Modelo / arquetipo (presets del tipo + "Personalizar desde cero")
   ↓
Pasos dinámicos definidos por el tipo en Odoo
   ↓
Resumen, validación y carrito
```

- **Paso 1:** tarjetas de tipos filtrables por categoría, con icono, descripción y número de arquetipos.
- **Paso 2:** arquetipos del tipo seleccionado, con dimensiones recomendadas, precio desde y badge; debe listar también los arquetipos creados por administradores.
- **Pasos dinámicos:** se generan desde `furnitureTypes` + pasos/campos de Odoo; el breadcrumb mantiene `Tipo › Modelo` y permite cambiar sin perder lo que siga siendo compatible.
- **Cambio de tipo/modelo:** normaliza el estado al nuevo tipo/arquetipo, conserva unidades y materiales si siguen permitidos, reinicia parámetros incompatibles.
- **Deep links:** `?tipo=closet`, `?tipo=desk&arquetipo=desk_pedestal`; `?arquetipo=under_stairs_cabinet` resuelve automáticamente su tipo.
- **Modo experto:** secciones en el orden configurado para el tipo, ocultando pasos/campos no visibles.

---

## 6. Listado de features a implementar

> Los códigos continúan la numeración del backlog (`FIX-028` en adelante). Cada feature debe quedar implementada, probada en local y documentada antes de pasar a la siguiente.

### FIX-028 — Contrato de tipos de mueble, estado v3 y migración (Hecho en local)

**Objetivo:** introducir el modelo de tipos/blueprints y la unión discriminada del estado sin cambiar aún la experiencia actual.

**Alcance:**
- Crear `src/core/furnitureTypes/` con registro de blueprints, versión de contrato y `allowedFieldKeys`.
- Implementar `ConfiguratorState` v3 y schemas Zod por tipo; migración/normalización `2.0.0 → 3.0.0`.
- Adaptar `ArchetypeSpec` con `typeCode`, `defaults` y `limits` tipados por tipo; conservar aliases de arquetipos actuales.
- Mapear `under_stairs_cabinet` y `bench` a sus tipos; pruebas de regresión de geometría, BOM y precios actuales.

**Criterios de aceptación:**
- [x] Estados 2.0.0 guardados/importados se migran y validan sin pérdida de datos.
- [x] Los arquetipos y precios actuales producen exactamente los mismos resultados.
- [x] `npm run typecheck` y `npm test` verdes con pruebas de migración (123/123).

### FIX-029 — Motor de menú dinámico y renderizador de campos (Hecho en local)

**Objetivo:** reemplazar el wizard fijo por un motor declarativo de pasos, campos y condiciones.

**Alcance:**
- Definir `MenuStepSpec`, `FieldSpec`, `Condition` y renderizador genérico en `src/ui` para `number`, `integer`, `toggle`, `segmented`, `select`, `material`, `hardware` y `repeatable`.
- Cambiar `WIZARD_STEPS`/`Controls.tsx`/`wizard.ts` para obtener pasos del tipo, mapear errores por `field_key` y usar `viewport.stepId`.
- Soportar pasos fijos (`start`/`end`), pasos opcionales ocultos y evaluación de condiciones en `src/core`.
- Vista experta con todas las secciones visibles en el orden del tipo.

**Criterios de aceptación:**
- [x] El orden y visibilidad de pasos/campos cambian sin modificar React.
- [x] Los errores de validación aparecen en el paso/campo correspondiente.
- [x] Un paso sin campos visibles se oculta y el asistente no pierde el paso actual.

### FIX-030 — Selección Tipo → Modelo, deep links y compatibilidad (Hecho en local)
**Objetivo:** implementar la selección en dos niveles y la normalización de cambios de tipo/modelo.

**Alcance:**
- Pantalla Paso 1 Tipo con categorías, contadores y `?tipo=`.
- Pantalla Paso 2 Modelo con presets, precios “desde”, “Personalizar desde cero” y modelos creados en Odoo.
- Breadcrumb `Tipo › Modelo`, cambio de tipo/modelo con `clampStateToArchetype`/reset de parámetros incompatibles.
- Mantener `?arquetipo=` existente y resolver su tipo automáticamente.

**Criterios de aceptación:**
- [x] Cualquier arquetipo activo aparece bajo su tipo y se puede configurar.
- [x] Cambiar de tipo no deja campos incompatibles ni rompe validaciones.
- [x] Los deep links antiguos y nuevos funcionan en recarga directa y en modo arquetipo.

### FIX-031 — Odoo: administración de pasos, campos y opciones por tipo (Hecho en local)
**Objetivo:** gestionar desde **Configurador → Tipos de mueble** toda la configuración del menú y opciones, por tipo y no por arquetipo.

**Alcance:**
- Modelos `infiniti.furniture.type`, `infiniti.furniture.type.step`, `infiniti.furniture.type.field` con ACL solo administradores.
- Formulario con pestañas **Datos generales**, **Pasos del menú**, **Campos y opciones** y **Capacidades/roles**; lista de pasos reordenable por `sequence`, toggles de visibilidad/opcional, edición de campos, opciones y condiciones.
- Validación en Odoo contra el catálogo de `field_key` permitidos por blueprint; no permitir pasos fijos modificados.
- Serialización en `/infiniti/api/v1/catalog` → `/api/v1/catalog/furnitureTypes[]` con pasos/campos anidados.
- Semilla inicial de los 10 tipos desde el contrato versionado.

**Criterios de aceptación:**
- [x] Reordenar pasos u ocultar un paso opcional en Odoo cambia el asistente de ese tipo en el configurador.
- [x] Un `field_key` desconocido o una condición inválida se rechazan en Odoo y en el BFF.
- [x] Ningún campo de menú existe a nivel de arquetipo.

### FIX-032 — Odoo: arquetipos por tipo y creación de nuevos arquetipos (Hecho en local)
**Objetivo:** que los administradores creen y mantengan todos los arquetipos que necesiten por tipo, heredando siempre el menú del tipo.

**Alcance:**
- Añadir `furniture_type_id` obligatorio a `infiniti.archetype` y migración de los actuales.
- Guardar `defaults_json`/`limits_json` validados contra el schema del tipo; conservar campos históricos compatibles.
- Formulario Odoo: filtro por tipo, alta/duplicado/archivado de arquetipos, pestaña “Menú del tipo” en modo lectura con enlace a editar el tipo.
- Endpoint de guardado visual (`/api/v1/archetype`) actualizado para guardar `type` y valores recomendados/límites del tipo.
- Sincronización de `website_price`, producto de tienda e imagen de referencia por arquetipo; límites validados por core/Odoo.

**Criterios de aceptación:**
- [x] Un administrador crea un arquetipo nuevo para un tipo existente y aparece en el configurador y en la tienda sin tocar código.
- [x] El nuevo arquetipo hereda el menú/campos del tipo y no duplica pasos.
- [x] Un arquetipo no puede quedar sin tipo ni con valores fuera del contrato del tipo.

### FIX-033 — Catálogo de accesorios y ampliación del modelo de fabricación (Hecho en local)
**Objetivo:** soportar en catálogo, geometría, BOM, costos y fabricación los herrajes/insumos que necesitan los nuevos tipos.

**Alcance:**
- Ampliar `infiniti.hardware`/catálogo con categorías: barras de colgar y soportes, patas, correderas, bisagras, tiradores, pasacables, perchas/ganchos, fijaciones de pared, pies regulables.
- Precio unitario, peso, unidad de medida y vínculo a producto de inventario (`INF-HW-*` / `INF-ACC-*`).
- Extender `FurnitureModel` con `accessories[]`, `hardwarePlacements[]` y `Opening` tipo `slide` además de `drawer`/puerta batiente.
- Extender `PanelRole` (`plinth`, `leg`, `worktop`, `modesty_panel`, `mirror`, `corner_post`, `rod`, `shoe_shelf`, etc.) y roles equivalentes en BOM.
- Incluir accesorios en snapshot, peso, costos, PDF histórico, listado total de piezas y componentes de fabricación.

**Criterios de aceptación:**
- [x] Los nuevos herrajes se administran en Odoo y se reflejan en `/api/v1/catalog`.
- [x] Un mueble con barras/patas/correderas incluye todos los consumos en BOM y PDF.
- [x] Despiece/nesting siguen siendo deterministas y solo procesan tableros.

### FIX-034 — Tipos Organizador y Velador (Hecho en local)
**Objetivo:** entregar los dos tipos más simples completos (catálogo, geometría, UI, BOM y arquetipos semilla).

**Alcance:**
- Blueprint `box_layout` para Organizador: columnas/filas, cubos, repisas, fondo, puertas/cajones opcionales, zócalo/pared.
- Blueprint `box_layout` para Velador: cajones, nicho, puerta opcional, patas/zócalo/colgado, pasacables.
- Parámetros repetibles/grid, validaciones de huecos mínimos, puertas y apertura, previsualización 3D y BOM.
- Arquetipos semilla: Organizador 3×3, Organizador 4×2 con puertas, Estantería abierta; Velador 1 cajón, Velador 2 cajones + nicho, Velador colgado.

**Criterios de aceptación:**
- [x] Ambos tipos se configuran con sus menús dinámicos y opciones desde Odoo.
- [x] Geometría, precio, peso, PDF y listado de piezas son coherentes y deterministas.
- [x] Pruebas de rangos (cajón mínimo, nicho, fondo, patas) y capturas locales.

### FIX-035 — Tipos Cómoda y Zapatera (Hecho en local)
**Objetivo:** incorporar almacenamiento de dormitorio y recibidor con sus opciones propias.

**Alcance:**
- Cómoda: filas/columnas de cajones, tiradores, tiradores/guías, espejo opcional, patas/zócalo.
- Zapatera: niveles abiertos/inclinados, banco, puertas opcionales, torre vertical.
- Arquetipos semilla: Cómoda 3 cajones, Cómoda 5 cajones, Cómoda con espejo; Zapatera abierta, Zapatera con banco, Zapatera torre.
- Validaciones de altura/columna de cajón y niveles de zapatero.

**Criterios de aceptación:**
- [x] Los campos de cajones/niveles se renderizan desde el esquema del tipo.
- [x] Los arquetipos nuevos se crean desde Odoo y calculan BOM/precio correctos.
- [x] Previsualización y tests de geometría específicos.

### FIX-036 — Tipos Escritorio y Peinadora (Hecho en local)
**Objetivo:** implementar escritorios y peinadoras compartiendo el blueprint de superficie de trabajo con diferencias de opciones.

**Alcance:**
- Escritorio: ancho/fondo/alto de trabajo, tablero, soportes (laterales/patas/cajonera), hueco de piernas mínimo, cajonera lado, panel frontal, pasacables, repisa monitor.
- Peinadora: tablero, espejo, iluminación opcional, cajones/nicho, soporte; reutilizar validaciones de escritorio.
- Arquetipos semilla: Escritorio recto, con cajonera, alto; Peinadora con espejo, con cajonera, compacta.
- Reglas de seguridad/estructura: mínimo de hueco de piernas, ancho de cajonera, altura de tablero.

**Criterios de aceptación:**
- [x] Los campos condicionales (cajonera, panel frontal, espejo) se muestran/ocultan según el tipo/config.
- [x] El BOM distingue tablero, soportes, cajonera y accesorios.
- [x] Validaciones de hueco de piernas y anchos bloquean configuraciones inválidas.

### FIX-037 — Tipo Closet modular por bahías (Hecho en local)
**Objetivo:** implementar el configurador de closets con bahías repetibles, módulos interiores y puertas.

**Alcance:**
- Campo `repeatable` para bahías: `{ id, widthCm, modules[] }` con módulos `shelf`, `hang`, `drawers`, `shoe` (y subopciones por módulo).
- Regla de suma de anchos contra el ancho del mueble, mínimo/máximo por bahía y número máximo de bahías.
- Barras de colgar, soportes, cajones (correderas), zapatero, repisas; puertas batientes y corredizas (incluye `Opening` `slide`).
- Arquetipos semilla: Closet 2 bahías, Closet 3 bahías, Vestidor abierto; creación de nuevos arquetipos de closet por administrador.
- Previsualización 3D con módulos y cálculo BOM/peso/precio.

**Criterios de aceptación:**
- [x] Se pueden añadir/quitar bahías y módulos, validando el ancho total.
- [x] Puertas batientes/corredizas no se superponen a cajones y se reflejan en 3D/BOM/PDF.
- [x] Un arquetipo nuevo de closet hereda estos campos sin duplicar el menú.

### FIX-038 — Tipo Esquinero en L / diagonal (Hecho en local)
**Objetivo:** añadir muebles esquineros con dos tramos independientes y módulo de esquina.

**Alcance:**
- Dimensiones `runACm`, `runBCm`, `depthACm`, `depthBCm`, `heightCm`, ángulo (90° y diagonal soportada).
- Módulo de esquina, repisas/cajones por tramo, puertas/frentes orientados; validación de encuentro y solapes.
- Blueprint `corner_cabinet` con geometría 3D, despiece, componentes, BOM y precio.
- Arquetipos semilla: Esquinero en L, Esquinero diagonal, Esquinero con puertas.

**Criterios de aceptación:**
- [x] La geometría de ambos tramos y el módulo de esquina no se solapan.
- [x] Cambiar tramos/ángulo recalcula piezas y BOM.
- [x] El tipo aparece en categoría Especiales con su menú propio.

### FIX-039 — Adaptar Bajo escalera y Banco al modelo de tipos (Hecho en local)
**Objetivo:** migrar los dos tipos actuales al nuevo contrato sin regresiones funcionales.

**Alcance:**
- Definir tipos `under_stairs_cabinet` y `bench` con sus blueprints actuales (`sloped_cabinet`, `flat_bench`).
- Convertir los arquetipos actuales en arquetipos de esos tipos; conservar defaults, límites, precios de referencia, materiales y productos.
- Migrar estados guardados y deep links (`?arquetipo=under_stairs_cabinet`, `?arquetipo=custom_bench`).
- Mantener maletero, divisiones verticales, cajones en columnas, puertas, apertura, respaldo, silueta humana y demás fixes FIX-022…FIX-027.

**Criterios de aceptación:**
- [x] `under_stairs_cabinet` y `bench` conservan exactamente su comportamiento y precios de referencia.
- [x] Los arquetipos/productos actuales siguen publicados y enlazados.
- [x] Suite de regresión de los fixes anteriores en verde.

### FIX-040 — Tienda, contenido, migraciones y validación integral (Hecho en local)
**Objetivo:** cerrar la entrega con catálogo administrable, productos, documentación y verificación completa antes de autorizar despliegue.

**Alcance:**
- Migraciones Odoo versionadas para crear tipos, pasos/campos semilla, `furniture_type_id`, defaults/límites y productos de nuevos arquetipos.
- Publicación en `/shop` de productos de arquetipos nuevos con precio de referencia, imagen y CTA al configurador; filtros de categoría del sitio web actualizados.
- Sincronización de precio de referencia desde BOM al guardar arquetipos; precios de ejemplo revisados.
- Documentación: `docs/02-domain-rules.md`, `docs/03-architecture.md`, `docs/08-next-steps.md`, `docs/manual-tecnico.md`, guías de administración y fabricación.
- Capturas reales locales, pruebas Playwright de selección/configuración/administración y pruebas de rendimiento/memoria WebGL.

**Criterios de aceptación:**
- [x] `npm run typecheck`, `npm test`, `npm run build`, `npm run server:build` y pruebas Odoo en verde.
- [x] Migración idempotente sobre base existente y base nueva.
- [x] E2E local: tipo → arquetipo → configuración → carrito → Odoo; administrador crea tipo/pasos/arquetipo y se refleja en el configurador.
- [x] Documentación y capturas actualizadas; sin despliegue en VPS hasta aprobación manual mediante GitHub Actions.

---

## 7. Orden de implementación y dependencias

| Orden | Feature | Depende de |
| --- | --- | --- |
| 1 | FIX-028 Contrato de tipos y estado v3 | — |
| 2 | FIX-029 Motor de menú dinámico | FIX-028 |
| 3 | FIX-030 Selección Tipo → Modelo | FIX-028, FIX-029 |
| 4 | FIX-031 Odoo administración de menú por tipo | FIX-028, FIX-029 |
| 5 | FIX-032 Odoo arquetipos por tipo y nuevos arquetipos | FIX-031 |
| 6 | FIX-033 Accesorios y modelo de fabricación | FIX-028 |
| 7 | FIX-034 Organizador y Velador | FIX-031, FIX-032, FIX-033 |
| 8 | FIX-035 Cómoda y Zapatera | FIX-034 |
| 9 | FIX-036 Escritorio y Peinadora | FIX-034 |
| 10 | FIX-037 Closet modular | FIX-033, FIX-034 |
| 11 | FIX-038 Esquinero | FIX-037 |
| 12 | FIX-039 Bajo escalera y Banco | FIX-028…FIX-032 |
| 13 | FIX-040 Tienda, migraciones y validación integral | Todas |

---

## 8. Pruebas y calidad

- **Core unitario:** schemas Zod por tipo, migración v2→v3, condiciones, normalización, validaciones de rangos, geometría y BOM por tipo, determinismo de snapshot y precios.
- **BFF:** validación de catálogo con tipos/pasos/campos; rechazo de `field_key` desconocido, condiciones inválidas y configuración fuera de límites; sincronización de precio de referencia.
- **Odoo:** ACL `base.group_system`, validaciones de tipo/paso/campo/arquetipo, creación de nuevos arquetipos, migraciones idempotentes, productos y precios.
- **UI/E2E local (Playwright):** selección Tipo → Modelo, pasos dinámicos, reordenar/ocultar pasos desde Odoo y ver el cambio, crear nuevo arquetipo y verlo en el configurador, carrito y PDF.
- **Regresión:** precios/geometría actuales, FIX-022 a FIX-027 siguen funcionando; `npm test` sin tests omitidos.
- **Rendimiento y WebGL:** 60 FPS en escritorio objetivo, liberación de recursos al desmontar y sin errores de consola.

---

## 9. Fuera de alcance inicial

- Crear un **tipo de mueble nuevo con geometría desconocida** solo desde Odoo sin programar su blueprint/solver.
- Módulos Enterprise de Odoo o integraciones de terceros.
- Planificador de habitación completo o edición 3D libre de paneles.
- Nesting automático externo distinto del optimizador actual.

---

## 10. Definition of Done y compuerta de despliegue

Una feature se considera completada solo si:

- [x] Implementación en `src/core`, BFF/Odoo/UI según corresponda, con tipado estricto y pruebas.
- [x] Migración Odoo probada en base existente y nueva.
- [x] Documentación y capturas actualizadas.
- [x] Verificación local con `npm run typecheck`, `npm test`, `npm run build`, `npm run server:build` y pruebas Odoo/E2E aplicables.
- [x] Sin errores de consola y con recursos WebGL liberados.
- [x] Commit local/rama de desarrollo; el despliegue a la VPS solo ocurre cuando el responsable aprueba el entorno `production` en GitHub Actions.

Cualquier diferencia de alcance, nuevo tipo no listado o cambio de modelo de datos debe reflejarse primero en este documento antes de implementarse.
