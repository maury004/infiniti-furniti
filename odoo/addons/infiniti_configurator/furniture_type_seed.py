"""Semilla idempotente de tipos de mueble, pasos y campos del configurador."""

import json

FURNITURE_TYPE_SEED = [
    {
        "code": "organizer",
        "name": "Organizador",
        "category": "Organización",
        "sequence": 10,
        "icon": "▦",
        "description": "Estantes, cubos y grillas abiertas",
        "long_description": "Muebles de almacenamiento abierto con grillas y cubos configurables.",
        "blueprint": "box_layout",
        "capabilities": ["Columnas y filas", "Repisas", "Cajones opcionales", "Puertas", "Fondo y zócalo"],
    },
    {
        "code": "closet",
        "name": "Closet",
        "category": "Dormitorio",
        "sequence": 20,
        "icon": "▥",
        "description": "Clósets y vestidores por bahías",
        "long_description": "Clósets modulares con bahías repetibles, barras de colgar, cajones y puertas.",
        "blueprint": "modular_closet",
        "capabilities": ["Bahías repetibles", "Barras de colgar", "Repisas y cajones", "Zapatero", "Puertas batientes o corredizas"],
    },
    {
        "code": "nightstand",
        "name": "Velador",
        "category": "Dormitorio",
        "sequence": 30,
        "icon": "▤",
        "description": "Mesas de noche con cajones y nicho",
        "long_description": "Veladores a medida con cajones, nicho abierto y soporte a piso o colgado.",
        "blueprint": "box_layout",
        "capabilities": ["Cajones", "Nicho abierto", "Puerta opcional", "Patas o zócalo", "Pasacables"],
    },
    {
        "code": "corner_cabinet",
        "name": "Esquinero",
        "category": "Especiales",
        "sequence": 40,
        "icon": "◢",
        "description": "Muebles en L o diagonal para esquinas",
        "long_description": "Muebles esquineros en L o diagonal con tramos independientes y módulo de esquina.",
        "blueprint": "corner_cabinet",
        "capabilities": ["Dos tramos", "Ángulo configurable", "Módulo de esquina", "Repisas y cajones", "Puertas y frentes"],
    },
    {
        "code": "desk",
        "name": "Escritorio",
        "category": "Trabajo",
        "sequence": 50,
        "icon": "⌸",
        "description": "Escritorios rectos, con cajonera o altos",
        "long_description": "Escritorios a medida con tablero, soportes, hueco de piernas y cajonera opcional.",
        "blueprint": "desk",
        "capabilities": ["Tablero a medida", "Soportes laterales o patas", "Cajonera", "Hueco de piernas", "Pasacables"],
    },
    {
        "code": "dresser",
        "name": "Cómoda",
        "category": "Dormitorio",
        "sequence": 60,
        "icon": "▤",
        "description": "Cómodas de cajones para dormitorio",
        "long_description": "Cómodas con filas de cajones, tiradores y espejo opcional.",
        "blueprint": "box_layout",
        "capabilities": ["Filas de cajones", "Tiradores", "Espejo opcional", "Patas o zócalo", "Fondo"],
    },
    {
        "code": "shoe_rack",
        "name": "Zapatera",
        "category": "Organización",
        "sequence": 70,
        "icon": "▥",
        "description": "Zapateras abiertas, con banco o torre",
        "long_description": "Zapateras de niveles inclinados o rectos, con banco y puertas opcionales.",
        "blueprint": "box_layout",
        "capabilities": ["Niveles inclinados", "Banco", "Puertas", "Torre vertical", "Fondo"],
    },
    {
        "code": "vanity",
        "name": "Peinadora",
        "category": "Dormitorio",
        "sequence": 80,
        "icon": "◉",
        "description": "Peinadoras con espejo y cajones",
        "long_description": "Peinadoras con tablero, espejo, cajones y accesorios de tocador.",
        "blueprint": "desk",
        "capabilities": ["Espejo", "Cajones y nicho", "Tablero", "Iluminación opcional", "Soporte"],
    },
    {
        "code": "under_stairs_cabinet",
        "name": "Bajo escalera",
        "category": "Especiales",
        "sequence": 90,
        "icon": "◺",
        "description": "Muebles con cubierta inclinada y maletero",
        "long_description": "Mueble bajo escalera con cubierta inclinada, maletero y cajones o puertas.",
        "blueprint": "sloped_cabinet",
        "capabilities": ["Cubierta inclinada", "Maletero", "Repisas y divisiones", "Cajones", "Puertas y respaldo"],
    },
    {
        "code": "bench",
        "name": "Banco",
        "category": "Especiales",
        "sequence": 100,
        "icon": "▭",
        "description": "Bancos y muebles de recibidor",
        "long_description": "Bancos recibidores con repisas, cajones y puertas opcionales.",
        "blueprint": "flat_bench",
        "capabilities": ["Altura uniforme", "Repisas", "Cajones", "Puertas", "Respaldo"],
    },
]


def _f(key, label, kind, **extra):
    data = {"key": key, "label": label, "kind": kind}
    data.update({name: value for name, value in extra.items() if value is not None})
    return data


def _door_mode_options():
    return [
        {"value": "none", "label": "Sin puertas", "ariaLabel": "Sin puertas"},
        {"value": "horizontal", "label": "Horizontal", "ariaLabel": "Puertas por división horizontal"},
        {"value": "vertical", "label": "Vertical", "ariaLabel": "Puertas por división vertical"},
    ]


def _door_opening_options():
    return [
        {"value": "left", "label": "Izquierda", "ariaLabel": "Apertura de puerta izquierda"},
        {"value": "right", "label": "Derecha", "ariaLabel": "Apertura de puerta derecha"},
        {"value": "up", "label": "Arriba", "ariaLabel": "Apertura de puerta arriba"},
        {"value": "down", "label": "Abajo", "ariaLabel": "Apertura de puerta abajo"},
    ]


def _material_fields():
    return [
        _f(
            "materials.primaryId",
            "Tablero principal (laterales, base, repisas)",
            "material",
            optionsSource="allowedMaterials",
            showFilterNote=True,
            required=True,
        ),
        _f(
            "materials.secondaryId",
            "Tablero secundario (cubierta y frentes)",
            "material",
            optionsSource="allowedMaterials",
            required=True,
        ),
        _f(
            "params.backPanel.enabled",
            "Incluir respaldo",
            "toggle",
            hint="Opcional: fondo trasero del mueble",
            lockedWhenArchetypeFlag="backPanelRequired",
        ),
        _f(
            "params.backPanel.materialId",
            "Color y tipo de material",
            "select",
            optionsSource="allowedMaterials",
            visibleWhen={"field": "params.backPanel.enabled", "op": "eq", "value": True},
            required=True,
        ),
        _f(
            "params.backPanel.thicknessMode",
            "Espesor del respaldo",
            "segmented",
            options=[
                {"value": "same", "label": "Igual al mueble", "ariaLabel": "Espesor igual al mueble"},
                {"value": "custom", "label": "Personalizado", "ariaLabel": "Espesor personalizado"},
            ],
            visibleWhen={"field": "params.backPanel.enabled", "op": "eq", "value": True},
        ),
        _f(
            "params.backPanel.thicknessMm",
            "Espesor personalizado",
            "number",
            unit="mm",
            min=0.5,
            max=50,
            step=0.5,
            hint="Habitual para respaldos: 3 mm. Rango permitido 0,5–50 mm.",
            visibleWhen={
                "all": [
                    {"field": "params.backPanel.enabled", "op": "eq", "value": True},
                    {"field": "params.backPanel.thicknessMode", "op": "eq", "value": "custom"},
                ]
            },
        ),
        _f(
            "materials.hardwareId",
            "Herraje de cajones",
            "hardware",
            optionsSource="hardware",
            required=True,
        ),
    ]


def _cabinet_steps(flat):
    dimensions = [
        _f(
            "dimensions.widthCm",
            "Ancho total",
            "number",
            unit="cm",
            minLimit="minWidthCm",
            maxLimit="maxWidthCm",
            required=True,
        ),
        _f(
            "dimensions.depthCm",
            "Fondo",
            "number",
            unit="cm",
            minLimit="minDepthCm",
            maxLimit="maxDepthCm",
            required=True,
        ),
    ]
    if flat:
        dimensions.append(
            _f(
                "dimensions.heightLeftCm",
                "Alto",
                "number",
                unit="cm",
                hint="Misma altura en ambos lados",
                minLimit="minHeightCm",
                maxLimit="maxHeightCm",
                mirrorTo=["dimensions.heightRightCm"],
                required=True,
            )
        )
    else:
        dimensions.extend(
            [
                _f(
                    "dimensions.heightLeftCm",
                    "Alto lado izquierdo",
                    "number",
                    unit="cm",
                    minLimit="minHeightCm",
                    maxLimit="maxHeightCm",
                    required=True,
                ),
                _f(
                    "dimensions.heightRightCm",
                    "Alto lado derecho",
                    "number",
                    unit="cm",
                    hint="Lado bajo: allí se apilan los cajones",
                    minLimit="minHeightCm",
                    maxLimit="maxHeightCm",
                    required=True,
                ),
            ]
        )

    interior = [
        _f(
            "params.interior.shelvesCount",
            "Repisas",
            "integer",
            hint="Balda horizontal en el cuerpo principal",
            minLimit="minShelves",
            maxLimit="maxShelves",
        ),
        _f(
            "params.interior.verticalDivisionsPerShelf",
            "Divisiones verticales por división horizontal",
            "integer",
            hint="Se aplican al nivel inferior, a cada vano entre repisas y al maletero",
            minLimit="minVerticalDivisionsPerShelf",
            maxLimit="maxVerticalDivisionsPerShelf",
        ),
        _f(
            "params.interior.drawersCount",
            "Cajones",
            "integer",
            hint="Un kit de herraje por cajón",
            minLimit="minDrawers",
            maxLimit="maxDrawers",
        ),
        _f("params.doors.mode", "Puertas", "segmented", options=_door_mode_options()),
        _f(
            "params.doors.opening",
            "Sentido de apertura",
            "segmented",
            options=_door_opening_options(),
            visibleWhen={"field": "params.doors.mode", "op": "neq", "value": "none"},
        ),
        _f(
            "params.interior.drawerGapMm",
            "Holgura entre frentes",
            "number",
            unit="mm",
            step=0.5,
            minLimit="minDrawerGapMm",
            maxLimit="maxDrawerGapMm",
        ),
        _f(
            "params.interior.drawerTypeId",
            "Tipo de cajón",
            "select",
            optionsSource="drawerTypes",
        ),
        _f(
            "viewport.openFactor",
            "Abrir cajones (vista)",
            "number",
            unit="percent",
            min=0,
            max=1,
            step=0.05,
            enabledWhen={"field": "params.interior.drawersCount", "op": "gt", "value": 0},
        ),
        _f(
            "viewport.openDoorsFactor",
            "Abrir puertas (vista)",
            "number",
            unit="percent",
            min=0,
            max=1,
            step=0.05,
            hint="Solo afecta a la animación de la escena 3D; no cambia medidas, despiece ni precio.",
            visibleWhen={"field": "params.doors.mode", "op": "neq", "value": "none"},
        ),
    ]

    return [
        {
            "code": "arquetipo",
            "title": "Arquetipo",
            "hint": "Tipo de mueble a medida.",
            "sequence": 0,
            "fixed_mode": "start",
            "presentation": "archetype",
            "fields": [],
        },
        {
            "code": "dimensiones",
            "title": "Dimensiones",
            "hint": "Ancho, fondo y alturas.",
            "sequence": 10,
            "fields": dimensions,
            "note": "La geometría interna trabaja en milímetros y los frentes de cajón respetan la zona más baja de la cubierta.",
        },
        {
            "code": "maletero",
            "title": "Maletero",
            "hint": "Compartimento superior.",
            "sequence": 20,
            "optional": True,
            "fields": [
                _f(
                    "params.topCompartment.enabled",
                    "Añadir maletero superior",
                    "toggle",
                    hint="Cierra la cuña superior con una base propia y una tapa inclinada.",
                ),
                _f(
                    "params.topCompartment.heightCm",
                    "Alto del maletero",
                    "number",
                    unit="cm",
                    minLimit="minTopCompartmentHeightCm",
                    maxLimit="maxTopCompartmentHeightCm",
                    visibleWhen={"field": "params.topCompartment.enabled", "op": "eq", "value": True},
                ),
            ],
            "note": "El maletero ocupa la parte alta de la cuña. Si se queda sin hueco útil para el cuerpo inferior, la validación lo marcará como error.",
        },
        {
            "code": "interior",
            "title": "Interior",
            "hint": "Repisas, divisiones verticales, cajones y holguras.",
            "sequence": 30,
            "fields": interior,
            "note": "Las divisiones verticales crean tableros en cada división horizontal y se incluyen en el despiece. La validación bloquea holguras fuera de rango o cajones que no caben bajo la cubierta.",
        },
        {
            "code": "materiales",
            "title": "Materiales",
            "hint": "Tableros y herrajes.",
            "sequence": 40,
            "fields": _material_fields(),
            "note": "Cubierta y frentes en el tablero secundario; estructura en el principal. El precio final se recalcula en el servidor con el catálogo de Odoo.",
        },
        {
            "code": "resumen",
            "title": "Resumen",
            "hint": "Vista y comprobaciones.",
            "sequence": 50,
            "fixed_mode": "end",
            "presentation": "summary",
            "fields": [],
        },
    ]


def _generic_steps():
    return [
        {
            "code": "arquetipo",
            "title": "Arquetipo",
            "hint": "Tipo de mueble a medida.",
            "sequence": 0,
            "fixed_mode": "start",
            "presentation": "archetype",
            "fields": [],
        },
        {
            "code": "dimensiones",
            "title": "Dimensiones",
            "hint": "Ancho, fondo y altura.",
            "sequence": 10,
            "fields": [
                _f("dimensions.widthCm", "Ancho total", "number", unit="cm", minLimit="minWidthCm", maxLimit="maxWidthCm", required=True),
                _f("dimensions.depthCm", "Fondo", "number", unit="cm", minLimit="minDepthCm", maxLimit="maxDepthCm", required=True),
                _f("dimensions.heightCm", "Alto", "number", unit="cm", minLimit="minHeightCm", maxLimit="maxHeightCm", required=True),
            ],
        },
        {
            "code": "interior",
            "title": "Interior",
            "hint": "Repisas, división y cajones.",
            "sequence": 20,
            "fields": [
                _f("params.interior.shelvesCount", "Repisas", "integer", minLimit="minShelves", maxLimit="maxShelves"),
                _f("params.interior.columnsCount", "Columnas", "integer", min=1, max=8),
                _f("params.interior.rowsCount", "Filas", "integer", min=1, max=8),
                _f("params.interior.drawersCount", "Cajones", "integer", minLimit="minDrawers", maxLimit="maxDrawers"),
                _f("params.doors.mode", "Puertas", "segmented", options=_door_mode_options()),
                _f(
                    "params.doors.opening",
                    "Sentido de apertura",
                    "segmented",
                    options=_door_opening_options(),
                    visibleWhen={"field": "params.doors.mode", "op": "neq", "value": "none"},
                ),
            ],
        },
        {
            "code": "materiales",
            "title": "Materiales",
            "hint": "Tableros y herrajes.",
            "sequence": 30,
            "fields": _material_fields(),
        },
        {
            "code": "resumen",
            "title": "Resumen",
            "hint": "Vista y comprobaciones.",
            "sequence": 40,
            "fixed_mode": "end",
            "presentation": "summary",
            "fields": [],
        },
    ]


def _layout_layout_steps(code):
    support_options = [
        {"value": "sides", "label": "Laterales", "ariaLabel": "Soportes laterales"},
        {"value": "legs", "label": "Patas", "ariaLabel": "Patas"},
        {"value": "pedestal", "label": "Cajonera", "ariaLabel": "Soporte con cajonera"},
    ]
    pedestal_options = [
        {"value": "left", "label": "Izquierda", "ariaLabel": "Cajonera a la izquierda"},
        {"value": "right", "label": "Derecha", "ariaLabel": "Cajonera a la derecha"},
    ]
    bay_options = [
        {"value": "shelf", "label": "Repisas", "ariaLabel": "Módulo de repisas"},
        {"value": "hang", "label": "Colgar", "ariaLabel": "Módulo de colgar"},
        {"value": "drawers", "label": "Cajones", "ariaLabel": "Módulo de cajones"},
        {"value": "shoe", "label": "Zapatero", "ariaLabel": "Módulo de zapatero"},
    ]
    door_style_options = [
        {"value": "hinged", "label": "Batientes", "ariaLabel": "Puertas batientes"},
        {"value": "sliding", "label": "Corredizas", "ariaLabel": "Puertas corredizas"},
    ]

    def doors_fields():
        return [
            _f("params.doors.mode", "Puertas", "segmented", options=_door_mode_options()),
            _f(
                "params.doors.style",
                "Tipo de puerta",
                "segmented",
                options=door_style_options,
                visibleWhen={"field": "params.doors.mode", "op": "neq", "value": "none"},
            ),
            _f(
                "params.doors.opening",
                "Sentido de apertura",
                "segmented",
                options=_door_opening_options(),
                visibleWhen={
                    "all": [
                        {"field": "params.doors.mode", "op": "neq", "value": "none"},
                        {"field": "params.doors.style", "op": "eq", "value": "hinged"},
                    ]
                },
            ),
        ]

    if code == "corner_cabinet":
        dimensions = [
            _f("dimensions.runACm", "Tramo A", "number", unit="cm", minLimit="minWidthCm", maxLimit="maxWidthCm", required=True),
            _f("dimensions.runBCm", "Tramo B", "number", unit="cm", minLimit="minWidthCm", maxLimit="maxWidthCm", required=True),
            _f("dimensions.depthACm", "Fondo tramo A", "number", unit="cm", minLimit="minDepthCm", maxLimit="maxDepthCm", required=True),
            _f("dimensions.depthBCm", "Fondo tramo B", "number", unit="cm", minLimit="minDepthCm", maxLimit="maxDepthCm", required=True),
            _f("dimensions.heightCm", "Alto total", "number", unit="cm", minLimit="minHeightCm", maxLimit="maxHeightCm", mirrorTo=["dimensions.heightLeftCm", "dimensions.heightRightCm"], required=True),
            _f("dimensions.angleDeg", "Ángulo de encuentro", "integer", min=45, max=135, required=True),
        ]
    else:
        dimensions = [
            _f("dimensions.widthCm", "Ancho total", "number", unit="cm", minLimit="minWidthCm", maxLimit="maxWidthCm", required=True),
            _f("dimensions.depthCm", "Fondo", "number", unit="cm", minLimit="minDepthCm", maxLimit="maxDepthCm", required=True),
            _f("dimensions.heightCm", "Alto total", "number", unit="cm", minLimit="minHeightCm", maxLimit="maxHeightCm", mirrorTo=["dimensions.heightLeftCm", "dimensions.heightRightCm"], required=True),
        ]

    if code == "organizer":
        interior = [
            _f("params.interior.columnsCount", "Columnas", "integer", min=1, max=8),
            _f("params.interior.rowsCount", "Filas", "integer", min=1, max=8),
            _f("params.interior.cubbiesCount", "Cubos abiertos", "integer", min=0, max=64),
            _f("params.interior.shelvesCount", "Repisas interiores", "integer", minLimit="minShelves", maxLimit="maxShelves"),
            _f("params.interior.verticalDivisionsPerShelf", "Divisiones verticales", "integer", minLimit="minVerticalDivisionsPerShelf", maxLimit="maxVerticalDivisionsPerShelf"),
            _f("params.interior.drawersCount", "Cajones", "integer", minLimit="minDrawers", maxLimit="maxDrawers"),
            _f("params.interior.drawerGapMm", "Holgura entre frentes", "number", unit="mm", step=0.5, minLimit="minDrawerGapMm", maxLimit="maxDrawerGapMm"),
            _f("params.interior.lightEnabled", "Luces LED", "toggle", hint="Kit de iluminación LED interior como insumo adicional"),
        ] + doors_fields()
    elif code == "nightstand":
        interior = [
            _f("params.interior.drawersCount", "Cajones", "integer", minLimit="minDrawers", maxLimit="maxDrawers"),
            _f("params.interior.shelvesCount", "Repisas", "integer", minLimit="minShelves", maxLimit="maxShelves"),
            _f("params.interior.drawerGapMm", "Holgura entre frentes", "number", unit="mm", step=0.5, minLimit="minDrawerGapMm", maxLimit="maxDrawerGapMm"),
            _f("params.interior.nicheEnabled", "Nicho abierto", "toggle"),
            _f("params.interior.nicheHeightCm", "Alto del nicho", "number", unit="cm", min=8, max=80, visibleWhen={"field": "params.interior.nicheEnabled", "op": "eq", "value": True}),
            _f("params.interior.supportType", "Soporte", "segmented", options=support_options),
            _f("params.interior.legHeightCm", "Alto de patas", "number", unit="cm", min=5, max=40, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "legs"}),
            _f("params.interior.plinthHeightCm", "Alto del zócalo", "number", unit="cm", min=0, max=25, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "sides"}),
            _f("params.interior.wallMounted", "Fijación a pared", "toggle"),
            _f("params.interior.cableGrommetEnabled", "Pasacables", "toggle"),
            _f("params.interior.lightEnabled", "Luces LED", "toggle", hint="Kit de iluminación LED interior como insumo adicional"),
        ] + doors_fields()
    elif code == "dresser":
        interior = [
            _f("params.interior.columnsCount", "Columnas de cajones", "integer", min=1, max=6),
            _f("params.interior.drawersPerColumn", "Cajones por columna", "integer", min=1, max=8),
            _f("params.interior.drawerGapMm", "Holgura entre frentes", "number", unit="mm", step=0.5, minLimit="minDrawerGapMm", maxLimit="maxDrawerGapMm"),
            _f("params.interior.mirrorEnabled", "Espejo de apoyo", "toggle"),
            _f("params.interior.lightEnabled", "Luces LED", "toggle", hint="Kit de iluminación LED interior como insumo adicional"),
            _f("params.interior.supportType", "Soporte", "segmented", options=support_options),
            _f("params.interior.legHeightCm", "Alto de patas", "number", unit="cm", min=5, max=40, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "legs"}),
            _f("params.interior.plinthHeightCm", "Alto del zócalo", "number", unit="cm", min=0, max=25, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "sides"}),
        ]
    elif code == "shoe_rack":
        interior = [
            _f("params.interior.shoeLevels", "Niveles para calzado", "integer", min=1, max=8),
            _f("params.interior.shoeTilted", "Niveles inclinados", "toggle"),
            _f("params.interior.benchEnabled", "Banco superior", "toggle"),
            _f("params.interior.benchHeightCm", "Alto del banco", "number", unit="cm", min=30, max=55, visibleWhen={"field": "params.interior.benchEnabled", "op": "eq", "value": True}),
            _f("params.interior.towerEnabled", "Torre vertical", "toggle"),
        ] + doors_fields()
    elif code in ("desk", "vanity"):
        interior = [
            _f("params.interior.supportType", "Soporte", "segmented", options=support_options),
            _f("params.interior.pedestalSide", "Lado de la cajonera", "segmented", options=pedestal_options, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "pedestal"}),
            _f("params.interior.pedestalDrawers", "Cajones de cajonera", "integer", min=1, max=6, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "pedestal"}),
            _f("params.interior.kneeSpaceWidthCm", "Hueco de piernas (ancho)", "number", unit="cm", min=35, max=120),
            _f("params.interior.kneeSpaceHeightCm", "Hueco de piernas (alto)", "number", unit="cm", min=55, max=90),
            _f("params.interior.modestyPanelEnabled", "Panel frontal / falda", "toggle"),
            _f("params.interior.cableGrommetEnabled", "Pasacables", "toggle"),
            _f("params.interior.legHeightCm", "Alto de patas", "number", unit="cm", min=5, max=80, visibleWhen={"field": "params.interior.supportType", "op": "eq", "value": "legs"}),
        ]
        if code == "vanity":
            interior += [
                _f("params.interior.mirrorEnabled", "Espejo", "toggle"),
                _f("params.interior.lightEnabled", "Luces LED", "toggle", hint="Tira LED bajo el espejo como insumo adicional"),
                _f("params.interior.drawersCount", "Cajones laterales", "integer", minLimit="minDrawers", maxLimit="maxDrawers"),
                _f("params.interior.nicheEnabled", "Nicho abierto", "toggle"),
            ]
    elif code == "closet":
        interior = [
            _f(
                "params.bays",
                "Bahías del closet",
                "repeatable",
                itemLabel="Bahía",
                defaultItem={"id": "bahia", "widthCm": 80, "modules": ["shelf", "hang"]},
                itemFields=[
                    _f("widthCm", "Ancho de la bahía", "number", unit="cm", min=30, max=200, step=1, required=True),
                    _f("modules", "Módulos", "segmented", multiple=True, options=bay_options),
                ],
            ),
            _f("params.interior.hangingRodEnabled", "Incluir barras de colgar", "toggle"),
            _f("params.interior.lightEnabled", "Luces LED", "toggle", hint="Kit de iluminación LED interior como insumo adicional"),
        ]
    else:
        interior = []

    interior = list(interior) + [
        _f(
            "params.interior.drawerTypeId",
            "Tipo de cajón",
            "select",
            optionsSource="drawerTypes",
        )
    ]

    steps = [
        {
            "code": "arquetipo",
            "title": "Arquetipo",
            "hint": "Tipo de mueble a medida.",
            "sequence": 0,
            "fixed_mode": "start",
            "presentation": "archetype",
            "fields": [],
        },
        {
            "code": "dimensiones",
            "title": "Dimensiones",
            "hint": "Medidas generales del mueble.",
            "sequence": 10,
            "fields": dimensions,
        },
        {
            "code": "interior",
            "title": "Distribución",
            "hint": "Módulos, repisas, cajones y soportes.",
            "sequence": 20,
            "fields": interior,
        },
    ]
    if code == "closet":
        steps.append(
            {
                "code": "puertas",
                "title": "Puertas y frentes",
                "hint": "Tipo de puerta y sentido de apertura.",
                "sequence": 30,
                "optional": True,
                "fields": doors_fields(),
            }
        )
    steps.append(
        {
            "code": "materiales",
            "title": "Materiales",
            "hint": "Tableros y herrajes.",
            "sequence": 40 if code == "closet" else 30,
            "fields": _material_fields(),
        }
    )
    steps.append(
        {
            "code": "resumen",
            "title": "Resumen",
            "hint": "Vista y comprobaciones.",
            "sequence": 90,
            "fixed_mode": "end",
            "presentation": "summary",
            "fields": [],
        }
    )
    return steps


def _steps_for_type(code, blueprint):
    if code == "under_stairs_cabinet":
        return _cabinet_steps(False)
    if code == "bench":
        return _cabinet_steps(True)
    return _layout_layout_steps(code)


def _field_vals(field):
    condition_keys = ("visibleWhen", "enabledWhen", "requiredWhen")
    condition_vals = {}
    for key in condition_keys:
        if key in field and field[key] is not None:
            condition_vals[key] = json.dumps(field[key], ensure_ascii=False)
    options = field.get("options")
    options_payload = {}
    if options is not None:
        options_payload["options"] = options
    for key in ("optionsSource", "itemLabel", "defaultItem", "itemFields", "multiple"):
        if field.get(key) is not None:
            options_payload[key] = field[key]
    validators = {}
    for key in (
        "min",
        "max",
        "step",
        "minLimit",
        "maxLimit",
        "mirrorTo",
        "lockedWhenArchetypeFlag",
        "showFilterNote",
    ):
        if field.get(key) is not None:
            validators[key] = field[key]
    vals = {
        "field_key": field["key"],
        "label": field["label"],
        "kind": field["kind"],
        "required": bool(field.get("required", False)),
    }
    if field.get("hint"):
        vals["hint"] = field["hint"]
    if field.get("unit"):
        vals["unit"] = field["unit"]
    if condition_vals.get("visibleWhen"):
        vals["visible_condition_json"] = condition_vals["visibleWhen"]
    if condition_vals.get("enabledWhen"):
        vals["enabled_condition_json"] = condition_vals["enabledWhen"]
    if condition_vals.get("requiredWhen"):
        vals["required_condition_json"] = condition_vals["requiredWhen"]
    if options_payload:
        vals["options_json"] = json.dumps(options_payload, ensure_ascii=False)
    if field.get("itemFields") is not None:
        vals["item_fields_json"] = json.dumps(field["itemFields"], ensure_ascii=False)
    if validators:
        vals["validators_json"] = json.dumps(validators, ensure_ascii=False)
    return vals


def ensure_furniture_types(env):
    """Crea tipos, pasos y campos semilla que falten sin sobrescribir ediciones."""
    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    Step = env["infiniti.furniture.type.step"].sudo().with_context(active_test=False)
    Field = env["infiniti.furniture.type.field"].sudo().with_context(active_test=False)
    created = 0
    created_steps = 0
    created_fields = 0
    for seed in FURNITURE_TYPE_SEED:
        type_record = Type.search([("code", "=", seed["code"])], limit=1)
        if not type_record:
            type_record = Type.create(
                {
                    "code": seed["code"],
                    "name": seed["name"],
                    "category": seed["category"],
                    "sequence": seed["sequence"],
                    "icon": seed["icon"],
                    "description": seed["description"],
                    "long_description": seed["long_description"],
                    "blueprint": seed["blueprint"],
                    "capabilities_json": json.dumps(seed["capabilities"], ensure_ascii=False),
                    "material_roles_json": "{}",
                    "hardware_roles_json": "{}",
                    "contract_version": "1.0.0",
                }
            )
            created += 1
        steps = _steps_for_type(seed["code"], seed["blueprint"])
        existing_steps = {step.code: step for step in Step.search([("type_id", "=", type_record.id)])}
        for order, step_seed in enumerate(steps):
            step_record = existing_steps.get(step_seed["code"])
            if not step_record:
                step_vals = {
                    "type_id": type_record.id,
                    "code": step_seed["code"],
                    "title": step_seed["title"],
                    "hint": step_seed.get("hint") or "",
                    "sequence": step_seed.get("sequence", order * 10),
                    "fixed_mode": step_seed.get("fixed_mode") or False,
                    "optional": bool(step_seed.get("optional", False)),
                    "visible": bool(step_seed.get("visible", True)),
                    "presentation": step_seed.get("presentation") or "fields",
                    "note": step_seed.get("note") or False,
                }
                step_record = Step.create(step_vals)
                created_steps += 1
            existing_fields = {
                field.field_key
                for field in Field.search([("step_id", "=", step_record.id)])
            }
            for field_order, field_seed in enumerate(step_seed.get("fields", [])):
                if field_seed["key"] in existing_fields:
                    continue
                field_vals = _field_vals(field_seed)
                field_vals["step_id"] = step_record.id
                field_vals["sequence"] = field_order * 10
                Field.create(field_vals)
                created_fields += 1
    return created, created_steps, created_fields
