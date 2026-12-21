# AGENTS.md — Configurador Paramétrico de Muebles y Despiece

## Propósito
Desarrollar una aplicación web de parametrización 3D de muebles a medida (inspirada en Plykit, con arquetipos tipo armario bajo escalera/inclinado y banco/mueble bajo), cotización en tiempo real y optimización de despiece/cortes por material.

## Reglas de arquitectura (estrictas)
1. **Separación de capas:**
   - `src/core/`: TypeScript puro. Prohibido importar `react`, `three`, `@react-three/*` o APIs del DOM.
   - `src/scene/`: renderizado Three.js / React Three Fiber, materiales PBR, iluminación, cotas 3D, silueta de escala y exportación GLB.
   - `src/ui/`: wizard de pasos, modo experto, selectores de material, barra inferior fija de precio/peso y visor de despiece 2D.
   - `src/integration/`: cliente HTTP del BFF; sin secretos ni llamadas directas a Odoo.
   - `server/`: BFF (Hono) que valida/recalcula con `src/core` y habla con Odoo; sin React ni Three.
   - `odoo/`: addon propio de Fase 2 (`infiniti_configurator`).
2. **Comercio (ADR-001, `docs/06-decision-arquitectura-odoo.md`):** configurador como app web independiente; Odoo es la fuente de verdad de catálogo, impuestos, pedidos, pagos y facturas. El navegador nunca recibe credenciales de Odoo ni fija precios: el BFF recalcula con `src/core`.
3. **Determinismo:** el mismo estado JSON debe producir siempre la misma geometría, precio, peso y plan de corte.
4. **Validación antes de renderizar:** toda entrada debe pasar por validación de rangos y colisiones en `src/core/`.

## Límites técnicos y calidad
- Objetivo de rendimiento: 60 FPS en escritorio, fluido en móvil.
- **Gestión de memoria WebGL:** todo `BufferGeometry`, `Material`, `Texture` y `WebGLRenderTarget` creado manualmente debe liberarse en desmontaje.
- **Tableros y despiece:** soportar tableros base por defecto de `2400 × 3050 mm`, dimensiones variables por lote, `kerfMm`, dirección de veta (`grain`) y reutilización de sobrantes/retazos (`offcuts`).

## Convenciones
- Unidades internas del motor de corte: milímetros (`mm`). Unidades de UI: `cm` o `mm` según configuración.
- Preferir cambios pequeños, tipado estricto y pruebas unitarias en `src/core/`.
