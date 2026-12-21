# 03 — Arquitectura del sistema

## Flujo de datos
1. Estado en Zustand (`src/ui/store.ts`) valida con `schema.ts`.
2. `src/core/bom.ts` genera piezas, cotas y advertencias.
3. `src/core/nesting.ts` calcula tableros (`2400 × 3050 mm` o retazos), aprovechamiento y sobrantes.
4. `src/scene/` renderiza mallas con biseles, PBR, cotas y animación.
5. `src/ui/` muestra barra de pasos, materiales, precio/peso, JSON/GLB y plano 2D de cortes.

## Web Workers
- Ejecutar `optimizeCutList` en un Worker cuando el lote supere ~150 piezas para no bloquear el hilo principal.
