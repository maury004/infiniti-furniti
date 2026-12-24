# 05 — Criterios de aceptación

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
