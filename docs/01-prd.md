# 01 — PRD (Product Requirements Document)

## Objetivo
Construir un configurador paramétrico de muebles a medida con nivel visual realista, flujo guiado tipo Plykit + modo experto, cálculo de precio/peso en vivo y despiece optimizado por tablero.

## Arquetipos de muebles (MVP)
- **Armario bajo escalera / inclinación lateral (`under_stairs_cabinet`):** alturas izquierda y derecha independientes, maletero superior opcional, repisas y cajones exteriores.
- **Banco / mueble bajo (`custom_bench`):** ancho, fondo, alto, cajones, repisas y opción de cojín/tapa.

## Alcance MVP
- Wizard paso a paso (`< 3/13 ANCHO >`) + toggle a modo completo.
- Inclinación por alturas laterales y/o ángulo.
- Materiales por zona (primario, secundario, herrajes) con código/nombre, espesor, densidad y precio por m².
- Cotas 3D activables, silueta humana de referencia (175 cm) y animación abrir/cerrar cajones/puertas.
- Cálculo de precio estimado, peso aproximado (kg) y despiece guillotina con tableros `2400 × 3050 mm` + retazos.

## Fase 2
- Exportación `GLB`/`USDZ` (AR), ficha técnica PDF, comparativa de 2 muebles lado a lado y persistencia de inventario de retazos en BD.
