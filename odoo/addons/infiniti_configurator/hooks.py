import os

MATERIAL_SEED = [
    {
        "name": "Melamina blanca 18 mm",
        "code": "mel-white-18",
        "sequence": 10,
        "material_type": "melamine",
        "thickness_mm": 18.0,
        "price_per_m2": 28.0,
        "density_kg_m3": 680.0,
        "color_hex": "#F2EFE8",
        "roughness": 0.55,
        "metalness": 0.0,
        "board_width_mm": 2400,
        "board_height_mm": 3050,
    },
    {
        "name": "Roble natural 18 mm",
        "code": "mel-oak-18",
        "sequence": 20,
        "material_type": "melamine",
        "thickness_mm": 18.0,
        "price_per_m2": 39.0,
        "density_kg_m3": 700.0,
        "color_hex": "#B88A5A",
        "roughness": 0.62,
        "metalness": 0.0,
        "board_width_mm": 2400,
        "board_height_mm": 3050,
    },
    {
        "name": "Melamina grafito 18 mm",
        "code": "mel-graphite-18",
        "sequence": 25,
        "material_type": "melamine",
        "thickness_mm": 18.0,
        "price_per_m2": 34.0,
        "density_kg_m3": 690.0,
        "color_hex": "#5B5F66",
        "roughness": 0.58,
        "metalness": 0.0,
        "board_width_mm": 2070,
        "board_height_mm": 2800,
    },
    {
        "name": "Lacado gris perla 19 mm",
        "code": "lac-grey-19",
        "sequence": 30,
        "material_type": "mdf_lacquered",
        "thickness_mm": 19.0,
        "price_per_m2": 54.0,
        "density_kg_m3": 720.0,
        "color_hex": "#C9C7C1",
        "roughness": 0.35,
        "metalness": 0.0,
        "board_width_mm": 2070,
        "board_height_mm": 2800,
    },
    {
        "name": "Melamina texturizada antracita 18 mm",
        "code": "tex-antracite-18",
        "sequence": 40,
        "material_type": "textured_melamine",
        "thickness_mm": 18.0,
        "price_per_m2": 33.0,
        "density_kg_m3": 690.0,
        "color_hex": "#3A3D42",
        "roughness": 0.72,
        "metalness": 0.0,
        "board_width_mm": 2070,
        "board_height_mm": 2800,
    },
    {
        "name": "Contrachapado de abedul 18 mm",
        "code": "ply-birch-18",
        "sequence": 50,
        "material_type": "plywood",
        "thickness_mm": 18.0,
        "price_per_m2": 52.0,
        "density_kg_m3": 680.0,
        "color_hex": "#D9B77C",
        "roughness": 0.6,
        "metalness": 0.0,
        "board_width_mm": 1220,
        "board_height_mm": 2440,
    },
    {
        "name": "Roble macizo 20 mm",
        "code": "solid-oak-20",
        "sequence": 60,
        "material_type": "solid_wood",
        "thickness_mm": 20.0,
        "price_per_m2": 96.0,
        "density_kg_m3": 720.0,
        "color_hex": "#9C6B3F",
        "roughness": 0.58,
        "metalness": 0.0,
        "board_width_mm": 1220,
        "board_height_mm": 2440,
    },
]

EDGEBAND_SEED = [
    {
        "name": "Canto PVC blanco 22 mm",
        "code": "pvc-white-22",
        "sequence": 10,
        "color_hex": "#F2EFE8",
        "thickness_mm": 0.4,
        "price_per_meter": 2.5,
    },
    {
        "name": "Canto PVC roble 22 mm",
        "code": "pvc-oak-22",
        "sequence": 20,
        "color_hex": "#B88A5A",
        "thickness_mm": 0.4,
        "price_per_meter": 3.2,
    },
    {
        "name": "Canto ABS grafito 22 mm",
        "code": "abs-graphite-22",
        "sequence": 30,
        "color_hex": "#3A3D42",
        "thickness_mm": 1.0,
        "price_per_meter": 3.8,
    },
]

MATERIAL_EDGEBAND_SEED = {
    "mel-white-18": "pvc-white-22",
    "mel-oak-18": "pvc-oak-22",
    "mel-graphite-18": "abs-graphite-22",
    "lac-grey-19": "pvc-white-22",
    "tex-antracite-18": "abs-graphite-22",
    "ply-birch-18": "pvc-oak-22",
    "solid-oak-20": "pvc-oak-22",
}

BOARD_SIZE_SEED = [
    {
        "code": "mel-white-2400x3050",
        "name": "Estándar",
        "material_code": "mel-white-18",
        "sequence": 10,
        "width_mm": 2400,
        "height_mm": 3050,
        "lot": "Habitual",
    },
    {
        "code": "mel-white-2070x2800",
        "name": "Estándar reducido",
        "material_code": "mel-white-18",
        "sequence": 20,
        "width_mm": 2070,
        "height_mm": 2800,
        "lot": "Lote alternativo",
    },
    {
        "code": "mel-white-1220x2440",
        "name": "Compacto",
        "material_code": "mel-white-18",
        "sequence": 30,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Lote taller",
    },
    {
        "code": "mel-oak-2400x3050",
        "name": "Estándar",
        "material_code": "mel-oak-18",
        "sequence": 10,
        "width_mm": 2400,
        "height_mm": 3050,
        "lot": "Habitual",
    },
    {
        "code": "mel-oak-1220x2440",
        "name": "Compacto",
        "material_code": "mel-oak-18",
        "sequence": 20,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Lote taller",
    },
    {
        "code": "mel-graphite-2070x2800",
        "name": "Estándar",
        "material_code": "mel-graphite-18",
        "sequence": 10,
        "width_mm": 2070,
        "height_mm": 2800,
        "lot": "Habitual",
    },
    {
        "code": "mel-graphite-1220x2440",
        "name": "Compacto",
        "material_code": "mel-graphite-18",
        "sequence": 20,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Lote taller",
    },
    {
        "code": "lac-grey-2070x2800",
        "name": "Estándar",
        "material_code": "lac-grey-19",
        "sequence": 10,
        "width_mm": 2070,
        "height_mm": 2800,
        "lot": "Habitual",
    },
    {
        "code": "lac-grey-1220x2440",
        "name": "Compacto",
        "material_code": "lac-grey-19",
        "sequence": 20,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Lote taller",
    },
    {
        "code": "tex-antracite-2070x2800",
        "name": "Estándar",
        "material_code": "tex-antracite-18",
        "sequence": 10,
        "width_mm": 2070,
        "height_mm": 2800,
        "lot": "Habitual",
    },
    {
        "code": "tex-antracite-1220x2440",
        "name": "Compacto",
        "material_code": "tex-antracite-18",
        "sequence": 20,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Lote taller",
    },
    {
        "code": "ply-birch-1220x2440",
        "name": "Estándar",
        "material_code": "ply-birch-18",
        "sequence": 10,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Habitual",
    },
    {
        "code": "ply-birch-1525x2440",
        "name": "Ancho",
        "material_code": "ply-birch-18",
        "sequence": 20,
        "width_mm": 1525,
        "height_mm": 2440,
        "lot": "Lote alternativo",
    },
    {
        "code": "solid-oak-1220x2440",
        "name": "Estándar",
        "material_code": "solid-oak-20",
        "sequence": 10,
        "width_mm": 1220,
        "height_mm": 2440,
        "lot": "Habitual",
    },
    {
        "code": "solid-oak-2070x2800",
        "name": "Estándar grande",
        "material_code": "solid-oak-20",
        "sequence": 20,
        "width_mm": 2070,
        "height_mm": 2800,
        "lot": "Lote alternativo",
    },
]

HARDWARE_SEED = [
    {
        "name": "Kit de cajón premium",
        "code": "kit-drawer-premium",
        "sequence": 10,
        "color_hex": "#2B2B2B",
        "unit_price": 25.0,
        "weight_kg": 1.2,
    },
    {
        "name": "Kit de cajón básico",
        "code": "kit-drawer-basic",
        "sequence": 20,
        "color_hex": "#8C8C8C",
        "unit_price": 12.5,
        "weight_kg": 0.9,
    },
]


def ensure_edgebands(env):
    """Crea los tipos de canto de la semilla que falten (idempotente)."""
    EdgeBand = env["infiniti.edgeband"].sudo()
    existing = set(EdgeBand.search([]).mapped("code"))
    missing = [row for row in EDGEBAND_SEED if row["code"] not in existing]
    if missing:
        EdgeBand.create(missing)
    return len(missing)


def ensure_materials(env):
    """Crea los materiales de la semilla que falten (idempotente, no pisa ediciones)."""
    Material = env["infiniti.material"].sudo()
    band_ids = {
        band.code: band.id for band in env["infiniti.edgeband"].sudo().search([])
    }
    existing = set(Material.search([]).mapped("code"))
    missing = []
    for row in MATERIAL_SEED:
        if row["code"] in existing:
            continue
        vals = dict(row)
        band_code = MATERIAL_EDGEBAND_SEED.get(row["code"])
        if band_code and band_code in band_ids:
            vals["default_edge_band_id"] = band_ids[band_code]
        missing.append(vals)
    if missing:
        Material.create(missing)
    return len(missing)


def ensure_material_boards(env):
    """Completa los tamaños de tablero de la semilla en materiales existentes sin configurar."""
    Material = env["infiniti.material"].sudo()
    updated = 0
    for row in MATERIAL_SEED:
        record = Material.search([("code", "=", row["code"])], limit=1)
        if not record:
            continue
        if not record.board_width_mm and not record.board_height_mm:
            record.write(
                {
                    "board_width_mm": row["board_width_mm"],
                    "board_height_mm": row["board_height_mm"],
                }
            )
            updated += 1
    return updated


def ensure_board_sizes(env):
    """Crea las variantes de tablero de la semilla que falten (idempotente, no pisa ediciones)."""
    BoardSize = env["infiniti.board.size"].sudo()
    Material = env["infiniti.material"].sudo()
    material_ids = {m.code: m.id for m in Material.search([])}
    existing = set(BoardSize.with_context(active_test=False).search([]).mapped("code"))
    missing = []
    for row in BOARD_SIZE_SEED:
        if row["code"] in existing:
            continue
        material_id = material_ids.get(row["material_code"])
        if not material_id:
            continue
        missing.append(
            {
                "name": row["name"],
                "code": row["code"],
                "sequence": row["sequence"],
                "material_id": material_id,
                "width_mm": row["width_mm"],
                "height_mm": row["height_mm"],
                "lot": row.get("lot") or False,
                "cost_per_board": row.get("cost_per_board", 0.0),
            }
        )
    if missing:
        BoardSize.create(missing)
    return len(missing)


def ensure_material_edgebands(env):
    """Asigna el canto por defecto de la semilla a materiales existentes sin canto configurado."""
    Material = env["infiniti.material"].sudo()
    EdgeBand = env["infiniti.edgeband"].sudo()
    updated = 0
    for code, band_code in MATERIAL_EDGEBAND_SEED.items():
        record = Material.search([("code", "=", code)], limit=1)
        band = EdgeBand.search([("code", "=", band_code)], limit=1)
        if record and band and not record.default_edge_band_id:
            record.default_edge_band_id = band
            updated += 1
    return updated


def post_init_hook(env):
    """Semilla inicial: catálogo, producto configurable, ajustes y token del BFF."""
    params = env["ir.config_parameter"].sudo()
    token = (
        os.environ.get("INFINITI_API_TOKEN")
        or params.get_param("infiniti_configurator.api_token")
        or "dev-token"
    )
    params.set_param("infiniti_configurator.api_token", token)

    ensure_edgebands(env)
    ensure_materials(env)
    ensure_material_boards(env)
    ensure_board_sizes(env)
    ensure_material_edgebands(env)

    Hardware = env["infiniti.hardware"].sudo()
    if not Hardware.search_count([]):
        Hardware.create(HARDWARE_SEED)

    Product = env["product.product"].sudo()
    product = Product.search([("default_code", "=", "INFINITI-CUSTOM-FURNITURE")], limit=1)
    if not product:
        product = Product.create(
            {
                "name": "Mueble a medida (Configurador)",
                "default_code": "INFINITI-CUSTOM-FURNITURE",
                "type": "service",
                "sale_ok": True,
                "purchase_ok": False,
                "list_price": 0.0,
            }
        )

    Settings = env["infiniti.settings"].sudo()
    settings = Settings.search([], order="id", limit=1)
    if not settings:
        Settings.create(
            {
                "currency_id": env.company.currency_id.id,
                "config_product_id": product.id,
            }
        )
    elif not settings.config_product_id:
        settings.write({"config_product_id": product.id})
