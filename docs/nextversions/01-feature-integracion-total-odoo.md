# Feature: Fabricación de muebles con despiece en Odoo 19 Community

## Objetivo
Gestionar la fabricación bajo demanda de muebles vendidos, con variantes, materiales registrados como productos, despiece adjunto, distribución de operaciones por tipo de material y asignación a empleados.

## Diagrama de proceso (Mermaid)

```mermaid
flowchart TD
 A[Registrar pedido de venta: mueble y variante] --> B[Confirmar venta]
 B --> C{¿Requiere fabricación?}
 C -- No --> Z[Preparar entrega desde inventario]
 C -- Sí --> D[Generar orden de fabricación mediante ruta configurada]
 D --> E[Recuperar lista de materiales de la variante]
 E --> F[Consultar despiece del módulo existente]
 F --> G[Guardar copia y adjuntar despiece a fabricación]
 G --> H[Validar disponibilidad de materiales]
 H --> I[Planificar operaciones y centros de trabajo]
 I --> J{Tipo de material / operación}
 J --> K[Centro: Melamina]
 J --> L[Centro: MDF / Madera / Metal]
 J --> M[Centro: Ensamblaje / Acabados]
 K --> N[Órdenes de trabajo]
 L --> N
 M --> N
 N --> O[Asignar empleado responsable]
 O --> P[Iniciar y registrar trabajo]
 P --> Q{¿Operaciones completas?}
 Q -- No --> P
 Q -- Sí --> R[Registrar consumos y finalizar fabricación]
 R --> S[Ingresar mueble terminado en inventario]
 S --> Z
 Z --> T[Entregar al cliente]
```

> Nota: el flujo representa requisitos funcionales. La generación de órdenes desde ventas depende de rutas y abastecimiento configurados. La distribución dinámica por material, la copia del despiece y la asignación persistente a empleados requieren integración o extensión personalizada.

## Módulos estándar Community

| Módulo | Uso |
|---|---|
| Ventas (`sale_management`) | Pedido y variante del mueble |
| Inventario (`stock`) | Materiales y producto terminado |
| Manufactura (`mrp`) | Lista de materiales, fabricación, operaciones y centros de trabajo |
| Empleados (`hr`) | Catálogo de empleados |
| Contactos (`contacts`) | Datos del cliente |
| Despiece (existente) | Piezas, dimensiones y materiales; no se reconstruye |

No se contempla Enterprise ni módulos de terceros.

## Entidades y datos

### Material (`product.product`)
- Código interno, nombre, categoría, unidad de medida, coste, existencias y tipo de material.
- Ejemplos: plancha de melamina, MDF, canto PVC, tornillos, bisagras.

### Mueble (`product.template` / `product.product`)
- Modelo, variantes por tamaño, color y material, código, ruta de fabricación y lista de materiales.
- Cada variante fabricable debe tener despiece válido.

### Despiece (módulo existente)
- Mueble, variante, pieza, producto material, cantidad, largo, ancho, espesor y observaciones.
- Se adjunta una copia inmutable del documento utilizado a la fabricación, preferentemente PDF.

### Lista de materiales (`mrp.bom`)
- Componentes como productos, cantidades, operaciones y aplicación a variantes.
- Distinguir consumo de materias primas de piezas de corte: una pieza geométrica no implica necesariamente un producto inventariable independiente.

### Fabricación (`mrp.production`)
- Pedido origen, producto/variante, cantidad, lista de materiales, despiece adjunto, estado, componentes y operaciones.

### Orden de trabajo (`mrp.workorder`)
- Operación, centro de trabajo, empleado responsable (extensión si es necesario), fechas, tiempo y estado.

## Reglas funcionales

- **RF-01:** Toda variante fabricable tendrá un despiece asociado.
- **RF-02:** El despiece será consultable desde la fabricación.
- **RF-03:** Al generar la fabricación se recuperará el despiece correspondiente.
- **RF-04:** Se adjuntará una copia, preferiblemente PDF.
- **RF-05:** Cambios posteriores del original no modificarán el documento histórico.
- **RF-06:** Cada material de despiece estará vinculado a un producto de inventario.
- **RF-07:** Identificar el tipo de material requerido.
- **RF-08:** Dirigir operaciones al centro de trabajo correspondiente.
- **RF-09:** Una fabricación podrá involucrar varios centros.
- **RF-10:** Consultar trabajos pendientes y en ejecución por centro.
- **RF-11:** Mantener la relación entre operaciones y fabricación origen.
- **RF-12:** Permitir asignar un empleado responsable por trabajo.
- **RF-13:** Permitir varias órdenes asignadas a un empleado.
- **RF-14:** Filtrar trabajos por empleado y centro.
- **RF-15:** Registrar inicio y finalización de operaciones.
- **RF-16:** Consultar avance de fabricación.
- **RF-17:** Finalizar la fabricación tras completar operaciones requeridas y registrar consumos.

## Centros de trabajo propuestos

| Centro | Operación típica |
|---|---|
| Producción Melamina | Corte y preparación |
| Producción MDF | Corte y preparación |
| Producción Madera | Transformación de madera |
| Producción Metal | Estructuras metálicas |
| Ensamblaje | Armado |
| Acabados | Canteado y terminaciones |

Las operaciones predefinidas pueden configurarse en la lista de materiales. Elegir dinámicamente operaciones según cada línea del despiece es una personalización.

## Estados funcionales deseados

Pendiente → Planificada → Asignada → En proceso → Finalizada; Cancelada como salida alternativa. Son estados de negocio propuestos, no necesariamente estados técnicos nativos de Odoo.

## Flujo de ejemplo

Pedido: escritorio ejecutivo, 140 cm, nogal, melamina 18 mm.
1. Confirmar pedido de venta.
2. Crear orden de fabricación mediante abastecimiento configurado.
3. Obtener BOM y despiece de la variante.
4. Adjuntar copia del despiece a la orden.
5. Planificar corte de melamina, canteado y ensamblaje en sus centros.
6. Asignar responsables y registrar avances.
7. Completar operaciones, registrar consumos e ingresar escritorio terminado al inventario.
8. Preparar y entregar pedido.

## Criterios de aceptación

- [ ] Materiales y muebles registrados como productos.
- [ ] Variantes configuradas y vinculadas a despiece.
- [ ] Pedido fabricable origina orden mediante ruta correcta.
- [ ] Despiece histórico adjunto a la fabricación.
- [ ] Materiales asociados a productos y consumos trazables.
- [ ] Operaciones distribuidas por centros según material.
- [ ] Empleados asignables y avance registrable.
- [ ] Fabricación y existencias actualizadas al finalizar.
- [ ] Trazabilidad entre venta, fabricación, despiece, operaciones y entrega.

## Alcance de desarrollo

**Configuración estándar:** productos, variantes, BOM, rutas de fabricación, centros de trabajo, órdenes de fabricación, inventario y operaciones.

**Integración personalizada:** enlace al despiece existente, copia y adjunto de versión histórica, traducción del despiece a operaciones/centros cuando no estén predefinidos, responsable persistente por orden de trabajo y filtros de seguimiento.

**Restricción:** únicamente módulos base de Odoo 19 Community y extensión del módulo de despiece ya instalado; sin Enterprise.

## Referencias

- [Odoo 19: listas de materiales](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html)
- [Odoo 19: variantes en listas de materiales](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/advanced_configuration/product_variants.html)
- [Odoo 19: centros de trabajo](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/advanced_configuration/using_work_centers.html)
- [Odoo 19: fabricación de un paso](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/one_step_manufacturing.html)
