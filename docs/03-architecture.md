# 03 — Arquitectura del sistema

> Decisión de despliegue e integración comercial: ver [`06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md). Resumen: **configurador independiente + BFF + Odoo como backend de ecommerce**.

## Stack

| Área | Herramienta |
| --- | --- |
| Lenguaje | TypeScript estricto (unidades internas en `mm`, importes en centavos) |
| Frontend | React 19 + Vite 8 + Zustand 5 + Zod 4 |
| 3D | Three.js + `@react-three/fiber` + `@react-three/drei` |
| Backend / integración | BFF con Hono sobre Node >= 22 |
| Pruebas | Vitest |
| Comercio | Odoo (catálogo, impuestos, carrito, pedidos, facturación) |

## Vista general

```text
src/core/         TS puro y determinista (sin React, Three, DOM ni APIs de navegador)
src/scene/        Render 3D (R3F/Three): mallas, PBR, cotas, escala humana, animación, GLB
src/ui/           React + Zustand: wizard, modo experto, paneles, barra de precio/peso, visor 2D
src/integration/  Cliente HTTP del BFF (fetch tipado, validación Zod, sin secretos)
src/workers/      Pendiente: glue de Web Worker para despiece en lotes grandes
server/           BFF Hono: catálogo validado/cacheado y add-to-cart recalibrado; cliente del addon Odoo
odoo/             Addon propio `infiniti_configurator` (modelos, API interna, vistas y seed)
docs/             Especificaciones, ADR y guía de despliegue
```

Mapa del flujo de datos:

```text
UI (Zustand) ──estado JSON──► core/validation ─► core/geometry ─► core/bom + core/pricing
                                      │                                   │
                                      ▼                                   ▼
                               scene/FurnitureScene                 core/nesting ─► ui/CutPlan2D
                                                                          │
                                       (solo al cotizar)                  ▼
UI ─► integration/api ─► server/ (valida + recalcula con core) ─► addon Odoo /infiniti/api/v1/cart ─► sale.order (carrito/pedido)
```

Reglas duras:

- `src/core/` no importa `react`, `three`, `@react-three/*` ni APIs del DOM/navegador. Debe poder ejecutarse igual en Node (tests y BFF) que en el navegador.
- `src/scene/` solo renderiza a partir del modelo que produce `core`; no contiene reglas de negocio ni precios.
- `src/ui/` orquesta estado y presentación; no duplica fórmulas de negocio.
- `server/` no importa React ni Three; comparte `src/core/` para revalidar/recalcular.
- El navegador nunca llama a Odoo directamente ni recibe credenciales.

## Módulos de `src/core/`

| Módulo | Responsabilidad |
| --- | --- |
| `schema.ts` | Tipos + esquemas Zod (estado, materiales, tableros, opciones de precio, tema), `schemaVersion` y migraciones. Validación de rangos de entrada. |
| `theme.ts` | Utilidades deterministas de color/contraste WCAG y `buildThemeTokens(theme)`: deriva los tokens visuales (superficies, tinta, acento, estados, despiece y escena) desde el tema de Odoo. |
| `catalog.ts` | Catálogo versionado: materiales (código, tipo, espesor, densidad, precio/m², PBR), tamaños/lotes de tablero por material (`boardSizes` con `listBoardSizes` y respaldo `boardWidthMm`/`boardHeightMm` o `2400 × 3050 mm` global), cantos, herrajes, margen y moneda. |
| `geometry.ts` | Solver paramétrico: alturas izquierda/derecha, pendiente superior, columnas, repisas, cajones, maletero, holguras. Devuelve un `FurnitureModel` (paneles con tamaño, posición, rotación y veta; huecos; advertencias). |
| `validation.ts` | Reglas de dominio: rangos, holgura mínima entre frentes `>= 3 mm`, gálibo bajo inclinación, colisiones. Errores bloqueantes vs advertencias. |
| `bom.ts` | Costes y peso + despiece: área/volumen/peso (`volumen × densidad + herrajes`), costo por material, cantos, herrajes, margen en centavos con redondeo único; piezas de corte (`CutPiece`) con material, espesor, dimensiones, veta y cantos. |
| `nesting.ts` | Optimizador guillotina 2D: agrupación estricta por `(materialId, thicknessMm)`, `kerfMm`, veta, varias variantes/lotes de tablero por material (modo fijo + dinámico), coste por tablero explícito o derivado de `pricePerM2Cents`, reutilización de retazos y registro de remanentes; cartera determinista de 112 estrategias (orden × heurística × regla de corte) + búsqueda local determinista sobre el orden; objetivo por coste/desperdicio y desempate por `id`. |
| `index.ts` | API pública del core. |

Contratos clave (orientativos, se ajustan con tests):

```ts
interface FurnitureModel {
  archetype: ArchetypeId;
  boundsMm: { widthMm: number; depthMm: number; heightLeftMm: number; heightRightMm: number; heightMaxMm: number };
  panels: PanelBox[];            // tamaño, posición, rotación, material, veta, cantos
  openings: Opening[];           // cajones para animación y cotas
  warnings: ValidationIssue[];
}

interface QuoteTotals {
  currency: string;
  materialCostCents: number;
  edgeBandingCostCents: number;
  hardwareCostCents: number;
  marginCents: number;
  subtotalCents: number;         // sin impuestos; Odoo aplica impuestos
  weightKg: number;
}
```

## Determinismo

El mismo estado JSON + misma `catalogVersion` debe producir siempre el mismo modelo, precio, peso y plan de corte:

- Sin `Math.random()`, `Date.now()` ni orden dependiente de claves de objeto en `src/core/`.
- IDs estables derivados de `instanceId` y rol de pieza.
- Unidades enteras: milímetros (`mm`) en geometría y despiece; centavos en importes. Redondeo solo en la frontera de presentación.
- Orden total en el optimizador: dimensiones y, como desempate, `id`.
- Formato de números/idioma solo en UI (`Intl`), nunca para construir IDs o decisiones del core.
- Tests de repetibilidad: ejecutar dos veces con el mismo estado y comparar serialización canónica.

## Render 3D (`src/scene/`)

- Iluminación y materiales según [`04-lookdev-spec.md`](./04-lookdev-spec.md): HDRI/IBL de estudio neutro, luz direccional con sombras suaves, contact shadows; PBR con `albedo`/`roughness`/`normal` y UV orientadas a la veta.
- La escena consume `FurnitureModel`. Los cambios de parámetros recalculan el modelo en el core y la escena actualiza mallas en `< 16 ms` para cambios típicos.
- **Gestión de memoria WebGL obligatoria:** liberar en desmontaje y al reemplazar recursos todo `BufferGeometry`, `Material`, `Texture` y `WebGLRenderTarget` creados manualmente. Reutilizar materiales/texturas compartidas y usar geometría instanciada para herrajes y piezas repetidas.
- Rendimiento: `dpr` limitado, sombras acotadas, texturas KTX2 comprimidas, carga diferida de la escena, y `frameloop="demand"` cuando no haya animación para no consumir GPU en reposo.
- Cotas 3D legibles con fondo de alto contraste, silueta humana configurable (`175 cm` por defecto) y animación abrir/cerrar de cajones y puertas.
- Exportación `GLB` aislada en `scene/glbExport.ts` (Fase 2: `USDZ`/AR).

## UI (`src/ui/`)

- Estado serializable en Zustand (`src/ui/store.ts`) con persistencia validada en `localStorage`; el estado importado/exportado sigue el esquema versionado y nunca restaura configuraciones inválidas.
- Wizard de 6 pasos + toggle a modo experto: arquetipo, dimensiones, maletero, interior, materiales/herrajes, resumen. En modo experto todas las secciones y la vista están visibles.
- Selectores de material con muestra de color PBR, código, espesor, precio/m² y tamaños/lotes de tablero disponibles (`listBoardSizes`).
- Tema visual (`src/ui/theme.ts`): `applyTheme` escribe las variables CSS derivadas del tema de Odoo en `<html>` antes de renderizar; `styles.css` solo contiene el fallback de Odoo 19 en `:root` y usa variables para superficies, texto, acento, estados, despiece y barra de carrito.
- Barra inferior fija con precio orientativo sin impuestos y peso, y botón **Añadir al carrito** con `Idempotency-Key`, estados de carga/error/reintento y enlace `cartUrl`.
- Visor 2D de despiece (`CutPlan2D`) con tableros, variante/lote elegido, retazos, aprovechamiento y piezas no colocadas.
- Escena 3D cargada de forma diferida (`React.lazy`): paneles PBR, cotas 3D, silueta humana, apertura de cajones, cámara que encuadra el mueble y liberación de materiales/texturas/geometrías.
- Accesibilidad: controles etiquetados, foco visible, contraste, `aria-live` en errores y navegación por teclado.

## Web Worker

- **Pendiente.** El cálculo de despiece se hace de forma síncrona y memoizada en la UI con `optimizeFurnitureCuts`; para lotes grandes (> ~150 piezas) se trasladará a `src/workers/nesting.worker.ts` con `{ pieces, remnantPool, options }`.
- El worker se reiniciará/terminará al desmontar y no accederá a React ni a la escena.

## BFF (`server/`)

Hono sobre Node >= 22, con la misma origen pública que la SPA:

- `GET /api/health`: liveness.
- `GET /api/v1/theme`: tema visual del Website activo de Odoo, validado con Zod, cacheado (`CATALOG_CACHE_TTL_MS`) y con fallback `DEFAULT_THEME` si Odoo falla o el payload es inválido (cabecera `Cache-Control: no-store`).
- `GET /api/v1/catalog`: snapshot del catálogo desde el addon Odoo, validado con Zod y cacheado (`CATALOG_CACHE_TTL_MS`).
- `POST /api/v1/cart`: valida con Zod + `src/core`, recalcula totales, exige `Idempotency-Key`, comprueba `Origin` y llama a `POST /infiniti/api/v1/cart` del addon reenviando cookie/host/proto; devuelve `cartUrl` y totales autoritativos.
- Cotizaciones (`/api/v1/quotes`) y retazos (`/api/v1/offcuts`): no incluidos en esta fase; el addon ya modela `infiniti.offcut` y el catálogo los expone.
- Cliente Odoo aislado en `server/odoo/client.ts` (timeout, errores tipados, token interno).
- Pendiente de endurecimiento para producción: rate limit y límite de body en el BFF/proxy, CSP y TLS en el borde.
- Detalle de contrato, seguridad, variables y despliegue en [`06-decision-arquitectura-odoo.md`](./06-decision-arquitectura-odoo.md) y [`07-despliegue-docker.md`](./07-despliegue-docker.md).

## Pruebas y calidad

- Vitest en `src/core/__tests__/` (53 tests) y `server/app.test.ts` (10 tests; 63 en total):
  - catálogo/estado por defecto y rechazo de catálogos inválidos, incluida la validación de `boardSizes` y `listBoardSizes`;
  - validación de rangos, holguras (`>= 3 mm`), materiales desconocidos, cajones bajo la inclinación y banco plano;
  - geometría inclinada, maletero, gálibo de frentes y determinismo;
  - peso/precio con casos conocidos y redondeo en centavos;
  - nesting: agrupación, kerf, veta bloqueada vs `allowGrainRotation`, retazos, piezas demasiado grandes, orden estable, elección/combinación de variantes de tablero por coste y desperdicio, coste explícito/derivado, búsqueda local que reduce tableros y ausencia de solapes/piezas duplicadas;
  - tema: normalización/mezcla de color, luminancia y ratio de contraste WCAG, `ensureContrast`, validación Zod de hex y pilas de fuentes, tokens AA para Odoo por defecto, tema personalizado, primario oscuro y primario claro, y determinismo;
  - BFF: catálogo validado, `Idempotency-Key`, `Origin`, recálculo servidor + reenvío de cookie, configuración inválida sin llamar a Odoo y Odoo caído → 503; tema validado, fallback por caída y por payload inválido, y caché por TTL.
- Criterios funcionales en [`05-acceptance-criteria.md`](./05-acceptance-criteria.md).
- Puerta de CI: `npm run typecheck && npm run test && npm run build && npm run server:build`.
- Verificación de integración real (Docker Compose + Odoo 19): **completada y verificada** (catálogo, carrito, impuestos, `/shop/cart`, idempotencia); evidencia en [`07-despliegue-docker.md`](./07-despliegue-docker.md#3-estado-de-verificación-en-este-entorno).

## Hoja de ruta

- [x] **0. Scaffold y base:** `package.json`, tsconfig, Vitest, skills de agentes, CI local.
- [x] **1. Core determinista:** esquemas Zod, catálogo, solver geométrico, validación, costes/BOM y nesting con tests.
- [x] **2. Configurador 2D/UI:** store Zustand persistido, wizard + modo experto, barra de precio/peso, visor de despiece 2D, import/export JSON.
- [x] **3. 3D y lookdev base:** escena R3F diferida, materiales PBR, cotas, silueta humana, apertura de cajones, liberación de recursos, cámara de encuadre. (Pendiente: texturas KTX2, HDRI y worker de nesting.)
- [x] **4. Comercio:** BFF de catálogo y carrito + addon Odoo `infiniti_configurator` + integración Docker.
- [x] **5. Verificación en vivo:** `docker compose up` ejecutado contra Odoo 19 real, addon instalado/actualizado, pedido `S00001` creado con impuestos, `/shop/cart` e idempotencia comprobados. Ajustes aplicados para Odoo 19 (manifiesto, `models.Constraint`, API de carrito).
- [ ] **6. Fase 2:** inventario de retazos en UI, GLB/USDZ, comparativa de dos muebles, rate limit/CSP de producción.

## Estado actual del repositorio

- `src/core/`: esquemas Zod (incluidas variantes de tablero), catálogo, geometría, validación, BOM/costes con cantos por tipo, nesting guillotina con cartera de 112 estrategias + búsqueda local determinista y selección por coste/desperdicio entre variantes/lotes de tablero, y tests (63 en total).
- `src/scene/FurnitureScene.tsx`: render R3F con paneles PBR, cotas, silueta humana y liberación de recursos.
- `src/ui/`: store Zustand, App, workspace, controles wizard/experto, inspector, visor 2D de despiece, barra de carrito y `theme.ts` (variables CSS del tema Odoo).
- `src/integration/api.ts`: cliente HTTP tipado del BFF con validación Zod y errores uniformes (catálogo, tema y carrito).
- `server/`: BFF Hono (`config.ts`, `app.ts`, `index.ts`, `odoo/client.ts`) con 10 tests; `server:build` genera un bundle ESM autocontenido.
- `odoo/addons/infiniti_configurator/` (v1.4.0): addon Odoo 19 con modelos `infiniti.material`, `infiniti.board.size` (varios tamaños/lotes por material), `infiniti.edgeband`, `infiniti.hardware`, `infiniti.settings`, `infiniti.offcut`, `infiniti.configuration`; hook de semilla, API interna con token, vistas, accesos y migraciones versionadas.
- Docker: `Dockerfile.web`, `Dockerfile.server`, `docker/nginx.conf`, `docker-compose.yml`, `.env.example` y `docs/07-despliegue-docker.md`.
- **Integración verificada:** despliegue local activo en `http://localhost:8080/configurador/` con Odoo 19 real; catálogo 200 con 7 materiales, 15 variantes de tablero y cantos, carrito con pedido `S00001` (`278.01` + `41.70` = `319.71` y línea posterior `286.99` + `43.05` = `330.04` con cantos por tipo) e idempotencia comprobada. La BD nueva usa USD e impuesto del 15 % por defecto (configurable en Odoo). **Tema (FIX-004):** `/api/v1/theme` sirve la paleta y fuentes del Website activo (`odoo-theme-<sha1>`), con fallback al tema Odoo 19; cambiar el color primario en Odoo se refleja en `/configurador/` al recargar sin rebuild y mantiene contraste AA. **Tableros (FIX-005):** el addon v1.4.0 expone `boardSizes[]` por material; el optimizador elige o combina variantes/lotes por coste y desperdicio, y el despiece muestra la variante/lote elegido (capturas regeneradas, pedido `S00006`).
