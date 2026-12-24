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
