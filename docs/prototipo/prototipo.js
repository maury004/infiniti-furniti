/* Prototipo visual local: tipos de mueble, selección Tipo → Modelo y menú dinámico.
   No forma parte todavía del core ni del bundle de producción. */

const ICONS = {
  organizer:
    '<rect x="7" y="7" width="34" height="34" rx="2"/><path d="M18.3 7v34M29.7 7v34M7 18.3h34M7 29.7h34"/>',
  closet:
    '<rect x="11" y="4" width="26" height="40" rx="1.5"/><path d="M24 4v40M13 10h22M18 21v5M30 21v5"/><path d="M13 44v2M35 44v2"/>',
  nightstand:
    '<rect x="9" y="14" width="30" height="17" rx="1.5"/><path d="M9 23h30M21 18.5h6M13 31v8M35 31v8"/>',
  corner:
    '<path d="M9 8h15v15h15v17H9Z"/><path d="M9 23h15M24 23v17M16.5 8v15M24 31.5h15"/>',
  desk:
    '<path d="M6 17h36v5H6zM9 22v17M39 22v17M29 27h10v12H29zM29 33h10M32 30h4"/>',
  dresser:
    '<rect x="9" y="9" width="30" height="30" rx="1.5"/><path d="M9 19h30M9 29h30M21 14h6M21 24h6M21 34h6M12 39v4M36 39v4"/>',
  shoe:
    '<rect x="8" y="19" width="32" height="19" rx="1.5"/><path d="M8 25.5h32M8 32h32M13 19v19M35 19v19"/>',
  vanity:
    '<ellipse cx="24" cy="13" rx="11" ry="9"/><path d="M24 22v7M6 29h36M10 29v13M38 29v13M18 35h12M21 33v4M27 33v4"/>',
  under_stairs:
    '<path d="M8 8h16l16 16v16H8Z"/><path d="M8 20h30M8 30h30M18 8v32M28 17v23"/>',
  bench:
    '<rect x="8" y="21" width="32" height="9" rx="1.5"/><path d="M11 30v10M37 30v10M11 35h26"/>',
};

const CATEGORY_STYLE = {
  Organización: { bg: "#f8efe3", ink: "#99632d" },
  Dormitorio: { bg: "#f2ebf2", ink: "#714b67" },
  Trabajo: { bg: "#e9f1f5", ink: "#3f6c87" },
  Especiales: { bg: "#eef3ea", ink: "#587350" },
};

const MODULE_TYPES = [
  { id: "shelf", label: "Repisas", meta: "3 niveles" },
  { id: "hang", label: "Colgar", meta: "1 barra" },
  { id: "drawers", label: "Cajones", meta: "3 cajones" },
  { id: "shoe", label: "Zapatero", meta: "4 pares" },
];

const MATERIALS = [
  { id: "white", label: "Blanco mate", meta: "Melamina 18 mm", color: "#F1EEE7", edge: "#dcd7ce" },
  { id: "oak", label: "Roble natural", meta: "Melamina 18 mm", color: "#C9955C", edge: "#a67642" },
  { id: "graphite", label: "Grafito", meta: "Melamina 18 mm", color: "#56565A", edge: "#3f3f42" },
];

const TYPE_DEFS = [
  {
    id: "organizer",
    name: "Organizador",
    category: "Organización",
    blueprint: "box_layout",
    order: 1,
    desc: "Estantes, cubos y grillas abiertas",
    descLong: "Muebles de almacenamiento abierto con grillas y cubos configurables.",
    capabilities: ["Columnas y filas", "Repisas", "Cajones opcionales", "Puertas", "Fondo y zócalo"],
    models: [
      { id: "organizer_cube_9", name: "Organizador 3 × 3", desc: "Grilla de 9 cubos abiertos", dims: "90 × 35 × 90 cm", dimsObj: { widthCm: 90, depthCm: 35, heightCm: 90 }, price: 189, badge: "Esencial" },
      { id: "organizer_4x2", name: "Organizador 4 × 2 con puertas", desc: "Cubos superiores + puertas inferiores", dims: "120 × 40 × 80 cm", dimsObj: { widthCm: 120, depthCm: 40, heightCm: 80 }, price: 256.5, badge: "Recomendado" },
      { id: "organizer_shelf", name: "Estantería abierta", desc: "5 repisas, líneas limpias", dims: "80 × 30 × 180 cm", dimsObj: { widthCm: 80, depthCm: 30, heightCm: 180 }, price: 214 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto total.", ["Ancho", "Fondo", "Alto"]],
      ["distribution", "Distribución", "Columnas, filas, repisas y cubos.", ["Columnas", "Filas", "Repisas", "Fondo"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "closet",
    name: "Closet",
    category: "Dormitorio",
    blueprint: "modular_closet",
    order: 2,
    desc: "Clósets y vestidores por bahías",
    descLong: "Clósets modulares con bahías repetibles, barras de colgar, cajones y puertas.",
    capabilities: ["Bahías repetibles", "Barras de colgar", "Repisas y cajones", "Zapatero", "Puertas batientes o corredizas"],
    models: [
      {
        id: "closet_2",
        name: "Closet 2 bahías",
        desc: "Compacto para dormitorio principal",
        dims: "160 × 60 × 240 cm",
        dimsObj: { widthCm: 160, depthCm: 60, heightCm: 240 },
        price: 740,
        badge: "Esencial",
        bays: [
          { widthCm: 80, modules: ["shelf", "hang", "drawers"] },
          { widthCm: 80, modules: ["shelf", "hang"] },
        ],
      },
      {
        id: "closet_3",
        name: "Closet 3 bahías",
        desc: "Equilibrio entre colgar, cajones y calzado",
        dims: "240 × 60 × 240 cm",
        dimsObj: { widthCm: 240, depthCm: 60, heightCm: 240 },
        price: 980,
        badge: "Recomendado",
        bays: [
          { widthCm: 80, modules: ["shelf", "hang", "drawers"] },
          { widthCm: 80, modules: ["shelf", "hang", "shoe"] },
          { widthCm: 80, modules: ["shelf", "hang"] },
        ],
      },
      {
        id: "closet_open",
        name: "Vestidor abierto",
        desc: "Sin puertas, visual y ligero",
        dims: "200 × 55 × 230 cm",
        dimsObj: { widthCm: 200, depthCm: 55, heightCm: 230 },
        price: 860,
        bays: [
          { widthCm: 70, modules: ["shelf", "hang", "hang"] },
          { widthCm: 65, modules: ["shelf", "hang", "drawers"] },
          { widthCm: 65, modules: ["shelf", "shoe", "drawers"] },
        ],
      },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho total, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["distribution", "Distribución por bahías", "Configura cada bahía: ancho y módulos interiores.", ["Bahías", "Anchos", "Módulos"]],
      ["doors", "Puertas y frentes", "Tipo de puerta y sentido de apertura.", ["Puertas", "Apertura"], { optional: true }],
      ["materials", "Materiales y herrajes", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "nightstand",
    name: "Velador",
    category: "Dormitorio",
    blueprint: "box_layout",
    order: 3,
    desc: "Mesas de noche con cajones y nicho",
    descLong: "Veladores a medida con cajones, nicho abierto y soporte a piso o colgado.",
    capabilities: ["Cajones", "Nicho abierto", "Puerta opcional", "Patas o zócalo", "Pasacables"],
    models: [
      { id: "nightstand_1", name: "Velador 1 cajón", desc: "Línea mínima con un cajón", dims: "45 × 40 × 55 cm", dimsObj: { widthCm: 45, depthCm: 40, heightCm: 55 }, price: 129 },
      { id: "nightstand_2", name: "Velador 2 cajones + nicho", desc: "Nicho superior y dos cajones", dims: "50 × 42 × 58 cm", dimsObj: { widthCm: 50, depthCm: 42, heightCm: 58 }, price: 168, badge: "Recomendado" },
      { id: "nightstand_float", name: "Velador colgado", desc: "Fijación a muro, sin patas", dims: "45 × 38 × 40 cm", dimsObj: { widthCm: 45, depthCm: 38, heightCm: 40 }, price: 112 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["storage", "Cajones y nicho", "Cajones, nicho y tipo de soporte.", ["Cajones", "Nicho", "Soporte"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "corner",
    name: "Esquinero",
    category: "Especiales",
    blueprint: "corner_cabinet",
    order: 4,
    desc: "Muebles en L o diagonal para esquinas",
    descLong: "Muebles esquineros en L o diagonal con tramos independientes y módulo de esquina.",
    capabilities: ["Dos tramos", "Ángulo configurable", "Módulo de esquina", "Repisas y cajones", "Puertas y frentes"],
    models: [
      { id: "corner_l", name: "Esquinero en L", desc: "Dos tramos a 90°", dims: "160 × 160 × 85 cm", dimsObj: { widthCm: 160, depthCm: 160, heightCm: 85 }, price: 420, badge: "Recomendado" },
      { id: "corner_diag", name: "Esquinero diagonal", desc: "Frente diagonal en esquina", dims: "90 × 90 × 85 cm", dimsObj: { widthCm: 90, depthCm: 90, heightCm: 85 }, price: 265 },
      { id: "corner_tall", name: "Esquinero con puertas", desc: "Torre esquinera alta", dims: "170 × 170 × 220 cm", dimsObj: { widthCm: 170, depthCm: 170, heightCm: 220 }, price: 610 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["sections", "Tramos y ángulo", "Longitudes de cada tramo y ángulo de encuentro.", ["Tramo A", "Tramo B", "Ángulo"]],
      ["distribution", "Módulos por tramo", "Repisas, cajones y módulo de esquina.", ["Tramos", "Módulos", "Esquina"]],
      ["doors", "Puertas y frentes", "Tipo de puerta y apertura.", ["Puertas", "Apertura"], { optional: true }],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "desk",
    name: "Escritorio",
    category: "Trabajo",
    blueprint: "desk",
    order: 5,
    desc: "Escritorios rectos, con cajonera o altos",
    descLong: "Escritorios a medida con tablero, soportes, hueco de piernas y cajonera opcional.",
    capabilities: ["Tablero a medida", "Soportes laterales o patas", "Cajonera", "Hueco de piernas", "Pasacables"],
    models: [
      { id: "desk_straight", name: "Escritorio recto", desc: "Tablero con soportes laterales", dims: "120 × 60 × 75 cm", dimsObj: { widthCm: 120, depthCm: 60, heightCm: 75 }, price: 215 },
      { id: "desk_pedestal", name: "Escritorio con cajonera", desc: "Cajonera de 3 cajones integrada", dims: "140 × 70 × 75 cm", dimsObj: { widthCm: 140, depthCm: 70, heightCm: 75 }, price: 349, badge: "Recomendado" },
      { id: "desk_tall", name: "Escritorio alto", desc: "Con repisa superior y panel frontal", dims: "120 × 60 × 105 cm", dimsObj: { widthCm: 120, depthCm: 60, heightCm: 105 }, price: 289 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto de trabajo.", ["Ancho", "Fondo", "Alto"]],
      ["supports", "Tablero y soportes", "Tablero, soportes y hueco de piernas.", ["Tablero", "Soportes", "Hueco piernas"]],
      ["accessories", "Cajonera y accesorios", "Cajonera, panel frontal y pasacables.", ["Cajonera", "Panel frontal", "Pasacables"], { optional: true }],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "dresser",
    name: "Cómoda",
    category: "Dormitorio",
    blueprint: "box_layout",
    order: 6,
    desc: "Cómodas de cajones para dormitorio",
    descLong: "Cómodas con filas de cajones, tiradores y espejo opcional.",
    capabilities: ["Filas de cajones", "Tiradores", "Espejo opcional", "Patas o zócalo", "Fondo"],
    models: [
      { id: "dresser_3", name: "Cómoda 3 cajones", desc: "Una columna, tres cajones amplios", dims: "100 × 45 × 80 cm", dimsObj: { widthCm: 100, depthCm: 45, heightCm: 80 }, price: 268 },
      { id: "dresser_5", name: "Cómoda 5 cajones", desc: "Dos columnas y cajón superior", dims: "120 × 45 × 95 cm", dimsObj: { widthCm: 120, depthCm: 45, heightCm: 95 }, price: 342, badge: "Recomendado" },
      { id: "dresser_mirror", name: "Cómoda con espejo", desc: "Cómoda + espejo de apoyo", dims: "100 × 45 × 175 cm", dimsObj: { widthCm: 100, depthCm: 45, heightCm: 175 }, price: 390 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["drawers", "Cajones", "Filas, columnas y tiradores.", ["Filas", "Columnas", "Tiradores"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "shoe",
    name: "Zapatera",
    category: "Organización",
    blueprint: "box_layout",
    order: 7,
    desc: "Zapateras abiertas, con banco o torre",
    descLong: "Zapateras de niveles inclinados o rectos, con banco y puertas opcionales.",
    capabilities: ["Niveles inclinados", "Banco", "Puertas", "Torre vertical", "Fondo"],
    models: [
      { id: "shoe_open", name: "Zapatera abierta", desc: "Cinco niveles abiertos", dims: "60 × 35 × 90 cm", dimsObj: { widthCm: 60, depthCm: 35, heightCm: 90 }, price: 135 },
      { id: "shoe_bench", name: "Zapatera con banco", desc: "Banco superior y zapatero inferior", dims: "90 × 38 × 95 cm", dimsObj: { widthCm: 90, depthCm: 38, heightCm: 95 }, price: 198, badge: "Recomendado" },
      { id: "shoe_tower", name: "Zapatera torre", desc: "Torre vertical de 10 pares", dims: "60 × 35 × 180 cm", dimsObj: { widthCm: 60, depthCm: 35, heightCm: 180 }, price: 224 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["modules", "Módulos y capacidad", "Niveles, puertas y banco.", ["Niveles", "Puertas", "Banco"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "vanity",
    name: "Peinadora",
    category: "Dormitorio",
    blueprint: "desk",
    order: 8,
    desc: "Peinadoras con espejo y cajones",
    descLong: "Peinadoras con tablero, espejo, cajones y accesorios de tocador.",
    capabilities: ["Espejo", "Cajones y nicho", "Tablero", "Iluminación opcional", "Soporte"],
    models: [
      { id: "vanity_mirror", name: "Peinadora con espejo", desc: "Espejo central y cajones laterales", dims: "100 × 45 × 150 cm", dimsObj: { widthCm: 100, depthCm: 45, heightCm: 150 }, price: 310, badge: "Recomendado" },
      { id: "vanity_dresser", name: "Peinadora con cajonera", desc: "Tablero de tocador + cajonera", dims: "120 × 45 × 78 cm", dimsObj: { widthCm: 120, depthCm: 45, heightCm: 78 }, price: 280 },
      { id: "vanity_compact", name: "Peinadora compacta", desc: "Ideal para dormitorio pequeño", dims: "80 × 40 × 140 cm", dimsObj: { widthCm: 80, depthCm: 40, heightCm: 140 }, price: 240 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["top", "Tablero y espejo", "Espejo, tablero y accesorios.", ["Espejo", "Tablero", "Luz"]],
      ["drawers", "Cajones y nicho", "Cajones y nicho abierto.", ["Cajones", "Nicho"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "under_stairs",
    name: "Bajo escalera",
    category: "Especiales",
    blueprint: "sloped_cabinet",
    order: 9,
    desc: "Muebles con cubierta inclinada y maletero",
    descLong: "Mueble bajo escalera con cubierta inclinada, maletero y cajones o puertas.",
    capabilities: ["Cubierta inclinada", "Maletero", "Repisas y divisiones", "Cajones", "Puertas y respaldo"],
    models: [
      { id: "stairs_base", name: "Mueble bajo escalera", desc: "Configuración equilibrada con maletero", dims: "120 × 45 × 180 / 100 cm", dimsObj: { widthCm: 120, depthCm: 45, heightCm: 180 }, price: 464.49, badge: "Recomendado" },
      { id: "stairs_top", name: "Bajo escalera con maletero", desc: "Más altura y almacenamiento superior", dims: "140 × 50 × 220 / 130 cm", dimsObj: { widthCm: 140, depthCm: 50, heightCm: 220 }, price: 667.13 },
      { id: "stairs_open", name: "Bajo escalera abierto", desc: "Sin puertas, repisas a la vista", dims: "100 × 40 × 170 / 90 cm", dimsObj: { widthCm: 100, depthCm: 40, heightCm: 170 }, price: 390 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alturas izquierda/derecha.", ["Ancho", "Fondo", "Alto izq.", "Alto der."]],
      ["top", "Maletero", "Compartimento superior.", ["Maletero", "Altura"], { optional: true }],
      ["interior", "Interior", "Repisas, divisiones y cajones.", ["Repisas", "Divisiones", "Cajones"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
  {
    id: "bench",
    name: "Banco",
    category: "Especiales",
    blueprint: "flat_bench",
    order: 10,
    desc: "Bancos y muebles de recibidor",
    descLong: "Bancos recibidores con repisas, cajones y puertas opcionales.",
    capabilities: ["Altura uniforme", "Repisas", "Cajones", "Puertas", "Respaldo"],
    models: [
      { id: "bench_base", name: "Banco recibidor", desc: "Línea simple para recibidor", dims: "100 × 38 × 45 cm", dimsObj: { widthCm: 100, depthCm: 38, heightCm: 45 }, price: 178 },
      { id: "bench_drawers", name: "Banco con cajones", desc: "Dos cajones y repisa inferior", dims: "120 × 40 × 45 cm", dimsObj: { widthCm: 120, depthCm: 40, heightCm: 45 }, price: 242, badge: "Recomendado" },
      { id: "bench_shoe", name: "Banco con zapatera", desc: "Asiento + zapatero abierto", dims: "100 × 38 × 50 cm", dimsObj: { widthCm: 100, depthCm: 38, heightCm: 50 }, price: 205 },
    ],
    steps: [
      ["type", "Tipo", "Elige el tipo de mueble.", [], { fixed: "start" }],
      ["model", "Modelo", "Selecciona un punto de partida.", [], { fixed: "start" }],
      ["dimensions", "Dimensiones", "Ancho, fondo y alto.", ["Ancho", "Fondo", "Alto"]],
      ["interior", "Interior", "Repisas, cajones y fondo.", ["Repisas", "Cajones", "Fondo"]],
      ["materials", "Materiales", "Tableros, cantos y herrajes.", ["Principal", "Secundario", "Herrajes"]],
      ["summary", "Resumen", "Validación y precio estimado.", ["Validación", "Precio"], { fixed: "end" }],
    ],
  },
];

const TYPES = TYPE_DEFS.map((type) => ({
  ...type,
  steps: type.steps.map(([id, title, hint, fields, extra]) => ({
    id,
    title,
    hint,
    fields: fields || [],
    ...(extra || {}),
  })),
}));

const ADMIN_STEPS = {};
for (const type of TYPES) {
  ADMIN_STEPS[type.id] = type.steps.map((step) => ({ ...step, visible: true }));
}

function defaultClosetBays() {
  const model = TYPES.find((t) => t.id === "closet").models.find((m) => m.id === "closet_3");
  return model.bays.map((bay, idx) => ({
    id: `bay-${idx + 1}`,
    widthCm: bay.widthCm,
    modules: [...bay.modules],
  }));
}

const state = {
  view: "config",
  screen: "type",
  category: "Todos",
  selectedTypeId: null,
  selectedModelId: null,
  currentStepId: null,
  dims: { widthCm: 240, depthCm: 60, heightCm: 240 },
  baySeq: 4,
  bays: defaultClosetBays(),
  doorStyle: "hinged",
  doorCount: 3,
  doorOpening: "left",
  primaryMaterial: "white",
  secondaryMaterial: "oak",
  hardware: "premium",
  adminTypeId: "closet",
  adminSection: "types",
  adminStepId: "dimensions",
  adminArchetypeId: "closet_3",
  adminArchetypeTypeFilter: "closet",
  modalNewArchetype: false,
  newArchetypeTypeId: "closet",
  focusedStepId: "distribution",
};

/* Helpers */
function iconSvg(id) {
  return `<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ICONS.bench}</svg>`;
}

function typeStyle(type) {
  const style = CATEGORY_STYLE[type.category] || CATEGORY_STYLE.Especiales;
  return `background:${style.bg};color:${style.ink}`;
}

function formatMoney(value) {
  return `${new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} US$`;
}

function getType(id) {
  return TYPES.find((t) => t.id === id);
}

function getModel(type, modelId) {
  return type?.models.find((m) => m.id === modelId);
}

function getRecommendedModel(type) {
  return type.models.find((m) => m.badge === "Recomendado") || type.models[0];
}

function getSteps(type) {
  return ADMIN_STEPS[type.id].filter((step) => step.visible !== false);
}

function getCurrentStep(type) {
  const visible = getSteps(type);
  return visible.find((s) => s.id === state.currentStepId) || visible.find((s) => !s.fixed) || visible[0];
}

function getCurrentType() {
  return getType(state.selectedTypeId);
}

function getCurrentModel() {
  return getModel(getCurrentType(), state.selectedModelId);
}

function getClosetDefaults() {
  const type = getType("closet");
  const previewModel = getCurrentType()?.id === "closet" && getCurrentModel()
    ? getCurrentModel()
    : getRecommendedModel(type);
  return previewModel;
}

function currentBaySummary() {
  const bays = state.bays;
  const totalW = bays.reduce((sum, bay) => sum + Number(bay.widthCm || 0), 0);
  const totalModules = bays.reduce((sum, bay) => sum + bay.modules.length, 0);
  const hangCount = bays.reduce((sum, bay) => sum + bay.modules.filter((m) => m === "hang").length, 0);
  const drawerCount = bays.reduce((sum, bay) => sum + bay.modules.filter((m) => m === "drawers").length * 3, 0);
  const shoeCount = bays.reduce((sum, bay) => sum + bay.modules.filter((m) => m === "shoe").length, 0);
  return { totalW, totalModules, hangCount, drawerCount, shoeCount };
}

function estimatePrice() {
  const type = getCurrentType();
  const model = getCurrentModel();
  if (!type || !model) return 0;
  if (type.id !== "closet") {
    return Number(model.price || 0);
  }
  const initialModel = getModel(type, model.id);
  const initialBays = initialModel?.bays || [];
  const initialWidth = initialModel?.dimsObj.widthCm || state.dims.widthCm;
  const initialModules = initialBays.reduce((sum, bay) => sum + bay.modules.length, 0);
  const initialCount = initialBays.length || 1;
  const { totalW, totalModules } = currentBaySummary();
  const extra =
    Math.max(0, state.bays.length - initialCount) * 68 +
    Math.max(0, totalModules - initialModules) * 16 +
    (totalW - initialWidth) * 1.35 +
    Math.max(0, initialModules - totalModules) * 4;
  return Math.max(120, Number(model.price || 0) + extra);
}

function findStepIndex(type, stepId) {
  return ADMIN_STEPS[type.id].findIndex((step) => step.id === stepId);
}

/* Router / shell */
function render() {
  document.getElementById("tabConfig").classList.toggle("is-active", state.view === "config");
  document.getElementById("tabAdmin").classList.toggle("is-active", state.view === "admin");
  document.getElementById("viewConfig").classList.toggle("view--active", state.view === "config");
  document.getElementById("viewAdmin").classList.toggle("view--active", state.view === "admin");

  if (state.view === "admin") {
    renderAdmin();
    return;
  }
  renderConfigurator();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/* Configurator: type selection */
function renderTypeSelection() {
  const categories = ["Todos", ...new Set(TYPES.map((type) => type.category))];
  const filtered = state.category === "Todos" ? TYPES : TYPES.filter((t) => t.category === state.category);

  document.getElementById("leftPanel").innerHTML = `
    <div class="eyebrow">Paso 1 de 2 · Selección</div>
    <h2 class="panel-title">Tipo de mueble</h2>
    <p class="panel-hint">Elige la familia del mueble. El asistente y las opciones se adaptan automáticamente a su tipo.</p>
    <div class="category-chips">
      ${categories
        .map(
          (cat) =>
            `<button class="chip${cat === state.category ? " is-active" : ""}" data-action="category" data-cat="${escapeHtml(cat)}" type="button">${escapeHtml(cat)}</button>`
        )
        .join("")}
    </div>
    <div class="type-grid">
      ${filtered
        .map(
          (type) => `
            <button class="type-card${state.selectedTypeId === type.id ? " is-selected" : ""}" data-action="select-type" data-type="${type.id}" type="button">
              <span class="type-card__top">
                <span class="type-card__icon" style="${typeStyle(type)}">${iconSvg(type.id)}</span>
                <span class="type-card__name">${escapeHtml(type.name)}</span>
              </span>
              <span class="type-card__desc">${escapeHtml(type.desc)}</span>
              <span class="type-card__foot">
                <span>${type.models.length} modelos →</span>
                <span class="type-card__cat">${escapeHtml(type.category)}</span>
              </span>
            </button>`
        )
        .join("")}
    </div>
  `;

  document.getElementById("stageCard").innerHTML = `
    <div class="stage-card__eyebrow">Prototipo visual · nuevo flujo</div>
    <div class="stage-card__title">Un configurador, todos tus muebles</div>
    <div class="stage-card__meta">Elige un tipo para ver sus modelos y opciones.</div>
  `;

  document.getElementById("stagePreview").innerHTML = `
    <div class="stage-hero">
      <div class="stage-hero__icons">
        <div class="stage-hero__tile" style="color:#9a642e">${iconSvg("organizer")}</div>
        <div class="stage-hero__tile">${iconSvg("closet")}</div>
        <div class="stage-hero__tile" style="color:#3f6c87">${iconSvg("desk")}</div>
        <div class="stage-hero__tile" style="color:#587350">${iconSvg("corner")}</div>
      </div>
      <h2>Elige cómo organizar tu espacio</h2>
      <p>Organizadores, clósets, veladores, cómodas, peinadoras, escritorios, esquineros y más. Cada tipo define sus propios pasos, campos y validaciones.</p>
      <div class="stage-stats">
        <div class="stage-stat"><strong>${TYPES.length}</strong><span>tipos de mueble</span></div>
        <div class="stage-stat"><strong>${TYPES.reduce((sum, t) => sum + t.models.length, 0)}</strong><span>modelos base</span></div>
        <div class="stage-stat"><strong>${TYPES.length + 2}</strong><span>flujos dinámicos</span></div>
      </div>
    </div>
  `;

  document.getElementById("rightPanel").innerHTML = `
    <div class="inspector-head"><div class="eyebrow">Flujo propuesto</div></div>
    <h2 class="section-title" style="font-size:20px;margin-bottom:10px">De la idea al mueble</h2>
    <div class="flow-list">
      <div class="flow-item"><span class="flow-num">1</span><div><strong>Elige el tipo</strong><span>Organizador, Closet, Velador, Escritorio…</span></div></div>
      <div class="flow-item"><span class="flow-num">2</span><div><strong>Elige el modelo base</strong><span>Presets con medidas, precio e imagen de referencia.</span></div></div>
      <div class="flow-item"><span class="flow-num">3</span><div><strong>Personaliza</strong><span>Los pasos y opciones cambian según el tipo de mueble.</span></div></div>
      <div class="flow-item"><span class="flow-num">4</span><div><strong>Revisa y añade</strong><span>Precio, peso y validaciones en tiempo real.</span></div></div>
    </div>
    <div class="inspector-section">
      <div class="note">El menú de cada tipo es declarativo: Odoo define presets, límites y orden de pasos; el motor core valida y calcula.</div>
    </div>
  `;

  renderCartbar();
}

/* Model selection */
function renderModelSelection() {
  const type = getCurrentType();
  if (!type) return;
  const previewModel = getRecommendedModel(type);
  const previewStyle = typeStyle(type);

  document.getElementById("leftPanel").innerHTML = `
    <button class="back-link" data-action="back-types" type="button">← Cambiar tipo</button>
    <div class="type-intro">
      <div class="type-intro__icon" style="${previewStyle}">${iconSvg(type.id)}</div>
      <div>
        <div class="eyebrow">Paso 2 de 2 · Modelo</div>
        <h2>${escapeHtml(type.name)}</h2>
        <p>${escapeHtml(type.descLong)}</p>
      </div>
    </div>
    <div class="cap-list">
      ${type.capabilities.map((cap) => `<span class="cap-tag">${escapeHtml(cap)}</span>`).join("")}
    </div>
    <div class="eyebrow" style="margin-bottom:7px">Modelos disponibles</div>
    <div class="model-list">
      ${type.models
        .map(
          (model) => `
            <button class="model-card" data-action="select-model" data-model="${model.id}" type="button">
              <span class="model-card__thumb">${iconSvg(type.id)}</span>
              <span>
                <span class="model-card__name">${escapeHtml(model.name)}</span>
                ${model.badge ? ` <span class="badge${model.badge === "Recomendado" ? "" : " badge--soft"}">${escapeHtml(model.badge)}</span>` : ""}
                <span class="model-card__desc" style="display:block">${escapeHtml(model.desc)}</span>
                <span class="model-card__dims">${escapeHtml(model.dims)}</span>
              </span>
              <span class="model-card__price">
                <strong>${formatMoney(model.price)}</strong>
                <span style="color:var(--muted-2);font-size:9.5px">desde</span>
              </span>
            </button>`
        )
        .join("")}
    </div>
    <button class="custom-card" data-action="custom-model" type="button" style="margin-top:10px;width:100%">
      <strong>+</strong>
      <span><strong>Personalizar desde cero</strong><br />Usa las medidas mínimas del tipo y configura cada opción.</span>
    </button>
  `;

  document.getElementById("stageCard").innerHTML = `
    <div class="stage-card__eyebrow">Paso 2 de 2 · Modelo</div>
    <div class="stage-card__title">${escapeHtml(type.name)}</div>
    <div class="stage-card__meta">${type.models.length} modelos base · ${escapeHtml(type.capabilities[0])}…</div>
  `;

  renderStagePreviewForType(type, previewModel);
  renderModelInspector(type);
  renderCartbar();
}

function renderStagePreviewForType(type, model) {
  const stagePreview = document.getElementById("stagePreview");
  if (type.id === "closet") {
    const bays = (model.bays || defaultClosetBays()).map((bay, idx) => ({
      id: `preview-${idx}`,
      widthCm: bay.widthCm,
      modules: [...bay.modules],
    }));
    stagePreview.innerHTML = renderClosetPreviewSvg(bays, model.dimsObj);
    const note = document.querySelector(".stage-note");
    if (note) note.textContent = `Vista esquemática · ${bays.length} bahías · ${bays.reduce((s, b) => s + b.modules.length, 0)} módulos`;
  } else {
    stagePreview.innerHTML = renderGenericPreviewSvg(type, model);
  }
}

function renderModelInspector(type) {
  document.getElementById("rightPanel").innerHTML = `
    <div class="inspector-head"><div class="eyebrow">Sobre este tipo</div></div>
    <h2 class="section-title" style="font-size:20px;margin-bottom:8px">${escapeHtml(type.name)}</h2>
    <p class="panel-hint" style="margin-bottom:12px">${escapeHtml(type.descLong)}</p>
    <div class="stats-grid">
      <div class="stat-box"><span>Modelos</span><strong>${type.models.length}</strong></div>
      <div class="stat-box"><span>Pasos del menú</span><strong>${getSteps(type).length}</strong></div>
    </div>
    <div class="inspector-section" style="margin-top:4px">
      <h3>Qué podrás configurar</h3>
      <div class="cap-list" style="margin-bottom:0">
        ${type.capabilities.map((cap) => `<span class="cap-tag">${escapeHtml(cap)}</span>`).join("")}
      </div>
    </div>
    <div class="inspector-section">
      <div class="note">Al elegir un modelo se cargan sus valores recomendados y límites. El menú de pasos se genera con el esquema de <strong>${escapeHtml(type.name)}</strong>.</div>
    </div>
  `;
}

/* Generic preview */
function renderGenericPreviewSvg(type, model) {
  const shadow = `<ellipse cx="310" cy="388" rx="150" ry="22" fill="rgba(90,72,55,.14)"/>`;
  const icon = `<g transform="translate(190,72) scale(5)" fill="none" stroke="#714B67" stroke-width="0.55" stroke-linecap="round" stroke-linejoin="round">${ICONS[type.id] || ICONS.bench}</g>`;
  const accent = `<rect x="212" y="352" width="196" height="10" rx="5" fill="#C58B52" opacity=".75"/>`;
  return `
    <svg viewBox="0 0 620 460" role="img" aria-label="Vista esquemática de ${escapeHtml(type.name)}">
      ${shadow}
      ${accent}
      ${icon}
      <text x="310" y="420" text-anchor="middle" font-size="12" fill="#6f6c68" font-family="Segoe UI, sans-serif">
        ${escapeHtml(model?.name || type.name)} · ${escapeHtml(model?.dims || "")}
      </text>
    </svg>
  `;
}

/* Closet preview SVG */
function svgPill(x, y, text, width = 62) {
  return `
    <g transform="translate(${x - width / 2},${y - 11})">
      <rect width="${width}" height="22" rx="11" fill="rgba(33,37,41,.86)"/>
      <text x="${width / 2}" y="15" text-anchor="middle" font-size="10.5" font-weight="600" fill="#fff" font-family="Segoe UI, sans-serif">${escapeHtml(text)}</text>
    </g>
  `;
}

function renderClosetPreviewSvg(bays, dims) {
  const totalW = Math.max(1, bays.reduce((sum, bay) => sum + Number(bay.widthCm || 0), 0));
  const bodyH = 300;
  const bodyW = 350;
  const x0 = (620 - bodyW) / 2;
  const y0 = 64;
  const side = 7;
  const top = 8;
  const bottom = 9;
  const divider = 3;
  const innerW = bodyW - side * 2 - divider * Math.max(0, bays.length - 1);
  const innerH = bodyH - top - bottom;
  const scale = innerW / totalW;
  let cursorX = x0 + side;
  const parts = [];

  bays.forEach((bay, bayIdx) => {
    const bayW = Math.max(12, Number(bay.widthCm || 0) * scale);
    const bx = cursorX;
    const by = y0 + top;
    const modules = bay.modules || [];
    const gap = modules.length > 1 ? 1.5 : 0;
    const sectionH = Math.max(1, (innerH - gap * Math.max(0, modules.length - 1)) / Math.max(1, modules.length));
    let cursorY = by;

    if (modules.length === 0) {
      parts.push(`<text x="${bx + bayW / 2}" y="${by + innerH / 2}" text-anchor="middle" font-size="9" fill="#9a8c7d" font-family="Segoe UI, sans-serif">Vacío</text>`);
    }

    modules.forEach((moduleType, moduleIdx) => {
      const mh = sectionH;
      const my = cursorY;
      const labelInfo = MODULE_TYPES.find((m) => m.id === moduleType) || MODULE_TYPES[0];
      parts.push(`
        <g>
          <rect x="${bx + 1}" y="${my + 0.5}" width="${Math.max(4, bayW - 2)}" height="${mh - 1}" fill="#F5EFE6"/>
          <text x="${bx + 7}" y="${my + 13}" font-size="7.5" font-weight="700" letter-spacing=".5" fill="#958674" font-family="Segoe UI, sans-serif">${escapeHtml(labelInfo.label.toUpperCase())}</text>
        `);

      if (moduleType === "shelf") {
        const levels = 3;
        for (let i = 1; i <= levels; i += 1) {
          const sy = my + (mh * i) / (levels + 1);
          parts.push(`<rect x="${bx + 4}" y="${sy - 1.5}" width="${Math.max(4, bayW - 8)}" height="3.2" rx="1" fill="#C9955C"/>`);
        }
      } else if (moduleType === "hang") {
        const rodY = my + Math.min(44, mh * 0.38);
        parts.push(`
          <line x1="${bx + 7}" y1="${rodY}" x2="${bx + bayW - 7}" y2="${rodY}" stroke="#8F8377" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="${bx + 7}" y1="${rodY}" x2="${bx + 7}" y2="${rodY - 5}" stroke="#A89A8D" stroke-width="1.5"/>
          <line x1="${bx + bayW - 7}" y1="${rodY}" x2="${bx + bayW - 7}" y2="${rodY - 5}" stroke="#A89A8D" stroke-width="1.5"/>
        `);
        const hangerCount = Math.min(4, Math.max(2, Math.floor(bayW / 36)));
        for (let h = 0; h < hangerCount; h += 1) {
          const hx = bx + bayW * ((h + 0.85) / (hangerCount + 0.7));
          const hookY = rodY + 4;
          const clothesTop = hookY + 11;
          const clothesBottom = Math.min(my + mh - 10, clothesTop + 30);
          parts.push(`
            <path d="M${hx},${hookY + 5} c0,-5 6,-5 6,0 c0,2 -3,3 -3,5" fill="none" stroke="#9C8E80" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M${hx - 9},${clothesTop + 10} L${hx},${clothesTop} L${hx + 9},${clothesTop + 10} Z" fill="none" stroke="#A99B8C" stroke-width="1.2" stroke-linejoin="round"/>
            <path d="M${hx - 8},${clothesTop + 10} Q${hx - 12},${clothesBottom} ${hx - 6},${clothesBottom} L${hx + 6},${clothesBottom} Q${hx + 12},${clothesBottom} ${hx + 8},${clothesTop + 10}" fill="#E4D8C9" stroke="#B8A894" stroke-width="1"/>
          `);
        }
      } else if (moduleType === "drawers") {
        const drawerCount = 3;
        const pad = 6;
        const topPad = 17;
        const availH = Math.max(12, mh - topPad - 5);
        const dh = (availH - (drawerCount - 1) * 3) / drawerCount;
        for (let d = 0; d < drawerCount; d += 1) {
          const dy = my + topPad + d * (dh + 3);
          parts.push(`
            <rect x="${bx + pad}" y="${dy}" width="${Math.max(4, bayW - pad * 2)}" height="${Math.max(4, dh)}" rx="2" fill="#D4A26D" stroke="#AE7E4D" stroke-width="1"/>
            <line x1="${bx + bayW / 2 - 8}" y1="${dy + dh / 2}" x2="${bx + bayW / 2 + 8}" y2="${dy + dh / 2}" stroke="#6E5336" stroke-width="2" stroke-linecap="round"/>
          `);
        }
      } else if (moduleType === "shoe") {
        const levels = 4;
        const pad = 5;
        for (let i = 0; i < levels; i += 1) {
          const sy = my + 20 + (mh - 26) * (i / levels);
          parts.push(`<rect x="${bx + pad}" y="${sy}" width="${Math.max(4, bayW - pad * 2)}" height="2.4" rx="1" fill="#C9955C"/>`);
          if (i < levels - 1 && bayW > 28) {
            const shoeY = sy + (mh - 26) / levels - 3;
            parts.push(`
              <ellipse cx="${bx + bayW / 2 - 9}" cy="${shoeY}" rx="8" ry="4" fill="#8B7B69" opacity=".7"/>
              <ellipse cx="${bx + bayW / 2 + 9}" cy="${shoeY}" rx="8" ry="4" fill="#A6927C" opacity=".7"/>
            `);
          }
        }
      }

      parts.push(`</g>`);
      cursorY += mh + gap;
      if (moduleIdx < modules.length - 1) {
        parts.push(`<line x1="${bx + 2}" y1="${cursorY - gap / 2}" x2="${bx + bayW - 2}" y2="${cursorY - gap / 2}" stroke="#CBAF8E" stroke-width="1.2"/>`);
      }
    });

    cursorX += bayW + divider;
  });

  const hCm = Number(dims.heightCm || 240);
  const dCm = Number(dims.depthCm || 60);

  return `
    <svg viewBox="0 0 620 460" role="img" aria-label="Vista esquemática de closet de ${totalW} centímetros">
      <ellipse cx="310" cy="398" rx="${bodyW * 0.58}" ry="22" fill="rgba(90,72,55,.14)"/>
      <!-- Carcasa -->
      <rect x="${x0}" y="${y0}" width="${bodyW}" height="${bodyH}" rx="3" fill="#C58B52" stroke="#93683A" stroke-width="2"/>
      <!-- Interior -->
      <rect x="${x0 + side}" y="${y0 + top}" width="${bodyW - side * 2}" height="${innerH}" fill="#F5EFE6"/>
      ${parts.join("")}
      <!-- Separadores -->
      ${(() => {
        let lines = "";
        let x = x0 + side;
        bays.forEach((bay, idx) => {
          const w = Math.max(12, Number(bay.widthCm || 0) * scale);
          x += w;
          if (idx < bays.length - 1) {
            lines += `<rect x="${x}" y="${y0 + top}" width="${divider}" height="${innerH}" fill="#B47F46"/>`;
          }
          x += divider;
        });
        return lines;
      })()}
      <!-- Cubierta y zócalo -->
      <rect x="${x0}" y="${y0}" width="${bodyW}" height="${top}" rx="2" fill="#D29A5F" stroke="#93683A" stroke-width="1.5"/>
      <rect x="${x0}" y="${y0 + bodyH - bottom}" width="${bodyW}" height="${bottom}" rx="1" fill="#A97541" stroke="#93683A" stroke-width="1.2"/>
      <!-- Cotas -->
      <path d="M${x0},${y0 + bodyH + 28} H${x0 + bodyW}" stroke="#B7AEA3" stroke-width="1"/>
      <path d="M${x0},${y0 + bodyH + 23} V${y0 + bodyH + 33} M${x0 + bodyW},${y0 + bodyH + 23} V${y0 + bodyH + 33}" stroke="#B7AEA3" stroke-width="1"/>
      ${svgPill(310, y0 + bodyH + 28, `${totalW} cm ancho`, 88)}
      <path d="M${x0 - 24},${y0} V${y0 + bodyH}" stroke="#B7AEA3" stroke-width="1"/>
      <path d="M${x0 - 29},${y0} H${x0 - 19} M${x0 - 29},${y0 + bodyH} H${x0 - 19}" stroke="#B7AEA3" stroke-width="1"/>
      ${svgPill(x0 - 42, y0 + bodyH / 2, `${hCm} cm alto`, 80)}
      ${svgPill(x0 + bodyW - 34, y0 + bodyH + 28, `${dCm} cm fondo`, 78)}
    </svg>
  `;
}

/* Configurator screen */
function renderConfigurator() {
  if (state.screen === "type") {
    renderTypeSelection();
    return;
  }
  if (state.screen === "model") {
    renderModelSelection();
    return;
  }
  const type = getCurrentType();
  const model = getCurrentModel();
  if (!type || !model) {
    state.screen = "type";
    renderTypeSelection();
    return;
  }
  renderConfigControl(type, model);
  renderConfigStage(type, model);
  renderConfigInspector(type, model);
  renderCartbar();
}

function renderConfigControl(type, model) {
  const visibleSteps = getSteps(type);
  const currentStep = getCurrentStep(type);
  const currentIndex = visibleSteps.findIndex((s) => s.id === currentStep.id);

  document.getElementById("leftPanel").innerHTML = `
    <div class="breadcrumb">
      <span>${escapeHtml(type.name)}</span><span>/</span><strong>${escapeHtml(model.name)}</strong>
      <button class="link-btn" data-action="back-models" type="button">Cambiar modelo</button>
    </div>
    <div class="step-track" aria-label="Pasos del asistente">
      ${visibleSteps
        .map(
          (step, idx) => `
            <button class="step-dot${step.id === currentStep.id ? " is-active" : ""}${idx < currentIndex ? " is-done" : ""}" data-action="step" data-step="${step.id}" type="button" title="${escapeHtml(step.title)}" aria-label="${escapeHtml(step.title)}">${idx + 1}</button>`
        )
        .join("")}
      <span class="step-track__label">${escapeHtml(currentStep.title)}</span>
    </div>
    <div class="eyebrow">Paso ${currentIndex + 1} de ${visibleSteps.length}</div>
    <h2 class="panel-title" style="font-size:24px">${escapeHtml(currentStep.title)}</h2>
    <p class="panel-hint">${escapeHtml(currentStep.hint)}</p>
    <div id="stepContent"></div>
  `;

  const content = document.getElementById("stepContent");
  if (currentStep.id === "dimensions") {
    content.innerHTML = renderDimensionsStep(type);
  } else if (type.id === "closet" && currentStep.id === "distribution") {
    content.innerHTML = renderClosetBaysStep();
  } else if (currentStep.id === "doors") {
    content.innerHTML = renderDoorsStep(type);
  } else if (currentStep.id === "materials") {
    content.innerHTML = renderMaterialsStep();
  } else if (currentStep.id === "summary") {
    content.innerHTML = renderSummaryStep(type, model);
  } else {
    content.innerHTML = renderGenericFieldsStep(type, currentStep);
  }
}

function renderDimensionsStep(type) {
  const labels = type.id === "under_stairs"
    ? [
        ["Ancho", "widthCm"],
        ["Fondo", "depthCm"],
        ["Alto izq.", "heightCm"],
        ["Alto der.", "heightCm"],
      ]
    : [
        ["Ancho", "widthCm"],
        ["Fondo", "depthCm"],
        ["Alto", "heightCm"],
      ];
  return `
    <div class="form-grid">
      ${labels
        .map(
          ([label, key], idx) => `
            <div class="form-field">
              <label>${label}</label>
              <div class="input-wrap">
                <input type="number" data-field="dims-${key}" value="${state.dims[key]}" min="30" max="320" />
                <span>cm</span>
              </div>
            </div>`
        )
        .join("")}
    </div>
    <div class="note" style="margin-top:12px">Los límites de cada medida se cargan del arquetipo. En el prototipo se edita el ancho total, fondo y alto.</div>
  `;
}

function renderClosetBaysStep() {
  const { totalW, totalModules } = currentBaySummary();
  const targetW = Number(state.dims.widthCm || 240);
  const pct = Math.min(100, Math.round((totalW / Math.max(1, targetW)) * 100));
  const mismatch = Math.abs(totalW - targetW) > 0.01;

  return `
    <div class="summary-strip">
      <div class="summary-strip__row">
        <strong>${state.bays.length} bahías</strong>
        <span class="summary-strip__meta" style="${mismatch ? "color:var(--warn);font-weight:700" : ""}">
          ${totalW} de ${targetW} cm asignados${mismatch ? " · ajusta anchos" : ""}
        </span>
      </div>
      <div class="progress"><span style="width:${pct}%"></span></div>
    </div>
    <div class="bays-stack">
      ${state.bays
        .map(
          (bay, bayIdx) => `
            <div class="bay-card">
              <div class="bay-card__head">
                <span class="drag-handle" aria-hidden="true">⋮⋮</span>
                <span class="bay-card__title">Bahía ${bayIdx + 1}</span>
                <label class="bay-width">
                  <input type="number" data-field="bay-width" data-bay="${bay.id}" value="${bay.widthCm}" min="30" max="120" aria-label="Ancho de bahía ${bayIdx + 1}" />
                  <span>cm</span>
                </label>
                <button class="icon-btn" type="button" data-action="remove-bay" data-bay="${bay.id}" title="Eliminar bahía" ${state.bays.length <= 1 ? "disabled" : ""}>✕</button>
              </div>
              <div class="module-list">
                ${bay.modules
                  .map(
                    (moduleType, moduleIdx) => {
                      const info = MODULE_TYPES.find((m) => m.id === moduleType) || MODULE_TYPES[0];
                      return `
                        <div class="module-row">
                          <span class="module-dot module-dot--${info.id}"></span>
                          <select class="module-select" data-field="module-type" data-bay="${bay.id}" data-index="${moduleIdx}" aria-label="Módulo ${moduleIdx + 1} de bahía ${bayIdx + 1}">
                            ${MODULE_TYPES.map(
                              (option) =>
                                `<option value="${option.id}"${option.id === moduleType ? " selected" : ""}>${escapeHtml(option.label)}</option>`
                            ).join("")}
                          </select>
                          <span class="module-meta">${escapeHtml(info.meta)}</span>
                          <button class="icon-btn" type="button" data-action="remove-module" data-bay="${bay.id}" data-index="${moduleIdx}" title="Quitar módulo" ${bay.modules.length <= 1 ? "disabled" : ""}>−</button>
                        </div>`;
                    }
                  )
                  .join("")}
              </div>
              <button class="add-module" type="button" data-action="add-module" data-bay="${bay.id}">+ Añadir módulo</button>
            </div>`
        )
        .join("")}
    </div>
    <button class="add-bay" type="button" data-action="add-bay">+ Añadir bahía</button>
    <div class="note" style="margin-top:10px">Cada bahía es repetible: define su ancho y apila módulos de colgar, repisas, cajones o zapatero. El total se valida contra el ancho del mueble.</div>
  `;
}

function renderDoorsStep(type) {
  const styles = [
    ["hinged", "Batientes"],
    ["sliding", "Corredizas"],
    ["none", "Sin puertas"],
  ];
  return `
    <div class="form-grid">
      <div class="form-field form-field--full">
        <label>Tipo de puerta</label>
        <div class="segmented">
          ${styles.map(([id, label]) => `<button type="button" class="${state.doorStyle === id ? "is-active" : ""}" data-action="door-style" data-value="${id}">${label}</button>`).join("")}
        </div>
      </div>
      <div class="form-field">
        <label>Número de puertas</label>
        <div class="input-wrap"><input type="number" data-field="door-count" value="${state.doorCount}" min="1" max="8" /><span>ud</span></div>
      </div>
      <div class="form-field">
        <label>Sentido de apertura</label>
        <div class="segmented">
          <button type="button" class="${state.doorOpening === "left" ? "is-active" : ""}" data-action="door-opening" data-value="left">Izquierda</button>
          <button type="button" class="${state.doorOpening === "right" ? "is-active" : ""}" data-action="door-opening" data-value="right">Derecha</button>
        </div>
      </div>
    </div>
    ${type.id === "closet" ? `<div class="note" style="margin-top:12px">Las puertas se dibujan sobre las bahías sin superponer los cajones. En el prototipo la vista previa muestra el interior abierto.</div>` : ""}
  `;
}

function renderMaterialsStep() {
  return `
    <div class="eyebrow" style="margin-bottom:6px">Tablero principal</div>
    <div class="material-grid">
      ${MATERIALS.map(
        (mat) => `
          <button class="material-card${state.primaryMaterial === mat.id ? " is-active" : ""}" type="button" data-action="primary-material" data-value="${mat.id}">
            <div class="material-swatch" style="background:${mat.color};border-color:${mat.edge}"></div>
            <strong>${mat.label}</strong>
            <span>${mat.meta}</span>
          </button>`
      ).join("")}
    </div>
    <div class="eyebrow" style="margin:12px 0 6px">Tablero secundario</div>
    <div class="material-grid">
      ${MATERIALS.map(
        (mat) => `
          <button class="material-card${state.secondaryMaterial === mat.id ? " is-active" : ""}" type="button" data-action="secondary-material" data-value="${mat.id}">
            <div class="material-swatch" style="background:${mat.color};border-color:${mat.edge}"></div>
            <strong>${mat.label}</strong>
            <span>${mat.meta}</span>
          </button>`
      ).join("")}
    </div>
    <div class="form-field form-field--full" style="margin-top:12px">
      <label>Herraje principal</label>
      <div class="input-wrap">
        <select data-field="hardware">
          <option value="premium"${state.hardware === "premium" ? " selected" : ""}>Kit premium · correderas y bisagras</option>
          <option value="basic"${state.hardware === "basic" ? " selected" : ""}>Kit básico</option>
        </select>
      </div>
    </div>
  `;
}

function renderSummaryStep(type, model) {
  const { totalW, totalModules } = currentBaySummary();
  const rows = [];
  rows.push({ title: `${type.name} · ${model.name}`, desc: model.dims });
  rows.push({ title: "Dimensiones", desc: `${state.dims.widthCm} × ${state.dims.depthCm} × ${state.dims.heightCm} cm` });
  if (type.id === "closet") {
    rows.push({ title: `${state.bays.length} bahías · ${totalModules} módulos`, desc: `${totalW} cm asignados` });
  }
  rows.push({ title: `Puertas: ${state.doorStyle === "hinged" ? "batientes" : state.doorStyle === "sliding" ? "corredizas" : "sin puertas"}`, desc: `${state.doorCount} puertas · apertura ${state.doorOpening === "left" ? "izquierda" : "derecha"}` });
  rows.push({ title: "Acabados", desc: `${MATERIALS.find((m) => m.id === state.primaryMaterial)?.label} · ${MATERIALS.find((m) => m.id === state.secondaryMaterial)?.label}` });
  return `
    <div class="ok-banner"><span>✓</span> Configuración válida: lista para añadir al carrito</div>
    <div class="summary-list">
      ${rows
        .map(
          (row) => `
            <div class="summary-row">
              <span class="summary-row__icon">✓</span>
              <div><strong>${escapeHtml(row.title)}</strong><span>${escapeHtml(row.desc)}</span></div>
            </div>`
        )
        .join("")}
    </div>
    <div class="note" style="margin-top:12px">En la implementación real este paso resume las validaciones del core, peso, materiales y precio de referencia del arquetipo.</div>
  `;
}

function renderDemoFieldControl(field) {
  const label = field.toLowerCase();
  if (label.includes("soporte")) {
    return `<select><option>Panel lateral + cajonera</option><option>Patas metálicas</option><option>Paneles laterales</option></select>`;
  }
  if (label.includes("tablero")) {
    return `<select><option>Melamina 18 mm</option><option>Doble tablero 36 mm</option></select>`;
  }
  if (label.includes("hueco")) {
    return `<input type="number" value="64" /><span>cm</span>`;
  }
  if (label.includes("apertura")) {
    return `<select><option>Izquierda</option><option>Derecha</option></select>`;
  }
  if (label.includes("puerta")) {
    return `<input type="number" value="2" /><span>ud</span>`;
  }
  if (label.includes("cajon")) {
    return `<input type="number" value="3" /><span>ud</span>`;
  }
  if (label.includes("espejo")) {
    return `<select><option>Con espejo</option><option>Sin espejo</option></select>`;
  }
  if (label.includes("luz")) {
    return `<select><option>Luz LED cálida</option><option>Sin iluminación</option></select>`;
  }
  if (label.includes("nicho")) {
    return `<select><option>Nicho abierto</option><option>Sin nicho</option></select>`;
  }
  if (label.includes("tramo")) {
    return `<input type="number" value="120" /><span>cm</span>`;
  }
  if (label.includes("ángulo")) {
    return `<select><option>90°</option><option>45°</option></select>`;
  }
  if (label.includes("maletero")) {
    return `<select><option>Con maletero</option><option>Sin maletero</option></select>`;
  }
  if (label.includes("altura")) {
    return `<input type="number" value="35" /><span>cm</span>`;
  }
  if (label.includes("fondo")) {
    return `<select><option>Fondo 3 mm</option><option>Sin fondo</option></select>`;
  }
  return `<input type="number" value="2" /><span>ud</span>`;
}

function renderGenericFieldsStep(type, step) {
  const fields = step.fields.length > 0 ? step.fields : ["Opción 1", "Opción 2"];
  return `
    <div class="form-grid">
      ${fields
        .map(
          (field, idx) => `
            <div class="form-field${fields.length % 2 === 1 && idx === fields.length - 1 ? " form-field--full" : ""}">
              <label>${escapeHtml(field)}</label>
              <div class="input-wrap">
                ${renderDemoFieldControl(field)}
              </div>
            </div>`
        )
        .join("")}
    </div>
    <div class="note" style="margin-top:12px">Los campos de <strong>${escapeHtml(step.title)}</strong> se generan desde el esquema del tipo <strong>${escapeHtml(type.name)}</strong>. En el prototipo son controles de ejemplo.</div>
  `;
}

function renderConfigStage(type, model) {
  const isCloset = type.id === "closet";
  const { totalW, totalModules } = currentBaySummary();
  const displayWidth = isCloset ? totalW : state.dims.widthCm;

  document.getElementById("stageCard").innerHTML = `
    <div class="stage-card__eyebrow">Vista previa 3D · Prototipo</div>
    <div class="stage-card__title">${escapeHtml(model.name)}</div>
    <div class="stage-card__meta">${displayWidth} × ${state.dims.depthCm} × ${state.dims.heightCm} cm</div>
  `;

  const stagePreview = document.getElementById("stagePreview");
  if (isCloset) {
    stagePreview.innerHTML = renderClosetPreviewSvg(state.bays, state.dims);
  } else {
    stagePreview.innerHTML = renderGenericPreviewSvg(type, model);
  }

  let note = document.querySelector(".stage-note");
  if (!note) {
    note = document.createElement("div");
    note.className = "stage-note";
    document.querySelector(".stage").appendChild(note);
  }
  note.textContent = isCloset
    ? `Vista esquemática · ${state.bays.length} bahías · ${totalModules} módulos`
    : "Vista esquemática del tipo · geometría real en implementación";
}

function renderConfigInspector(type, model) {
  const price = estimatePrice();
  const isCloset = type.id === "closet";
  const { totalW, totalModules } = currentBaySummary();
  const modelWeight = 35 + (Number(model.price) || 0) * 0.03;
  const weight = isCloset ? modelWeight + state.bays.length * 9 + totalModules * 2.2 : modelWeight;
  const secondMat = MATERIALS.find((m) => m.id === state.secondaryMaterial)?.label || "Roble natural";
  const firstMat = MATERIALS.find((m) => m.id === state.primaryMaterial)?.label || "Blanco mate";
  const hasDoors =
    type.id === "under_stairs" || type.capabilities.some((capability) => capability.toLowerCase().includes("puerta"));

  document.getElementById("rightPanel").innerHTML = `
    <div class="inspector-head">
      <div>
        <div class="eyebrow">Precio final del mueble</div>
      </div>
      <span class="badge badge--soft">Vista cliente</span>
    </div>
    <div class="inspector-price">${formatMoney(price)} <small>sin impuestos</small></div>
    <div class="stats-grid">
      <div class="stat-box"><span>Peso estimado</span><strong>${weight.toFixed(1).replace(".", ",")} kg</strong></div>
      ${isCloset
        ? `<div class="stat-box"><span>Bahías</span><strong>${state.bays.length}</strong></div>`
        : `<div class="stat-box"><span>Modelo</span><strong>${escapeHtml(model.badge || "Base")}</strong></div>`}
    </div>
    <div class="note"><strong>Precio final con todos los conceptos incluidos.</strong> Impuestos y envío se calculan en Odoo al añadir al carrito y finalizar el pedido.</div>
    <div class="inspector-section">
      <h3>El precio incluye</h3>
      <div class="summary-list">
        <div class="summary-row">
          <span class="summary-row__icon">✓</span>
          <div><strong>Tableros y cantos</strong><span>Según materiales, colores y espesores configurados</span></div>
        </div>
        <div class="summary-row">
          <span class="summary-row__icon">✓</span>
          <div><strong>Herrajes y componentes</strong><span>Según cajones, puertas y módulos seleccionados</span></div>
        </div>
        <div class="summary-row">
          <span class="summary-row__icon">✓</span>
          <div><strong>Armado y acabados</strong><span>Fabricación a medida lista para entrega</span></div>
        </div>
      </div>
    </div>
    <div class="inspector-section">
      <h3>Configuración</h3>
      <div class="kv"><span>Modelo</span><strong>${escapeHtml(model.name)}</strong></div>
      <div class="kv"><span>Medidas</span><strong>${isCloset ? totalW : state.dims.widthCm} × ${state.dims.depthCm} × ${state.dims.heightCm} cm</strong></div>
      ${isCloset ? `<div class="kv"><span>Módulos interiores</span><strong>${totalModules}</strong></div>` : ""}
      ${hasDoors ? `<div class="kv"><span>Puertas</span><strong>${state.doorStyle === "hinged" ? "Batientes" : state.doorStyle === "sliding" ? "Corredizas" : "Sin puertas"} · ${state.doorCount}</strong></div>` : ""}
      <div class="kv"><span>Tableros</span><strong>${escapeHtml(firstMat)} / ${escapeHtml(secondMat)}</strong></div>
    </div>
  `;
}

function renderCartbar() {
  const content = document.getElementById("cartBar");
  if (state.screen === "type" || state.screen === "model") {
    const type = getCurrentType();
    if (!type) {
      content.innerHTML = `
        <div>
          <div class="cartbar__label">Empieza eligiendo un tipo</div>
          <div class="cartbar__meta" style="margin-top:4px">Cada tipo activa su propio menú y opciones de configuración.</div>
        </div>
        <button class="btn btn--primary" type="button" data-action="focus-types">Ver tipos</button>
      `;
    } else {
      const recommended = getRecommendedModel(type);
      content.innerHTML = `
        <div>
          <div class="cartbar__label">Precio orientativo sin impuestos</div>
          <div class="cartbar__main">
            <span class="cartbar__price">${formatMoney(recommended.price)}</span>
            <span class="cartbar__meta">${escapeHtml(type.name)} · ${escapeHtml(recommended.name)} · desde</span>
          </div>
        </div>
        <button class="btn btn--primary" type="button" data-action="select-model" data-model="${recommended.id}">Configurar este modelo →</button>
      `;
    }
    return;
  }

  const type = getCurrentType();
  const model = getCurrentModel();
  const price = estimatePrice();
  const isCloset = type?.id === "closet";
  const { totalModules } = currentBaySummary();
  content.innerHTML = `
    <div>
      <div class="cartbar__label">Precio orientativo sin impuestos</div>
      <div class="cartbar__main">
        <span class="cartbar__price">${formatMoney(price)}</span>
        <span class="cartbar__meta">${escapeHtml(model.name)}${isCloset ? ` · ${state.bays.length} bahías · ${totalModules} módulos` : ` · ${state.dims.widthCm} × ${state.dims.depthCm} × ${state.dims.heightCm} cm`}</span>
      </div>
    </div>
    <button class="btn btn--primary" type="button" data-action="add-to-cart">Añadir al carrito</button>
  `;
}

/* Admin Odoo mock */
function adminTopline(section, crumb) {
  return `
    <div class="admin-topline">
      <span class="admin-topline__back">← Configurador</span>
      <span class="admin-topline__crumb">${crumb}</span>
      <div class="admin-section-tabs" role="tablist" aria-label="Configuración del configurador">
        <button class="admin-section-tab${section === "types" ? " is-active" : ""}" type="button" data-action="admin-section" data-section="types">Tipos de mueble</button>
        <button class="admin-section-tab${section === "archetypes" ? " is-active" : ""}" type="button" data-action="admin-section" data-section="archetypes">Arquetipos</button>
      </div>
      <span class="badge badge--soft" style="margin-left:auto">Prototipo de administración</span>
    </div>
  `;
}

function fieldKindFor(label) {
  const value = label.toLowerCase();
  if (value.includes("ancho") || value.includes("fondo") || value.includes("alto") || value.includes("altura") || value.includes("tramo") || value.includes("hueco")) {
    return "number · cm";
  }
  if (value.includes("ángulo")) return "select · grados";
  if (value.includes("principal") || value.includes("secundario") || value.includes("tirador")) return "material · select";
  if (value.includes("apertura")) return "segmented";
  if (value.includes("cajon") || value.includes("puerta") || value.includes("nivel") || value.includes("fila") || value.includes("columna") || value.includes("repisa") || value.includes("bah")) {
    return "integer";
  }
  if (value.includes("herraje") || value.includes("material") || value.includes("acabado")) return "material / select";
  if (value.includes("maletero") || value.includes("nicho")) return "select / boolean";
  return "select";
}

function renderAdmin() {
  const root = document.getElementById("adminRoot");
  if (state.adminSection === "archetypes") {
    root.innerHTML = renderAdminArchetypes();
  } else {
    root.innerHTML = renderAdminTypes();
  }
  if (state.modalNewArchetype) {
    root.insertAdjacentHTML("beforeend", renderNewArchetypeModal());
  }
}

function renderStepDetail(type, step) {
  const fields = step.fields || [];
  return `
    <div class="step-detail-card">
      <div class="step-detail-card__head">
        <div>
          <div class="eyebrow">Configuración del paso · en el tipo ${escapeHtml(type.name)}</div>
          <strong>${escapeHtml(step.title)}</strong>
          <small>${escapeHtml(step.hint)}</small>
        </div>
        <span class="badge badge--soft">${step.fixed ? "Paso fijo" : step.optional ? "Paso opcional" : "Paso configurable"}</span>
      </div>
      <div class="field-config-list">
        ${
          fields.length
            ? fields
                .map(
                  (field, idx) => `
                    <div class="field-config-row">
                      <span class="drag-handle" aria-hidden="true">⋮⋮</span>
                      <strong>${escapeHtml(field)}</strong>
                      <span class="field-config-row__kind">${escapeHtml(fieldKindFor(field))}</span>
                      <label><input type="checkbox" checked disabled /> Visible</label>
                      <label><input type="checkbox" ${idx < 2 ? "checked" : ""} disabled /> Requerido</label>
                      <button class="icon-btn" type="button" data-action="admin-toast-field" title="Editar campo (prototipo)">✎</button>
                    </div>`
                )
                .join("")
            : `<div class="field-config-empty">Este paso no tiene campos configurables: su presentación está definida por el contrato del tipo.</div>`
        }
      </div>
      ${fields.length ? `<button class="link-btn" type="button" data-action="admin-add-field" style="margin-top:8px">+ Añadir campo al paso</button>` : ""}
      <p class="admin-help" style="margin:9px 0 0">Estos campos, su orden y sus condiciones se guardan en el <strong>tipo de mueble</strong>. Los valores recomendados y límites se definen después en cada arquetipo.</p>
    </div>
  `;
}

function renderAdminTypes() {
  const type = getType(state.adminTypeId) || TYPES[0];
  const steps = ADMIN_STEPS[type.id];
  const movable = steps.map((s, idx) => ({ s, idx })).filter(({ s }) => !s.fixed);
  const firstMovableIdx = movable.length ? movable[0].idx : -1;
  const lastMovableIdx = movable.length ? movable[movable.length - 1].idx : -1;
  const visibleSteps = steps.filter((s) => s.visible !== false);
  const selectedStep = steps.find((s) => s.id === state.adminStepId) || steps.find((s) => !s.fixed) || steps[0];

  return `
    ${adminTopline("types", `Configurador / Configuración / Tipos de mueble / <strong style="color:var(--ink)">${escapeHtml(type.name)}</strong>`)}
    <div class="admin-layout">
      <aside class="admin-card admin-list">
        <h3>Tipos de mueble</h3>
        <input class="admin-search" value="Buscar tipo…" aria-label="Buscar tipo" />
        ${TYPES.map(
          (t) => `
            <button class="admin-list__item${t.id === type.id ? " is-active" : ""}" type="button" data-action="admin-select-type" data-type="${t.id}">
              <span class="admin-list__icon">${iconSvg(t.id)}</span>
              <span>${escapeHtml(t.name)}</span>
              <span class="admin-list__count">${t.models.length}</span>
            </button>`
        ).join("")}
        <button class="admin-add-btn" type="button" data-action="admin-toast-type">+ Nuevo tipo de mueble</button>
      </aside>

      <section class="admin-card admin-form">
        <div class="admin-form__top">
          <div class="admin-form__title">
            <span class="oauth-icon">${iconSvg(type.id)}</span>
            <div>
              <h2>${escapeHtml(type.name)}</h2>
              <div class="admin-form__sub">Tipo de mueble · ${escapeHtml(type.desc)}</div>
            </div>
          </div>
          <span class="status-pill">Publicado</span>
        </div>

        <div class="admin-field-grid">
          <div class="admin-field"><label>Código</label><div class="readonly">${escapeHtml(type.id)}</div></div>
          <div class="admin-field"><label>Categoría</label><div class="readonly">${escapeHtml(type.category)}</div></div>
          <div class="admin-field"><label>Blueprint / solver</label><div class="readonly">${escapeHtml(type.blueprint)}</div></div>
          <div class="admin-field"><label>Orden</label><div class="readonly">${type.order}</div></div>
        </div>

        <div class="scope-banner">
          <span class="scope-banner__icon">⚙</span>
          <div><strong>Configuración del tipo de mueble.</strong> Los pasos, campos y opciones se definen una vez aquí y aplican a todos los arquetipos de ${escapeHtml(type.name)}. Los valores recomendados, límites, precio e imagen se gestionan en cada arquetipo.</div>
        </div>

        <div class="admin-section-title">
          <h3>Opciones habilitadas del tipo</h3>
          <span>Se guardan en <code>infiniti.furniture.type</code></span>
        </div>
        <div class="type-config-grid">
          ${type.capabilities
            .map(
              (cap) => `<label class="type-config-option"><input type="checkbox" checked /> ${escapeHtml(cap)}</label>`
            )
            .join("")}
        </div>

        <div class="admin-section-title" style="margin-top:16px">
          <h3>Pasos del menú de configuración</h3>
          <span>${visibleSteps.length} visibles · ${steps.length} en total</span>
        </div>
        <p class="admin-help">Los pasos fijos de selección (Tipo y Modelo) y el Resumen se mantienen en los extremos. Usa las flechas para reordenar los pasos configurables; los pasos opcionales se pueden ocultar. Haz clic en un paso para configurar sus campos.</p>

        <div class="steps-table">
          <div class="steps-table__head">
            <span></span>
            <span>#</span>
            <span>Paso</span>
            <span>Campos</span>
            <span>Visible</span>
            <span>Orden</span>
          </div>
          ${steps
            .map((step, idx) => {
              const isFixed = Boolean(step.fixed);
              const isOptional = Boolean(step.optional);
              const canMove = !isFixed;
              const moveUpDisabled = !canMove || idx <= firstMovableIdx;
              const moveDownDisabled = !canMove || idx >= lastMovableIdx;
              return `
                <div class="steps-row${step.visible === false ? " is-hidden" : ""}${selectedStep && step.id === selectedStep.id ? " is-selected" : ""}" data-step-row="${step.id}">
                  <span class="drag-handle" title="${isFixed ? "Paso fijo" : "Reordenar"}">${isFixed ? "·" : "⋮⋮"}</span>
                  <span class="steps-row__num">${idx + 1}</span>
                  <button class="steps-row__title" type="button" data-action="admin-select-step" data-step="${step.id}" title="Configurar campos de este paso">${escapeHtml(step.title)}<small>${escapeHtml(step.hint)}</small></button>
                  <span class="steps-row__fields">${(step.fields || []).map((f) => `<span class="field-pill">${escapeHtml(f)}</span>`).join("") || '<span style="color:var(--muted-2);font-size:10px">Selección</span>'}</span>
                  <span>
                    ${
                      isOptional
                        ? `<label class="visibility-toggle"><input type="checkbox" data-field="admin-visible" data-step="${step.id}" ${step.visible !== false ? "checked" : ""} /> Mostrar</label>`
                        : `<span class="fixed-lock" title="Siempre visible">Siempre</span>`
                    }
                  </span>
                  <span class="steps-row__actions">
                    ${
                      canMove
                        ? `
                          <button class="order-btn" type="button" data-action="move-step" data-step="${step.id}" data-dir="-1" ${moveUpDisabled ? "disabled" : ""} title="Subir paso">↑</button>
                          <button class="order-btn" type="button" data-action="move-step" data-step="${step.id}" data-dir="1" ${moveDownDisabled ? "disabled" : ""} title="Bajar paso">↓</button>`
                        : `<span class="fixed-lock">${step.fixed === "end" ? "Final" : "Fijo"}</span>`
                    }
                  </span>
                </div>`;
            })
            .join("")}
        </div>

        <div style="margin-top:10px">
          <button class="link-btn" type="button" data-action="admin-add-step">+ Añadir paso</button>
        </div>

        ${renderStepDetail(type, selectedStep)}

        <div class="admin-actions">
          <button class="admin-btn admin-btn--ghost" type="button" data-action="admin-toast">Descartar</button>
          <button class="admin-btn admin-btn--primary" type="button" data-action="admin-toast">Guardar cambios del tipo</button>
        </div>
      </section>

      <aside class="admin-card admin-preview">
        <h3>Vista previa del asistente</h3>
        <p class="admin-preview__sub">Así se verá el menú de <strong>${escapeHtml(type.name)}</strong> en el configurador.</p>
        <div class="preview-wizard">
          ${visibleSteps
            .map(
              (step, idx) => `
                <div class="preview-step${step.id === "distribution" ? " is-current" : ""}">
                  <span class="preview-step__num">${idx + 1}</span>
                  <span class="preview-step__title">${escapeHtml(step.title)}</span>
                  <span class="preview-step__tag">${step.fixed ? "Fijo" : step.optional ? "Opcional" : "Configurable"}</span>
                </div>`
            )
            .join("")}
        </div>
        <div class="admin-preview__note">
          <strong>Ámbito: tipo de mueble.</strong> El orden, visibilidad y campos del menú se guardan en el tipo. Todos los arquetipos de ${escapeHtml(type.name)} heredan exactamente este menú.
        </div>
        <div class="admin-preview__note" style="background:#faf8f5;border-color:var(--line-soft);color:var(--muted)">
          Los campos disponibles provienen del contrato del tipo (blueprint/solver). Los valores recomendados, límites, precio y producto se editan por arquetipo.
        </div>
      </aside>
    </div>
  `;
}

function findArchetypeById(id) {
  for (const type of TYPES) {
    const model = type.models.find((m) => m.id === id);
    if (model) return { type, model };
  }
  return null;
}

function renderAdminArchetypes() {
  const filter = state.adminArchetypeTypeFilter || "closet";
  const filteredTypes = filter === "all" ? TYPES : TYPES.filter((t) => t.id === filter);
  const items = filteredTypes.flatMap((type) => type.models.map((model) => ({ type, model })));
  let selected = findArchetypeById(state.adminArchetypeId);
  if (!selected || !items.some((item) => item.model.id === selected.model.id)) {
    selected = items[0] || null;
    if (selected) state.adminArchetypeId = selected.model.id;
  }
  const totalArchetypes = TYPES.reduce((sum, t) => sum + t.models.length, 0);
  const selectedType = selected?.type;
  const selectedModel = selected?.model;
  const inheritedSteps = selectedType ? ADMIN_STEPS[selectedType.id].filter((step) => step.visible !== false) : [];

  return `
    ${adminTopline("archetypes", `Configurador / Arquetipos / <strong style="color:var(--ink)">${escapeHtml(selectedType?.name || "Sin arquetipo")}</strong>${selectedModel ? ` / ${escapeHtml(selectedModel.name)}` : ""}`)}
    <div class="admin-layout">
      <aside class="admin-card admin-list">
        <h3>Arquetipos</h3>
        <select class="admin-input" data-field="admin-archetype-type-filter" aria-label="Filtrar arquetipos por tipo" style="margin-bottom:9px">
          <option value="all"${filter === "all" ? " selected" : ""}>Todos los tipos</option>
          ${TYPES.map((t) => `<option value="${t.id}"${filter === t.id ? " selected" : ""}>${escapeHtml(t.name)} (${t.models.length})</option>`).join("")}
        </select>
        ${
          items.length
            ? items
                .map(
                  ({ type, model }) => `
                    <button class="admin-list__item${selectedModel && model.id === selectedModel.id ? " is-active" : ""}" type="button" data-action="admin-select-archetype" data-model="${model.id}">
                      <span class="admin-list__icon">${iconSvg(type.id)}</span>
                      <span>
                        ${escapeHtml(model.name)}
                        <span class="admin-list__model-meta">${escapeHtml(type.name)} · ${formatMoney(model.price)}</span>
                      </span>
                      ${model.isCustom ? '<span class="badge badge--soft" style="align-self:flex-start">Nuevo</span>' : ""}
                    </button>`
                )
                .join("")
            : '<div class="field-config-empty">No hay arquetipos para este filtro.</div>'
        }
        <button class="admin-add-btn" type="button" data-action="open-new-archetype">+ Nuevo arquetipo</button>
      </aside>

      ${
        selected
          ? `
        <section class="admin-card admin-form">
          <div class="admin-form__top">
            <div class="admin-form__title">
              <span class="oauth-icon">${iconSvg(selectedType.id)}</span>
              <div>
                <h2>${escapeHtml(selectedModel.name)}</h2>
                <div class="admin-form__sub">Arquetipo de <strong>${escapeHtml(selectedType.name)}</strong> · ${escapeHtml(selectedModel.desc)}</div>
              </div>
            </div>
            <div style="display:flex;gap:7px;align-items:center">
              <span class="archetype-type-pill">${iconSvg(selectedType.id)} ${escapeHtml(selectedType.name)}</span>
              <span class="status-pill">${selectedModel.isCustom ? "Publicado" : "Activo"}</span>
            </div>
          </div>

          <div class="admin-field-grid">
            <div class="admin-field"><label>Código</label><div class="readonly">${escapeHtml(selectedModel.id)}</div></div>
            <div class="admin-field"><label>Tipo de mueble</label><div class="readonly">${escapeHtml(selectedType.name)}</div></div>
            <div class="admin-field"><label>Blueprint heredado</label><div class="readonly">${escapeHtml(selectedType.blueprint)}</div></div>
            <div class="admin-field"><label>Precio de referencia</label><div class="readonly">${formatMoney(selectedModel.price)}</div></div>
          </div>

          <div class="admin-section-title">
            <h3>Valores recomendados y límites del arquetipo</h3>
            <span>Dependen del tipo ${escapeHtml(selectedType.name)}</span>
          </div>
          <p class="admin-help">El arquetipo fija el punto de partida comercial: dimensiones recomendadas, límites, materiales permitidos, fee, imagen y producto. No redefine los pasos del menú.</p>

          <div class="admin-field-grid">
            <div class="admin-field"><label>Ancho recomendado (cm)</label><div class="readonly">${selectedModel.dimsObj.widthCm}</div></div>
            <div class="admin-field"><label>Fondo recomendado (cm)</label><div class="readonly">${selectedModel.dimsObj.depthCm}</div></div>
            <div class="admin-field"><label>Alto recomendado (cm)</label><div class="readonly">${selectedModel.dimsObj.heightCm}</div></div>
            <div class="admin-field"><label>Fee fijo fabricación</label><div class="readonly">10,00 US$</div></div>
          </div>

          <div class="admin-section-title" style="margin-top:16px">
            <h3>Menú y opciones del tipo</h3>
            <span>Heredado · no editable aquí</span>
          </div>
          <div class="inherited-menu">
            <div class="scope-banner" style="margin-bottom:8px">
              <span class="scope-banner__icon">↗</span>
              <div>Este arquetipo usa el menú de <strong>${escapeHtml(selectedType.name)}</strong>. Los pasos y campos se editan una sola vez en el tipo de mueble, no por arquetipo.</div>
            </div>
            <div class="inherited-steps">
              ${inheritedSteps
                .map(
                  (step, idx) => `<span class="inherited-step${step.optional ? " is-optional" : ""}"><span class="inherited-step__num">${idx + 1}</span>${escapeHtml(step.title)}</span>`
                )
                .join("")}
            </div>
            <button class="link-btn" type="button" data-action="admin-go-type" data-type="${selectedType.id}">Editar pasos y campos del tipo ${escapeHtml(selectedType.name)} →</button>
          </div>

          <div class="admin-actions">
            <button class="admin-btn admin-btn--ghost" type="button" data-action="admin-toast">Descartar</button>
            <button class="admin-btn admin-btn--primary" type="button" data-action="admin-toast">Guardar arquetipo</button>
          </div>
        </section>`
          : `<section class="admin-card admin-form"><div class="field-config-empty">Selecciona un tipo con arquetipos o crea uno nuevo.</div></section>`
      }

      <aside class="admin-card admin-preview">
        <h3>Arquetipos y tipos</h3>
        <p class="admin-preview__sub">Los administradores pueden crear todos los arquetipos que necesiten.</p>
        <div class="flow-list" style="margin-bottom:12px">
          <div class="flow-item"><span class="flow-num">1</span><div><strong>El tipo define el menú</strong><span>Pasos, campos, opciones y orden se configuran en el tipo de mueble.</span></div></div>
          <div class="flow-item"><span class="flow-num">2</span><div><strong>El arquetipo define el punto de partida</strong><span>Valores recomendados, límites, materiales, precio, imagen y producto.</span></div></div>
          <div class="flow-item"><span class="flow-num">3</span><div><strong>Crear nuevos arquetipos</strong><span>Heredan el menú del tipo; no duplican ni modifican pasos.</span></div></div>
        </div>
        <button class="admin-add-btn" type="button" data-action="open-new-archetype" style="margin-top:0">+ Nuevo arquetipo${selectedType ? ` de ${escapeHtml(selectedType.name)}` : ""}</button>
        <div class="admin-summary-box">
          <strong>${TYPES.reduce((sum, t) => sum + t.models.length, 0)} arquetipos en total</strong>
          <span>${selectedType ? `${selectedType.models.length} en ${escapeHtml(selectedType.name)} · ` : ""}todos heredan su menú del tipo correspondiente.</span>
        </div>
        <div class="admin-preview__note" style="margin-top:10px">
          <strong>Guardar arquetipo:</strong> el configurador visual actualiza sus valores recomendados y precio de referencia sin modificar el menú del tipo.
        </div>
        <div class="admin-preview__note" style="background:#faf8f5;border-color:var(--line-soft);color:var(--muted)">
          Total actual: ${totalArchetypes} arquetipos en ${TYPES.length} tipos de mueble.
        </div>
      </aside>
    </div>
  `;
}

function renderNewArchetypeModal() {
  const defaultType = getType(state.newArchetypeTypeId) || getType("closet") || TYPES[0];
  const ref = getRecommendedModel(defaultType);
  return `
    <div class="modal-backdrop">
      <form class="modal" id="newArchetypeForm">
        <div class="modal__head">
          <div>
            <div class="eyebrow">Configurador · Arquetipos</div>
            <h2>Nuevo arquetipo</h2>
            <p>Crea un modelo base para un tipo de mueble. El menú y los campos se heredan del tipo.</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-new-archetype" aria-label="Cerrar">✕</button>
        </div>

        <div class="admin-field-grid">
          <div class="admin-field">
            <label>Nombre *</label>
            <input class="admin-input" name="name" placeholder="Ej.: Closet 4 bahías" required />
          </div>
          <div class="admin-field">
            <label>Código único *</label>
            <input class="admin-input" name="code" placeholder="closet_4_bahias" pattern="[a-z0-9_]+" required />
          </div>
          <div class="admin-field">
            <label>Tipo de mueble *</label>
            <select class="admin-input" name="typeId">
              ${TYPES.map((type) => `<option value="${type.id}"${type.id === defaultType.id ? " selected" : ""}>${escapeHtml(type.name)} · ${escapeHtml(type.blueprint)}</option>`).join("")}
            </select>
          </div>
          <div class="admin-field">
            <label>Precio de referencia (US$)</label>
            <input class="admin-input" name="price" type="number" step="0.01" min="1" value="${ref.price}" />
          </div>
          <div class="admin-field" style="grid-column:1 / -1">
            <label>Descripción</label>
            <input class="admin-input" name="desc" placeholder="Descripción corta del arquetipo" />
          </div>
        </div>

        <div class="eyebrow" style="margin:2px 0 7px">Dimensiones recomendadas</div>
        <div class="admin-field-grid admin-field-grid--three">
          <div class="admin-field">
            <label>Ancho (cm)</label>
            <input class="admin-input" name="widthCm" type="number" min="10" max="500" value="${ref.dimsObj.widthCm}" />
          </div>
          <div class="admin-field">
            <label>Fondo (cm)</label>
            <input class="admin-input" name="depthCm" type="number" min="10" max="200" value="${ref.dimsObj.depthCm}" />
          </div>
          <div class="admin-field">
            <label>Alto (cm)</label>
            <input class="admin-input" name="heightCm" type="number" min="10" max="350" value="${ref.dimsObj.heightCm}" />
          </div>
        </div>

        <div class="modal__note">
          Al crear el arquetipo, hereda automáticamente los pasos, campos y opciones del tipo seleccionado. Aquí solo se definen sus valores recomendados y datos comerciales; después podrás ajustar límites, materiales e imagen.
        </div>

        <div class="modal__actions">
          <button class="admin-btn admin-btn--ghost" type="button" data-action="close-new-archetype">Cancelar</button>
          <button class="admin-btn admin-btn--primary" type="submit">Crear arquetipo</button>
        </div>
      </form>
    </div>
  `;
}

function createArchetypeFromForm(form) {
  const data = new FormData(form);
  const type = getType(String(data.get("typeId") || "")) || getType("closet");
  const name = String(data.get("name") || "").trim();
  const code = String(data.get("code") || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!name || !code) {
    showToast("Completa el nombre y un código válido.");
    return;
  }
  if (TYPES.some((item) => item.models.some((model) => model.id === code))) {
    showToast("Ya existe un arquetipo con ese código. Usa uno diferente.");
    return;
  }

  const ref = getRecommendedModel(type);
  const num = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  const widthCm = Math.round(num(data.get("widthCm"), ref.dimsObj.widthCm));
  const depthCm = Math.round(num(data.get("depthCm"), ref.dimsObj.depthCm));
  const heightCm = Math.round(num(data.get("heightCm"), ref.dimsObj.heightCm));
  const price = Math.round(num(data.get("price"), ref.price) * 100) / 100;
  const desc = String(data.get("desc") || "").trim() || "Arquetipo definido por administrador";
  const model = {
    id: code,
    name,
    desc,
    dims: `${widthCm} × ${depthCm} × ${heightCm} cm`,
    dimsObj: { widthCm, depthCm, heightCm },
    price,
    badge: "Nuevo",
    isCustom: true,
  };

  if (type.id === "closet") {
    const source = ref.bays || defaultClosetBays();
    model.bays = source.map((bay) => ({ widthCm: bay.widthCm, modules: [...bay.modules] }));
  }

  type.models.push(model);
  state.adminTypeId = type.id;
  state.adminArchetypeId = model.id;
  state.adminArchetypeTypeFilter = type.id;
  state.adminSection = "archetypes";
  state.modalNewArchetype = false;
  renderAdmin();
  showToast(`Arquetipo «${name}» creado para ${type.name}. Hereda el menú del tipo.`);
}

/* Events */
function onActionClick(event) {
  if (event.target.classList.contains("modal-backdrop")) {
    state.modalNewArchetype = false;
    renderAdmin();
    return;
  }

  const tab = event.target.closest(".proto-tab");
  if (tab) {
    state.view = tab.dataset.view;
    render();
    return;
  }

  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "category") {
    state.category = target.dataset.cat;
    render();
  } else if (action === "select-type") {
    state.selectedTypeId = target.dataset.type;
    state.selectedModelId = null;
    state.screen = "model";
    state.currentStepId = null;
    render();
  } else if (action === "back-types") {
    state.screen = "type";
    state.selectedModelId = null;
    render();
  } else if (action === "back-models") {
    state.screen = "model";
    state.selectedModelId = null;
    render();
  } else if (action === "select-model") {
    const type = getCurrentType();
    const model = getModel(type, target.dataset.model);
    if (!type || !model) return;
    state.selectedModelId = model.id;
    state.dims = { ...model.dimsObj };
    state.doorStyle = "hinged";
    state.doorCount = type.id === "closet" ? 3 : 2;
    state.doorOpening = "left";
    if (type.id === "closet" && model.bays) {
      state.bays = model.bays.map((bay, idx) => ({
        id: `bay-${idx + 1}`,
        widthCm: bay.widthCm,
        modules: [...bay.modules],
      }));
      state.baySeq = state.bays.length + 1;
    } else if (type.id === "closet") {
      state.bays = defaultClosetBays();
      state.baySeq = state.bays.length + 1;
    }
    const visible = getSteps(type);
    state.currentStepId = visible.find((s) => !s.fixed)?.id || "dimensions";
    state.screen = "config";
    render();
  } else if (action === "custom-model") {
    showToast("Prototipo: abriría el configurador con las medidas mínimas del tipo.");
  } else if (action === "focus-types") {
    state.screen = "type";
    render();
  } else if (action === "step") {
    const stepId = target.dataset.step;
    if (stepId === "type") {
      state.screen = "type";
      state.selectedModelId = null;
      render();
    } else if (stepId === "model") {
      state.screen = "model";
      state.selectedModelId = null;
      render();
    } else {
      state.currentStepId = stepId;
      render();
    }
  } else if (action === "add-bay") {
    state.bays.push({ id: `bay-${state.baySeq}`, widthCm: 60, modules: ["shelf", "hang"] });
    state.baySeq += 1;
    render();
  } else if (action === "remove-bay") {
    if (state.bays.length > 1) {
      state.bays = state.bays.filter((bay) => bay.id !== target.dataset.bay);
      render();
    }
  } else if (action === "add-module") {
    const bay = state.bays.find((b) => b.id === target.dataset.bay);
    if (!bay) return;
    const currentCount = bay.modules.length;
    bay.modules.push(MODULE_TYPES[currentCount % MODULE_TYPES.length].id);
    render();
  } else if (action === "remove-module") {
    const bay = state.bays.find((b) => b.id === target.dataset.bay);
    const index = Number(target.dataset.index);
    if (bay && bay.modules.length > 1 && Number.isInteger(index)) {
      bay.modules.splice(index, 1);
      render();
    }
  } else if (action === "door-style") {
    state.doorStyle = target.dataset.value;
    render();
  } else if (action === "door-opening") {
    state.doorOpening = target.dataset.value;
    render();
  } else if (action === "primary-material") {
    state.primaryMaterial = target.dataset.value;
    render();
  } else if (action === "secondary-material") {
    state.secondaryMaterial = target.dataset.value;
    render();
  } else if (action === "add-to-cart") {
    showToast("Prototipo visual: aquí se validaría y añadiría la configuración al carrito.");
  } else if (action === "admin-section") {
    state.adminSection = target.dataset.section;
    renderAdmin();
  } else if (action === "admin-select-type") {
    state.adminTypeId = target.dataset.type;
    const steps = ADMIN_STEPS[state.adminTypeId];
    state.adminStepId = (steps.find((step) => !step.fixed) || steps[0]).id;
    renderAdmin();
  } else if (action === "admin-select-step") {
    state.adminStepId = target.dataset.step;
    renderAdmin();
  } else if (action === "admin-select-archetype") {
    state.adminArchetypeId = target.dataset.model;
    renderAdmin();
  } else if (action === "open-new-archetype") {
    state.newArchetypeTypeId = state.adminArchetypeTypeFilter !== "all" ? state.adminArchetypeTypeFilter : state.adminTypeId;
    state.modalNewArchetype = true;
    renderAdmin();
  } else if (action === "close-new-archetype") {
    state.modalNewArchetype = false;
    renderAdmin();
  } else if (action === "admin-go-type") {
    state.adminSection = "types";
    state.adminTypeId = target.dataset.type;
    const steps = ADMIN_STEPS[state.adminTypeId];
    state.adminStepId = (steps.find((step) => !step.fixed) || steps[0]).id;
    renderAdmin();
  } else if (action === "move-step") {
    moveAdminStep(target.dataset.step, Number(target.dataset.dir));
  } else if (action === "admin-add-step") {
    showToast("Prototipo: se añadiría un paso configurable al menú del tipo.");
  } else if (action === "admin-add-field") {
    showToast("Prototipo: el campo se añadiría al paso dentro del tipo de mueble.");
  } else if (action === "admin-toast-field") {
    showToast("Prototipo: aquí se editaría la etiqueta, tipo y validación del campo.");
  } else if (action === "admin-toast-type") {
    showToast("Prototipo: un tipo nuevo requiere un blueprint/solver en el core.");
  } else if (action === "admin-toast") {
    showToast("Prototipo: los cambios del tipo se guardarían en Odoo.");
  }
}

function onChange(event) {
  const target = event.target;
  const field = target.dataset.field;
  if (!field) return;

  if (field === "bay-width") {
    const bay = state.bays.find((b) => b.id === target.dataset.bay);
    if (!bay) return;
    const value = Number(target.value);
    bay.widthCm = Math.max(30, Math.min(120, Number.isFinite(value) ? Math.round(value) : bay.widthCm));
    render();
  } else if (field === "module-type") {
    const bay = state.bays.find((b) => b.id === target.dataset.bay);
    const index = Number(target.dataset.index);
    if (!bay || !Number.isInteger(index)) return;
    bay.modules[index] = target.value;
    render();
  } else if (field.startsWith("dims-")) {
    const key = field.replace("dims-", "");
    const value = Number(target.value);
    if (state.dims[key] !== undefined && Number.isFinite(value)) {
      state.dims[key] = Math.max(20, Math.min(400, Math.round(value)));
      render();
    }
  } else if (field === "door-count") {
    state.doorCount = Math.max(1, Math.min(8, Math.round(Number(target.value) || 1)));
    render();
  } else if (field === "hardware") {
    state.hardware = target.value;
    render();
  } else if (field === "admin-visible") {
    const type = getType(state.adminTypeId);
    const step = ADMIN_STEPS[type.id].find((s) => s.id === target.dataset.step);
    if (step) {
      step.visible = target.checked;
      renderAdmin();
    }
  } else if (field === "admin-archetype-type-filter") {
    state.adminArchetypeTypeFilter = target.value;
    const filteredTypes = target.value === "all" ? TYPES : TYPES.filter((type) => type.id === target.value);
    const first = filteredTypes.flatMap((type) => type.models.map((model) => ({ type, model })))[0];
    if (first) state.adminArchetypeId = first.model.id;
    renderAdmin();
  }
}

function moveAdminStep(stepId, direction) {
  const type = getType(state.adminTypeId);
  const steps = ADMIN_STEPS[type.id];
  const index = steps.findIndex((s) => s.id === stepId);
  if (index < 0 || !direction) return;
  let targetIndex = index + direction;
  while (targetIndex >= 0 && targetIndex < steps.length && steps[targetIndex].fixed) {
    targetIndex += direction;
  }
  if (targetIndex < 0 || targetIndex >= steps.length || steps[targetIndex].fixed) return;
  [steps[index], steps[targetIndex]] = [steps[targetIndex], steps[index]];
  renderAdmin();
}

let toastTimer = null;
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 2600);
}

document.addEventListener("click", onActionClick);
document.addEventListener("change", onChange);
document.addEventListener("submit", (event) => {
  if (event.target && event.target.id === "newArchetypeForm") {
    event.preventDefault();
    createArchetypeFromForm(event.target);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.modalNewArchetype) {
    state.modalNewArchetype = false;
    renderAdmin();
  }
});

state.selectedTypeId = null;
state.screen = "type";
render();
