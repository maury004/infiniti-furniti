import type { FieldSpec, MenuStepSpec } from "./menuTypes";

interface CabinetMenuOptions {
  flat: boolean;
}

function cabinetDimensionFields(flat: boolean): FieldSpec[] {
  const fields: FieldSpec[] = [
    {
      key: "dimensions.widthCm",
      label: "Ancho total",
      kind: "number",
      unit: "cm",
      minLimit: "minWidthCm",
      maxLimit: "maxWidthCm",
      required: true,
    },
    {
      key: "dimensions.depthCm",
      label: "Fondo",
      kind: "number",
      unit: "cm",
      minLimit: "minDepthCm",
      maxLimit: "maxDepthCm",
      required: true,
    },
  ];

  if (flat) {
    fields.push({
      key: "dimensions.heightLeftCm",
      label: "Alto",
      hint: "Misma altura en ambos lados",
      kind: "number",
      unit: "cm",
      minLimit: "minHeightCm",
      maxLimit: "maxHeightCm",
      mirrorTo: ["dimensions.heightRightCm"],
      required: true,
    });
  } else {
    fields.push(
      {
        key: "dimensions.heightLeftCm",
        label: "Alto lado izquierdo",
        kind: "number",
        unit: "cm",
        minLimit: "minHeightCm",
        maxLimit: "maxHeightCm",
        required: true,
      },
      {
        key: "dimensions.heightRightCm",
        label: "Alto lado derecho",
        hint: "Lado bajo: allí se apilan los cajones",
        kind: "number",
        unit: "cm",
        minLimit: "minHeightCm",
        maxLimit: "maxHeightCm",
        required: true,
      }
    );
  }
  return fields;
}

const doorModeOptions = [
  { value: "none", label: "Sin puertas", ariaLabel: "Sin puertas" },
  {
    value: "horizontal",
    label: "Horizontal",
    ariaLabel: "Puertas por división horizontal",
  },
  {
    value: "vertical",
    label: "Vertical",
    ariaLabel: "Puertas por división vertical",
  },
] as const;

const doorOpeningOptions = [
  { value: "left", label: "Izquierda", ariaLabel: "Apertura de puerta izquierda" },
  { value: "right", label: "Derecha", ariaLabel: "Apertura de puerta derecha" },
  { value: "up", label: "Arriba", ariaLabel: "Apertura de puerta arriba" },
  { value: "down", label: "Abajo", ariaLabel: "Apertura de puerta abajo" },
] as const;

const backPanelThicknessModeOptions = [
  { value: "same", label: "Igual al mueble", ariaLabel: "Espesor igual al mueble" },
  { value: "custom", label: "Personalizado", ariaLabel: "Espesor personalizado" },
] as const;

function cabinetInteriorFields(): FieldSpec[] {
  return [
    {
      key: "params.interior.shelvesCount",
      label: "Repisas",
      hint: "Balda horizontal en el cuerpo principal",
      kind: "integer",
      minLimit: "minShelves",
      maxLimit: "maxShelves",
    },
    {
      key: "params.interior.verticalDivisionsPerShelf",
      label: "Divisiones verticales por división horizontal",
      hint: "Se aplican al nivel inferior, a cada vano entre repisas y al maletero",
      kind: "integer",
      minLimit: "minVerticalDivisionsPerShelf",
      maxLimit: "maxVerticalDivisionsPerShelf",
    },
    {
      key: "params.interior.drawersCount",
      label: "Cajones",
      hint: "Un kit de herraje por cajón",
      kind: "integer",
      minLimit: "minDrawers",
      maxLimit: "maxDrawers",
    },
    {
      key: "params.doors.mode",
      label: "Puertas",
      kind: "segmented",
      options: doorModeOptions,
    },
    {
      key: "params.doors.opening",
      label: "Sentido de apertura",
      kind: "segmented",
      options: doorOpeningOptions,
      visibleWhen: { field: "params.doors.mode", op: "neq", value: "none" },
    },
    {
      key: "params.interior.drawerTypeId",
      label: "Tipo de cajón",
      kind: "select",
      optionsSource: "drawerTypes",
    },
    {
      key: "params.interior.drawerGapMm",
      label: "Holgura entre frentes",
      kind: "number",
      unit: "mm",
      step: 0.5,
      minLimit: "minDrawerGapMm",
      maxLimit: "maxDrawerGapMm",
    },
    {
      key: "viewport.openFactor",
      label: "Abrir cajones (vista)",
      kind: "number",
      unit: "percent",
      min: 0,
      max: 1,
      step: 0.05,
      enabledWhen: { field: "params.interior.drawersCount", op: "gt", value: 0 },
    },
    {
      key: "viewport.openDoorsFactor",
      label: "Abrir puertas (vista)",
      kind: "number",
      unit: "percent",
      min: 0,
      max: 1,
      step: 0.05,
      visibleWhen: { field: "params.doors.mode", op: "neq", value: "none" },
      hint: "Solo afecta a la animación de la escena 3D; no cambia medidas, despiece ni precio.",
    },
  ];
}

export function cabinetMaterialFields(): FieldSpec[] {
  return [
    {
      key: "materials.primaryId",
      label: "Tablero principal (laterales, base, repisas)",
      kind: "material",
      optionsSource: "allowedMaterials",
      showFilterNote: true,
      required: true,
    },
    {
      key: "materials.secondaryId",
      label: "Tablero secundario (cubierta y frentes)",
      kind: "material",
      optionsSource: "allowedMaterials",
      required: true,
    },
    {
      key: "params.backPanel.enabled",
      label: "Incluir respaldo",
      hint: "Opcional: fondo trasero del mueble",
      kind: "toggle",
      lockedWhenArchetypeFlag: "backPanelRequired",
    },
    {
      key: "params.backPanel.materialId",
      label: "Color y tipo de material",
      kind: "select",
      optionsSource: "allowedMaterials",
      visibleWhen: { field: "params.backPanel.enabled", op: "eq", value: true },
      required: true,
    },
    {
      key: "params.backPanel.thicknessMode",
      label: "Espesor del respaldo",
      kind: "segmented",
      options: backPanelThicknessModeOptions,
      visibleWhen: { field: "params.backPanel.enabled", op: "eq", value: true },
    },
    {
      key: "params.backPanel.thicknessMm",
      label: "Espesor personalizado",
      hint: "Habitual para respaldos: 3 mm. Rango permitido 0,5–50 mm.",
      kind: "number",
      unit: "mm",
      min: 0.5,
      max: 50,
      step: 0.5,
      visibleWhen: {
        all: [
          { field: "params.backPanel.enabled", op: "eq", value: true },
          { field: "params.backPanel.thicknessMode", op: "eq", value: "custom" },
        ],
      },
    },
    {
      key: "materials.hardwareId",
      label: "Herraje de cajones",
      kind: "hardware",
      optionsSource: "hardware",
      required: true,
    },
  ];
}

/**
 * Semilla del menú dinámico para los tipos de mueble implementados con el
 * blueprint de armario/banco. Odoo podrá reordenar, ocultar o condicionar
 * estos pasos y campos sin tocar React.
 */
export function createCabinetDefaultMenuSteps(
  options: CabinetMenuOptions
): MenuStepSpec[] {
  return [
    {
      id: "arquetipo",
      title: "Arquetipo",
      hint: "Tipo de mueble a medida.",
      sequence: 0,
      fixedMode: "start",
      presentation: "archetype",
      fields: [],
    },
    {
      id: "dimensiones",
      title: "Dimensiones",
      hint: "Ancho, fondo y alturas.",
      sequence: 10,
      fields: cabinetDimensionFields(options.flat),
      note: "La geometría interna trabaja en milímetros y los frentes de cajón respetan la zona más baja de la cubierta.",
    },
    {
      id: "maletero",
      title: "Maletero",
      hint: "Compartimento superior.",
      sequence: 20,
      optional: true,
      fields: [
        {
          key: "params.topCompartment.enabled",
          label: "Añadir maletero superior",
          hint: "Cierra la cuña superior con una base propia y una tapa inclinada.",
          kind: "toggle",
        },
        {
          key: "params.topCompartment.heightCm",
          label: "Alto del maletero",
          kind: "number",
          unit: "cm",
          minLimit: "minTopCompartmentHeightCm",
          maxLimit: "maxTopCompartmentHeightCm",
          visibleWhen: { field: "params.topCompartment.enabled", op: "eq", value: true },
        },
      ],
      note: "El maletero ocupa la parte alta de la cuña. Si se queda sin hueco útil para el cuerpo inferior, la validación lo marcará como error.",
    },
    {
      id: "interior",
      title: "Interior",
      hint: "Repisas, divisiones verticales, cajones y holguras.",
      sequence: 30,
      fields: cabinetInteriorFields(),
      note: "Las divisiones verticales crean tableros en cada división horizontal y se incluyen en el despiece. La validación bloquea holguras fuera de rango o cajones que no caben bajo la cubierta.",
    },
    {
      id: "materiales",
      title: "Materiales",
      hint: "Tableros y herrajes.",
      sequence: 40,
      fields: cabinetMaterialFields(),
      note: "Cubierta y frentes en el tablero secundario; estructura en el principal. El precio final se recalcula en el servidor con el catálogo de Odoo.",
    },
    {
      id: "resumen",
      title: "Resumen",
      hint: "Vista y comprobaciones.",
      sequence: 50,
      fixedMode: "end",
      presentation: "summary",
      fields: [],
    },
  ];
}
