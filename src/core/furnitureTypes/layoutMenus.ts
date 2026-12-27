import type { FieldSpec, MenuStepSpec } from "./menuTypes";
import { cabinetMaterialFields } from "./defaultMenus";

const doorModeOptions = [
  { value: "none", label: "Sin puertas", ariaLabel: "Sin puertas" },
  { value: "horizontal", label: "Horizontal", ariaLabel: "Puertas por división horizontal" },
  { value: "vertical", label: "Vertical", ariaLabel: "Puertas por división vertical" },
] as const;

const doorOpeningOptions = [
  { value: "left", label: "Izquierda", ariaLabel: "Apertura de puerta izquierda" },
  { value: "right", label: "Derecha", ariaLabel: "Apertura de puerta derecha" },
  { value: "up", label: "Arriba", ariaLabel: "Apertura de puerta arriba" },
  { value: "down", label: "Abajo", ariaLabel: "Apertura de puerta abajo" },
] as const;

const doorStyleOptions = [
  { value: "hinged", label: "Batientes", ariaLabel: "Puertas batientes" },
  { value: "sliding", label: "Corredizas", ariaLabel: "Puertas corredizas" },
] as const;

const supportTypeOptions = [
  { value: "sides", label: "Laterales", ariaLabel: "Soportes laterales" },
  { value: "legs", label: "Patas", ariaLabel: "Patas" },
  { value: "pedestal", label: "Cajonera", ariaLabel: "Soporte con cajonera" },
] as const;

const pedestalSideOptions = [
  { value: "left", label: "Izquierda", ariaLabel: "Cajonera a la izquierda" },
  { value: "right", label: "Derecha", ariaLabel: "Cajonera a la derecha" },
] as const;

const bayModuleOptions = [
  { value: "shelf", label: "Repisas", ariaLabel: "Módulo de repisas" },
  { value: "hang", label: "Colgar", ariaLabel: "Módulo de colgar" },
  { value: "drawers", label: "Cajones", ariaLabel: "Módulo de cajones" },
  { value: "shoe", label: "Zapatero", ariaLabel: "Módulo de zapatero" },
] as const;

function dimensionsFields(corner: boolean): FieldSpec[] {
  if (corner) {
    return [
      { key: "dimensions.runACm", label: "Tramo A", kind: "number", unit: "cm", minLimit: "minWidthCm", maxLimit: "maxWidthCm", required: true },
      { key: "dimensions.runBCm", label: "Tramo B", kind: "number", unit: "cm", minLimit: "minWidthCm", maxLimit: "maxWidthCm", required: true },
      { key: "dimensions.depthACm", label: "Fondo tramo A", kind: "number", unit: "cm", minLimit: "minDepthCm", maxLimit: "maxDepthCm", required: true },
      { key: "dimensions.depthBCm", label: "Fondo tramo B", kind: "number", unit: "cm", minLimit: "minDepthCm", maxLimit: "maxDepthCm", required: true },
      { key: "dimensions.heightCm", label: "Alto total", hint: "Misma altura en ambos tramos", kind: "number", unit: "cm", minLimit: "minHeightCm", maxLimit: "maxHeightCm", mirrorTo: ["dimensions.heightLeftCm", "dimensions.heightRightCm"], required: true },
      { key: "dimensions.angleDeg", label: "Ángulo de encuentro", kind: "integer", min: 45, max: 135, required: true },
    ];
  }
  return [
    { key: "dimensions.widthCm", label: "Ancho total", kind: "number", unit: "cm", minLimit: "minWidthCm", maxLimit: "maxWidthCm", required: true },
    { key: "dimensions.depthCm", label: "Fondo", kind: "number", unit: "cm", minLimit: "minDepthCm", maxLimit: "maxDepthCm", required: true },
    { key: "dimensions.heightCm", label: "Alto total", hint: "Misma altura en todos los módulos", kind: "number", unit: "cm", minLimit: "minHeightCm", maxLimit: "maxHeightCm", mirrorTo: ["dimensions.heightLeftCm", "dimensions.heightRightCm"], required: true },
  ];
}

function doorsFields(): FieldSpec[] {
  return [
    { key: "params.doors.mode", label: "Puertas", kind: "segmented", options: doorModeOptions },
    { key: "params.doors.style", label: "Tipo de puerta", kind: "segmented", options: doorStyleOptions, visibleWhen: { field: "params.doors.mode", op: "neq", value: "none" } },
    { key: "params.doors.opening", label: "Sentido de apertura", kind: "segmented", options: doorOpeningOptions, visibleWhen: { all: [{ field: "params.doors.mode", op: "neq", value: "none" }, { field: "params.doors.style", op: "eq", value: "hinged" }] } },
  ];
}

function topFields(): FieldSpec[] {
  return [
    { key: "params.topCompartment.enabled", label: "Añadir maletero superior", kind: "toggle", hint: "Solo aplica a muebles altos bajo pendiente." },
    { key: "params.topCompartment.heightCm", label: "Alto del maletero", kind: "number", unit: "cm", minLimit: "minTopCompartmentHeightCm", maxLimit: "maxTopCompartmentHeightCm", visibleWhen: { field: "params.topCompartment.enabled", op: "eq", value: true } },
  ];
}

function materialsStep(): MenuStepSpec {
  return {
    id: "materiales",
    title: "Materiales",
    hint: "Tableros y herrajes.",
    fields: cabinetMaterialFields(),
    note: "Tableros, respaldo y herrajes se recalculan en el servidor con el catálogo de Odoo.",
  };
}

function baseSteps(
  dimensions: FieldSpec[],
  interior: FieldSpec[],
  options: { interiorTitle?: string; interiorHint?: string; extraSteps?: MenuStepSpec[]; doorStep?: boolean } = {}
): MenuStepSpec[] {
  const steps: MenuStepSpec[] = [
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
      hint: "Medidas generales del mueble.",
      sequence: 10,
      fields: dimensions,
    },
    {
      id: "interior",
      title: options.interiorTitle ?? "Distribución",
      hint: options.interiorHint ?? "Módulos, repisas, cajones y soportes.",
      sequence: 20,
      fields: [
        ...interior,
        {
          key: "params.interior.drawerTypeId",
          label: "Tipo de cajón",
          kind: "select",
          optionsSource: "drawerTypes",
        },
      ],
    },
  ];
  if (options.doorStep) {
    steps.push({
      id: "puertas",
      title: "Puertas y frentes",
      hint: "Tipo de puerta y sentido de apertura.",
      sequence: 30,
      optional: true,
      fields: doorsFields(),
    });
  }
  steps.push({ ...materialsStep(), sequence: options.doorStep ? 40 : 30 });
  for (const [index, extra] of (options.extraSteps ?? []).entries()) {
    steps.push({ ...extra, sequence: 35 + index * 10 });
  }
  steps.push({
    id: "resumen",
    title: "Resumen",
    hint: "Vista y comprobaciones.",
    sequence: 90,
    fixedMode: "end",
    presentation: "summary",
    fields: [],
  });
  return steps;
}

function organizerSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      { key: "params.interior.columnsCount", label: "Columnas", kind: "integer", min: 1, max: 8 },
      { key: "params.interior.rowsCount", label: "Filas", kind: "integer", min: 1, max: 8 },
      { key: "params.interior.cubbiesCount", label: "Cubos abiertos", hint: "Número de cubos visibles de la grilla", kind: "integer", min: 0, max: 64 },
      { key: "params.interior.shelvesCount", label: "Repisas interiores", kind: "integer", minLimit: "minShelves", maxLimit: "maxShelves" },
      { key: "params.interior.verticalDivisionsPerShelf", label: "Divisiones verticales", kind: "integer", minLimit: "minVerticalDivisionsPerShelf", maxLimit: "maxVerticalDivisionsPerShelf" },
      { key: "params.interior.drawersCount", label: "Cajones", kind: "integer", minLimit: "minDrawers", maxLimit: "maxDrawers" },
      { key: "params.interior.drawerGapMm", label: "Holgura entre frentes", kind: "number", unit: "mm", step: 0.5, minLimit: "minDrawerGapMm", maxLimit: "maxDrawerGapMm" },
      { key: "params.interior.lightEnabled", label: "Luces LED", hint: "Kit de iluminación LED interior como insumo adicional", kind: "toggle" },
      ...doorsFields(),
    ],
    { interiorTitle: "Grilla y módulos", interiorHint: "Columnas, filas, cubos, repisas y frentes." }
  );
}

function nightstandSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      { key: "params.interior.drawersCount", label: "Cajones", kind: "integer", minLimit: "minDrawers", maxLimit: "maxDrawers" },
      { key: "params.interior.shelvesCount", label: "Repisas", kind: "integer", minLimit: "minShelves", maxLimit: "maxShelves" },
      { key: "params.interior.drawerGapMm", label: "Holgura entre frentes", kind: "number", unit: "mm", step: 0.5, minLimit: "minDrawerGapMm", maxLimit: "maxDrawerGapMm" },
      { key: "params.interior.nicheEnabled", label: "Nicho abierto", hint: "Hueco superior sin frente", kind: "toggle" },
      { key: "params.interior.nicheHeightCm", label: "Alto del nicho", kind: "number", unit: "cm", min: 8, max: 80, visibleWhen: { field: "params.interior.nicheEnabled", op: "eq", value: true } },
      { key: "params.interior.supportType", label: "Soporte", kind: "segmented", options: supportTypeOptions },
      { key: "params.interior.legHeightCm", label: "Alto de patas", kind: "number", unit: "cm", min: 5, max: 40, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "legs" } },
      { key: "params.interior.plinthHeightCm", label: "Alto del zócalo", kind: "number", unit: "cm", min: 0, max: 25, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "sides" } },
      { key: "params.interior.wallMounted", label: "Fijación a pared", hint: "Mueble colgado sin patas", kind: "toggle" },
      { key: "params.interior.cableGrommetEnabled", label: "Pasacables", kind: "toggle" },
      { key: "params.interior.lightEnabled", label: "Luces LED", hint: "Kit de iluminación LED interior como insumo adicional", kind: "toggle" },
      ...doorsFields(),
    ],
    { interiorTitle: "Cajones, nicho y soporte" }
  );
}

function dresserSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      { key: "params.interior.columnsCount", label: "Columnas de cajones", kind: "integer", min: 1, max: 6 },
      { key: "params.interior.drawersPerColumn", label: "Cajones por columna", kind: "integer", min: 1, max: 8 },
      { key: "params.interior.drawerGapMm", label: "Holgura entre frentes", kind: "number", unit: "mm", step: 0.5, minLimit: "minDrawerGapMm", maxLimit: "maxDrawerGapMm" },
      { key: "params.interior.mirrorEnabled", label: "Espejo de apoyo", kind: "toggle" },
      { key: "params.interior.lightEnabled", label: "Luces LED", hint: "Kit de iluminación LED interior como insumo adicional", kind: "toggle" },
      { key: "params.interior.supportType", label: "Soporte", kind: "segmented", options: supportTypeOptions },
      { key: "params.interior.legHeightCm", label: "Alto de patas", kind: "number", unit: "cm", min: 5, max: 40, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "legs" } },
      { key: "params.interior.plinthHeightCm", label: "Alto del zócalo", kind: "number", unit: "cm", min: 0, max: 25, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "sides" } },
    ],
    { interiorTitle: "Cajones y espejo", interiorHint: "Filas, columnas de cajones y espejo opcional." }
  );
}

function shoeRackSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      { key: "params.interior.shoeLevels", label: "Niveles para calzado", kind: "integer", min: 1, max: 8 },
      { key: "params.interior.shoeTilted", label: "Niveles inclinados", kind: "toggle" },
      { key: "params.interior.benchEnabled", label: "Banco superior", kind: "toggle" },
      { key: "params.interior.benchHeightCm", label: "Alto del banco", kind: "number", unit: "cm", min: 30, max: 55, visibleWhen: { field: "params.interior.benchEnabled", op: "eq", value: true } },
      { key: "params.interior.towerEnabled", label: "Torre vertical", kind: "toggle" },
      ...doorsFields(),
    ],
    { interiorTitle: "Niveles, banco y puertas", doorStep: false }
  );
}

function deskSteps(vanity: boolean): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      { key: "params.interior.supportType", label: "Soporte", kind: "segmented", options: supportTypeOptions },
      { key: "params.interior.pedestalSide", label: "Lado de la cajonera", kind: "segmented", options: pedestalSideOptions, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "pedestal" } },
      { key: "params.interior.pedestalDrawers", label: "Cajones de cajonera", kind: "integer", min: 1, max: 6, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "pedestal" } },
      { key: "params.interior.kneeSpaceWidthCm", label: "Hueco de piernas (ancho)", kind: "number", unit: "cm", min: 35, max: 120 },
      { key: "params.interior.kneeSpaceHeightCm", label: "Hueco de piernas (alto)", kind: "number", unit: "cm", min: 55, max: 90 },
      { key: "params.interior.modestyPanelEnabled", label: "Panel frontal / falda", kind: "toggle" },
      { key: "params.interior.cableGrommetEnabled", label: "Pasacables", kind: "toggle" },
      { key: "params.interior.legHeightCm", label: "Alto de patas", kind: "number", unit: "cm", min: 5, max: 80, visibleWhen: { field: "params.interior.supportType", op: "eq", value: "legs" } },
      ...(vanity
        ? ([
            { key: "params.interior.mirrorEnabled", label: "Espejo", kind: "toggle" },
            { key: "params.interior.lightEnabled", label: "Luces LED", hint: "Tira LED bajo el espejo como insumo adicional", kind: "toggle" },
            { key: "params.interior.drawersCount", label: "Cajones laterales", kind: "integer", minLimit: "minDrawers", maxLimit: "maxDrawers" },
            { key: "params.interior.nicheEnabled", label: "Nicho abierto", kind: "toggle" },
          ] as FieldSpec[])
        : []),
    ],
    {
      interiorTitle: vanity ? "Tablero, espejo y cajones" : "Tablero, soportes y hueco",
    }
  );
}

function closetSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(false),
    [
      {
        key: "params.bays",
        label: "Bahías del closet",
        hint: "Ancho y módulos interiores de cada bahía; la suma no puede superar el ancho total.",
        kind: "repeatable",
        itemLabel: "Bahía",
        defaultItem: { id: "bahia", widthCm: 80, modules: ["shelf", "hang"] },
        itemFields: [
          { key: "widthCm", label: "Ancho de la bahía", kind: "number", unit: "cm", min: 30, max: 200, step: 1, required: true },
          { key: "modules", label: "Módulos", kind: "segmented", multiple: true, options: bayModuleOptions },
        ],
      },
      { key: "params.interior.hangingRodEnabled", label: "Incluir barras de colgar", kind: "toggle" },
      { key: "params.interior.lightEnabled", label: "Luces LED", hint: "Kit de iluminación LED interior como insumo adicional", kind: "toggle" },
    ],
    { interiorTitle: "Bahías y módulos", interiorHint: "Configura cada bahía y sus módulos interiores.", doorStep: true }
  );
}

function cornerSteps(): MenuStepSpec[] {
  return baseSteps(
    dimensionsFields(true),
    [
      { key: "params.interior.shelvesCount", label: "Repisas por tramo", kind: "integer", minLimit: "minShelves", maxLimit: "maxShelves" },
      { key: "params.interior.verticalDivisionsPerShelf", label: "Divisiones verticales", kind: "integer", minLimit: "minVerticalDivisionsPerShelf", maxLimit: "maxVerticalDivisionsPerShelf" },
      { key: "params.interior.drawersCount", label: "Cajones", kind: "integer", minLimit: "minDrawers", maxLimit: "maxDrawers" },
      { key: "params.interior.drawerGapMm", label: "Holgura entre frentes", kind: "number", unit: "mm", step: 0.5, minLimit: "minDrawerGapMm", maxLimit: "maxDrawerGapMm" },
      { key: "params.interior.cornerModuleEnabled", label: "Módulo de esquina", kind: "toggle" },
      { key: "params.interior.cornerPostEnabled", label: "Poste de esquina", kind: "toggle" },
      ...doorsFields(),
    ],
    { interiorTitle: "Tramos y esquina" }
  );
}

export function createLayoutDefaultMenuSteps(typeCode: string): MenuStepSpec[] {
  switch (typeCode) {
    case "organizer":
      return organizerSteps();
    case "nightstand":
      return nightstandSteps();
    case "dresser":
      return dresserSteps();
    case "shoe_rack":
      return shoeRackSteps();
    case "desk":
      return deskSteps(false);
    case "vanity":
      return deskSteps(true);
    case "closet":
      return closetSteps();
    case "corner_cabinet":
      return cornerSteps();
    default:
      return [];
  }
}
