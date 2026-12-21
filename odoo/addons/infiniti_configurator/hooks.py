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


def ensure_materials(env):
    """Crea los materiales de la semilla que falten (idempotente, no pisa ediciones)."""
    Material = env["infiniti.material"].sudo()
    existing = set(Material.search([]).mapped("code"))
    missing = [row for row in MATERIAL_SEED if row["code"] not in existing]
    if missing:
        Material.create(missing)
    return len(missing)


def post_init_hook(env):
    """Semilla inicial: catálogo, producto configurable, ajustes y token del BFF."""
    params = env["ir.config_parameter"].sudo()
    token = (
        os.environ.get("INFINITI_API_TOKEN")
        or params.get_param("infiniti_configurator.api_token")
        or "dev-token"
    )
    params.set_param("infiniti_configurator.api_token", token)

    ensure_materials(env)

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
