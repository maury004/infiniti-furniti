"""Datos semilla e inicialización idempotente de la fabricación bajo demanda."""

WORKCENTER_SEED = [
    {
        "code": "WC-MELAMINA",
        "name": "Producción Melamina",
        "sequence": 10,
        "costs_hour": 3.875,
    },
    {
        "code": "WC-MDF",
        "name": "Producción MDF",
        "sequence": 20,
        "costs_hour": 3.875,
    },
    {
        "code": "WC-MADERA",
        "name": "Producción Madera",
        "sequence": 30,
        "costs_hour": 3.875,
    },
    {
        "code": "WC-METAL",
        "name": "Producción Metal",
        "sequence": 40,
        "costs_hour": 3.875,
    },
    {
        "code": "WC-ENSAMBLAJE",
        "name": "Ensamblaje",
        "sequence": 50,
        "costs_hour": 3.875,
    },
    {
        "code": "WC-ACABADOS",
        "name": "Acabados",
        "sequence": 60,
        "costs_hour": 3.875,
    },
]

# Código de tipo de material -> (código de centro, nombre de operación, minutos)
MATERIAL_TYPE_ROUTING_SEED = {
    "melamine": ("WC-MELAMINA", "Corte y preparación", 30.0),
    "textured_melamine": ("WC-MELAMINA", "Corte y preparación", 30.0),
    "mdf_lacquered": ("WC-MDF", "Corte y preparación", 35.0),
    "plywood": ("WC-MADERA", "Transformación de madera", 40.0),
    "solid_wood": ("WC-MADERA", "Transformación de madera", 45.0),
}


def _labor_hourly_rate(env):
    """Tarifa horaria derivada del sueldo mensual configurado (620/160 = 3,875 por defecto)."""
    if "infiniti.settings" in env:
        settings = env["infiniti.settings"].sudo().get_settings()
        return settings.labor_hourly_rate or 3.875
    return 3.875


def ensure_workcenters(env):
    """Crea los centros de trabajo propuestos que falten por empresa (idempotente)."""
    Workcenter = env["mrp.workcenter"].sudo()
    company = env.company.sudo()
    hourly_rate = _labor_hourly_rate(env)
    existing = {
        (wc.code or ""): wc
        for wc in Workcenter.with_context(active_test=False).search(
            ["|", ("company_id", "=", company.id), ("company_id", "=", False)]
        )
    }
    created = 0
    for row in WORKCENTER_SEED:
        if row["code"] in existing and existing[row["code"]]:
            continue
        Workcenter.create(
            {
                "name": row["name"],
                "code": row["code"],
                "sequence": row["sequence"],
                "costs_hour": hourly_rate,
                "company_id": company.id,
            }
        )
        created += 1
    return created


def ensure_workcenter_rates(env):
    """Sincroniza la tarifa por hora de los centros semilla con el sueldo configurado."""
    Workcenter = env["mrp.workcenter"].sudo()
    hourly_rate = _labor_hourly_rate(env)
    updated = 0
    for row in WORKCENTER_SEED:
        workcenter = Workcenter.with_context(active_test=False).search(
            [("code", "=", row["code"])], limit=1
        )
        if workcenter and abs((workcenter.costs_hour or 0.0) - hourly_rate) > 1e-6:
            workcenter.write({"costs_hour": hourly_rate})
            updated += 1
    return updated


def ensure_material_type_routing(env):
    """Asigna centro/operación por defecto a los tipos de material de la semilla sin pisar ediciones."""
    MaterialType = env["infiniti.material.type"].sudo()
    Workcenter = env["mrp.workcenter"].sudo()
    workcenters = {
        wc.code: wc
        for wc in Workcenter.with_context(active_test=False).search(
            [("company_id", "in", [env.company.id, False])]
        )
        if wc.code
    }
    updated = 0
    for code, (wc_code, operation_name, duration) in MATERIAL_TYPE_ROUTING_SEED.items():
        material_type = MaterialType.with_context(active_test=False).search(
            [("code", "=", code)], limit=1
        )
        if not material_type:
            continue
        vals = {}
        if not material_type.workcenter_id and wc_code in workcenters:
            vals["workcenter_id"] = workcenters[wc_code].id
        if not material_type.operation_name:
            vals["operation_name"] = operation_name
        if not material_type.operation_duration_minutes:
            vals["operation_duration_minutes"] = duration
        if vals:
            material_type.write(vals)
            updated += 1
    return updated


def ensure_catalog_products(env):
    """Crea/vincula los productos de inventario de materiales, cantos y herrajes existentes."""
    service = env["infiniti.manufacturing.service"].sudo()
    service.ensure_all_products()
    return True


def ensure_manufacturing_settings(env):
    """Activa rutas, crea la plantilla de mueble configurado y asigna centros globales."""
    service = env["infiniti.manufacturing.service"].sudo()
    service.ensure_routes()
    settings = env["infiniti.settings"].sudo().get_settings()
    workcenters = {
        wc.code: wc
        for wc in env["mrp.workcenter"].sudo().with_context(active_test=False).search(
            [("company_id", "in", [env.company.id, False])]
        )
        if wc.code
    }
    vals = {}
    if not settings.assembly_workcenter_id and "WC-ENSAMBLAJE" in workcenters:
        vals["assembly_workcenter_id"] = workcenters["WC-ENSAMBLAJE"].id
    if not settings.finishing_workcenter_id and "WC-ACABADOS" in workcenters:
        vals["finishing_workcenter_id"] = workcenters["WC-ACABADOS"].id
    if vals:
        settings.write(vals)
    service.ensure_configured_template()
    return True


def post_init_hook(env):
    """Semilla de fabricación: productos, centros, mapeo, rutas y plantilla configurada."""
    ensure_workcenters(env)
    ensure_workcenter_rates(env)
    ensure_material_type_routing(env)
    ensure_catalog_products(env)
    ensure_manufacturing_settings(env)
