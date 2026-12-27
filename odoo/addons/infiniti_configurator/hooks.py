import os
import socket

from .brand_theme import ensure_infiniti_theme
from .website_content import ensure_website_content
from .furniture_type_seed import ensure_furniture_types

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

MATERIAL_TYPE_SEED = [
    {
        "code": "melamine",
        "name": "Melamina",
        "sequence": 10,
        "description": "Tablero de melamina decorativa con canto a juego.",
    },
    {
        "code": "textured_melamine",
        "name": "Melamina texturizada",
        "sequence": 20,
        "description": "Melamina con relieve y textura PBR.",
    },
    {
        "code": "plywood",
        "name": "Contrachapado",
        "sequence": 30,
        "description": "Tablero multicapa de madera natural.",
    },
    {
        "code": "mdf_lacquered",
        "name": "MDF lacado",
        "sequence": 40,
        "description": "MDF con acabado lacado en color.",
    },
    {
        "code": "solid_wood",
        "name": "Madera maciza",
        "sequence": 50,
        "description": "Tablero de madera maciza cepillada.",
    },
]

MATERIAL_COLOR_SEED = [
    {
        "code": "white",
        "name": "Blanco",
        "sequence": 10,
        "color_hex": "#F2EFE8",
    },
    {
        "code": "oak",
        "name": "Roble natural",
        "sequence": 20,
        "color_hex": "#B88A5A",
    },
    {
        "code": "graphite",
        "name": "Grafito",
        "sequence": 30,
        "color_hex": "#5B5F66",
    },
    {
        "code": "grey",
        "name": "Gris perla",
        "sequence": 40,
        "color_hex": "#C9C7C1",
    },
    {
        "code": "antracite",
        "name": "Antracita",
        "sequence": 50,
        "color_hex": "#3A3D42",
    },
    {
        "code": "birch",
        "name": "Abedul",
        "sequence": 60,
        "color_hex": "#D9B77C",
    },
    {
        "code": "solid_oak",
        "name": "Roble macizo",
        "sequence": 70,
        "color_hex": "#9C6B3F",
    },
]

HARDWARE_SEED = [
    {
        "name": "Kit de cajón premium",
        "code": "kit-drawer-premium",
        "sequence": 10,
        "category": "slide",
        "uom": "unit",
        "color_hex": "#2B2B2B",
        "unit_price": 25.0,
        "weight_kg": 1.2,
    },
    {
        "name": "Kit de cajón básico",
        "code": "kit-drawer-basic",
        "sequence": 20,
        "category": "slide",
        "uom": "unit",
        "color_hex": "#8C8C8C",
        "unit_price": 12.5,
        "weight_kg": 0.9,
    },
    {
        "name": "Bisagra oculta estándar",
        "code": "hinge-standard",
        "sequence": 30,
        "category": "hinge",
        "uom": "unit",
        "color_hex": "#8E8E8F",
        "unit_price": 2.4,
        "weight_kg": 0.08,
    },
    {
        "name": "Tirador barra 128 mm",
        "code": "handle-bar-128",
        "sequence": 40,
        "category": "handle",
        "uom": "unit",
        "color_hex": "#3A3D42",
        "unit_price": 4.8,
        "weight_kg": 0.09,
    },
    {
        "name": "Barra de colgar cromada",
        "code": "rod-chrome",
        "sequence": 50,
        "category": "rod",
        "uom": "m",
        "color_hex": "#BFC3C8",
        "unit_price": 8.5,
        "weight_kg": 0.6,
    },
    {
        "name": "Soporte de barra de colgar",
        "code": "rod-support",
        "sequence": 60,
        "category": "rod_support",
        "uom": "unit",
        "color_hex": "#8E8E8F",
        "unit_price": 3.2,
        "weight_kg": 0.11,
    },
    {
        "name": "Pata cónica 15 cm",
        "code": "leg-15",
        "sequence": 70,
        "category": "leg",
        "uom": "unit",
        "color_hex": "#6C5B4B",
        "unit_price": 3.9,
        "weight_kg": 0.18,
    },
    {
        "name": "Pie regulable antideslizante",
        "code": "adjustable-foot",
        "sequence": 80,
        "category": "adjustable_foot",
        "uom": "unit",
        "color_hex": "#2B2B2B",
        "unit_price": 1.1,
        "weight_kg": 0.04,
    },
    {
        "name": "Kit corredera puerta",
        "code": "slide-door-kit",
        "sequence": 90,
        "category": "slide",
        "uom": "unit",
        "color_hex": "#8E8E8F",
        "unit_price": 18.0,
        "weight_kg": 0.75,
    },
    {
        "name": "Pasacables 60 mm",
        "code": "grommet-60",
        "sequence": 100,
        "category": "grommet",
        "uom": "unit",
        "color_hex": "#3A3D42",
        "unit_price": 1.8,
        "weight_kg": 0.03,
    },
    {
        "name": "Percha gancho doble",
        "code": "hanger-hook",
        "sequence": 110,
        "category": "hanger",
        "uom": "unit",
        "color_hex": "#BFC3C8",
        "unit_price": 0.9,
        "weight_kg": 0.03,
    },
    {
        "name": "Fijación de pared antigiro",
        "code": "wall-fixing-kit",
        "sequence": 120,
        "category": "wall_fixing",
        "uom": "unit",
        "color_hex": "#8E8E8F",
        "unit_price": 2.2,
        "weight_kg": 0.07,
    },
    {
        "name": "Mecanismo elevador de puerta",
        "code": "lift-mechanism",
        "sequence": 130,
        "category": "hinge",
        "uom": "unit",
        "color_hex": "#8E8E8F",
        "unit_price": 12.0,
        "weight_kg": 0.35,
    },
    {
        "name": "Kit de luz LED interior",
        "code": "led-light-kit",
        "sequence": 140,
        "category": "lighting",
        "uom": "unit",
        "color_hex": "#FFD166",
        "unit_price": 4.5,
        "weight_kg": 0.15,
    },
]

ARCHETYPE_SEED = [
    {
        "code": "under_stairs_cabinet",
        "name": "Armario bajo escalera",
        "furniture_type_code": "under_stairs_cabinet",
        "sequence": 10,
        "description": "Aprovecha la pendiente con cubierta inclinada y frente escalonado.",
        "icon": "◺",
        "geometry": "sloped_cabinet",
        "default_width_cm": 120.0,
        "default_depth_cm": 45.0,
        "default_height_left_cm": 180.0,
        "default_height_right_cm": 100.0,
        "default_top_compartment_enabled": False,
        "default_top_compartment_height_cm": 35.0,
        "default_shelves_count": 2,
        "default_vertical_divisions_per_shelf": 1,
        "default_drawers_count": 2,
        "default_drawer_gap_mm": 4.0,
        "default_door_mode": "none",
        "default_door_opening": "left",
        "back_panel_required": True,
        "default_back_panel_thickness_mode": "custom",
        "default_back_panel_thickness_mm": 3.0,
        "fabrication_fee_fixed": 10.0,
        "website_price": 464.49,
        "min_width_cm": 40.0,
        "max_width_cm": 400.0,
        "min_depth_cm": 20.0,
        "max_depth_cm": 100.0,
        "min_height_cm": 30.0,
        "max_height_cm": 300.0,
        "min_top_compartment_height_cm": 15.0,
        "max_top_compartment_height_cm": 80.0,
        "min_shelves": 0,
        "max_shelves": 12,
        "min_vertical_divisions_per_shelf": 0,
        "max_vertical_divisions_per_shelf": 6,
        "min_drawers": 0,
        "max_drawers": 8,
        "min_drawer_gap_mm": 3.0,
        "max_drawer_gap_mm": 20.0,
        "default_primary_material_code": "mel-white-18",
        "default_secondary_material_code": "mel-oak-18",
        "default_back_panel_material_code": "mel-white-18",
        "default_hardware_code": "kit-drawer-premium",
    },
    {
        "code": "custom_bench",
        "name": "Banco / mueble bajo",
        "furniture_type_code": "bench",
        "sequence": 20,
        "description": "Mueble recto de altura uniforme para recibidor, cama o vestidor.",
        "icon": "▭",
        "geometry": "flat_bench",
        "default_width_cm": 140.0,
        "default_depth_cm": 40.0,
        "default_height_left_cm": 45.0,
        "default_height_right_cm": 45.0,
        "default_top_compartment_enabled": False,
        "default_top_compartment_height_cm": 35.0,
        "default_shelves_count": 1,
        "default_vertical_divisions_per_shelf": 1,
        "default_drawers_count": 1,
        "default_drawer_gap_mm": 4.0,
        "default_door_mode": "none",
        "default_door_opening": "left",
        "back_panel_required": True,
        "default_back_panel_thickness_mode": "custom",
        "default_back_panel_thickness_mm": 3.0,
        "fabrication_fee_fixed": 10.0,
        "website_price": 264.88,
        "min_width_cm": 40.0,
        "max_width_cm": 400.0,
        "min_depth_cm": 20.0,
        "max_depth_cm": 100.0,
        "min_height_cm": 30.0,
        "max_height_cm": 300.0,
        "min_top_compartment_height_cm": 15.0,
        "max_top_compartment_height_cm": 80.0,
        "min_shelves": 0,
        "max_shelves": 12,
        "min_vertical_divisions_per_shelf": 0,
        "max_vertical_divisions_per_shelf": 6,
        "min_drawers": 0,
        "max_drawers": 8,
        "min_drawer_gap_mm": 3.0,
        "max_drawer_gap_mm": 20.0,
        "default_primary_material_code": "mel-graphite-18",
        "default_secondary_material_code": "mel-oak-18",
        "default_back_panel_material_code": "mel-white-18",
        "default_hardware_code": "kit-drawer-basic",
    },
]


def _new_type_archetype(
    code,
    name,
    type_code,
    geometry,
    width,
    depth,
    height,
    *,
    sequence=100,
    drawers=0,
    shelves=2,
    vertical=1,
    door_mode="none",
    door_opening="left",
    fee=10.0,
    price=0.0,
    primary="mel-white-18",
    secondary="mel-oak-18",
    hardware="kit-drawer-basic",
    min_width=30.0,
    min_depth=15.0,
    min_height=30.0,
    max_height=300.0,
    back_required=False,
    description="",
):
    return {
        "code": code,
        "name": name,
        "furniture_type_code": type_code,
        "sequence": sequence,
        "description": description,
        "icon": "▦",
        "geometry": geometry,
        "default_width_cm": float(width),
        "default_depth_cm": float(depth),
        "default_height_left_cm": float(height),
        "default_height_right_cm": float(height),
        "default_top_compartment_enabled": False,
        "default_top_compartment_height_cm": 35.0,
        "default_shelves_count": int(shelves),
        "default_vertical_divisions_per_shelf": int(vertical),
        "default_drawers_count": int(drawers),
        "default_drawer_gap_mm": 4.0,
        "default_door_mode": door_mode,
        "default_door_opening": door_opening,
        "back_panel_required": bool(back_required),
        "default_back_panel_thickness_mode": "custom",
        "default_back_panel_thickness_mm": 3.0,
        "fabrication_fee_fixed": float(fee),
        "website_price": float(price),
        "min_width_cm": float(min_width),
        "max_width_cm": 400.0,
        "min_depth_cm": float(min_depth),
        "max_depth_cm": 100.0,
        "min_height_cm": float(min_height),
        "max_height_cm": float(max_height),
        "min_top_compartment_height_cm": 15.0,
        "max_top_compartment_height_cm": 80.0,
        "min_shelves": 0,
        "max_shelves": 12,
        "min_vertical_divisions_per_shelf": 0,
        "max_vertical_divisions_per_shelf": 6,
        "min_drawers": 0,
        "max_drawers": 8,
        "min_drawer_gap_mm": 3.0,
        "max_drawer_gap_mm": 20.0,
        "default_primary_material_code": primary,
        "default_secondary_material_code": secondary,
        "default_back_panel_material_code": "mel-white-18",
        "default_hardware_code": hardware,
    }


ARCHETYPE_SEED += [
    _new_type_archetype("organizer_cube_9", "Organizador 3×3", "organizer", "box_layout", 90, 35, 90, sequence=110, drawers=0, shelves=2, vertical=2, price=189.0, description="Grilla de 9 cubos abiertos."),
    _new_type_archetype("organizer_4x2", "Organizador 4×2 con puertas", "organizer", "box_layout", 120, 40, 80, sequence=120, drawers=0, shelves=1, vertical=3, door_mode="vertical", price=256.5, description="Cubos superiores y puertas inferiores."),
    _new_type_archetype("organizer_shelf", "Estantería abierta", "organizer", "box_layout", 80, 30, 180, sequence=130, drawers=0, shelves=5, vertical=0, price=214.0, description="Cinco repisas, líneas limpias."),
    _new_type_archetype("nightstand_1", "Velador 1 cajón", "nightstand", "box_layout", 45, 40, 55, sequence=140, drawers=1, shelves=0, vertical=0, price=129.0, description="Línea mínima con un cajón."),
    _new_type_archetype("nightstand_2", "Velador 2 cajones + nicho", "nightstand", "box_layout", 50, 42, 58, sequence=150, drawers=2, shelves=0, vertical=0, door_mode="none", price=168.0, description="Nicho superior y dos cajones."),
    _new_type_archetype("nightstand_float", "Velador colgado", "nightstand", "box_layout", 45, 38, 40, sequence=160, drawers=1, shelves=0, vertical=0, price=112.0, description="Fijación a muro, sin patas."),
    _new_type_archetype("dresser_3", "Cómoda 3 cajones", "dresser", "box_layout", 100, 45, 80, sequence=170, drawers=3, shelves=0, vertical=0, price=268.0, description="Una columna, tres cajones amplios."),
    _new_type_archetype("dresser_5", "Cómoda 5 cajones", "dresser", "box_layout", 120, 45, 95, sequence=180, drawers=5, shelves=0, vertical=0, price=342.0, description="Dos columnas y cajón superior."),
    _new_type_archetype("dresser_mirror", "Cómoda con espejo", "dresser", "box_layout", 100, 45, 95, sequence=190, drawers=3, shelves=0, vertical=0, price=390.0, description="Cómoda con espejo de apoyo."),
    _new_type_archetype("shoe_open", "Zapatera abierta", "shoe_rack", "box_layout", 60, 35, 90, sequence=200, drawers=0, shelves=0, vertical=0, price=135.0, description="Cinco niveles abiertos."),
    _new_type_archetype("shoe_bench", "Zapatera con banco", "shoe_rack", "box_layout", 90, 38, 95, sequence=210, drawers=0, shelves=0, vertical=1, price=198.0, description="Banco superior y zapatero inferior."),
    _new_type_archetype("shoe_tower", "Zapatera torre", "shoe_rack", "box_layout", 60, 35, 180, sequence=220, drawers=0, shelves=0, vertical=0, price=224.0, description="Torre vertical de 10 pares."),
    _new_type_archetype("desk_straight", "Escritorio recto", "desk", "desk", 120, 60, 75, sequence=230, drawers=0, shelves=0, vertical=0, min_height=65.0, price=215.0, description="Tablero con soportes laterales."),
    _new_type_archetype("desk_pedestal", "Escritorio con cajonera", "desk", "desk", 140, 70, 75, sequence=240, drawers=3, shelves=0, vertical=0, min_height=65.0, min_width=90.0, price=349.0, description="Cajonera de 3 cajones integrada."),
    _new_type_archetype("desk_tall", "Escritorio alto", "desk", "desk", 120, 60, 105, sequence=250, drawers=0, shelves=1, vertical=0, min_height=65.0, price=289.0, description="Con repisa superior y panel frontal."),
    _new_type_archetype("vanity_mirror", "Peinadora con espejo", "vanity", "desk", 100, 45, 78, sequence=260, drawers=2, shelves=0, vertical=0, min_height=65.0, price=310.0, description="Espejo central y cajones laterales."),
    _new_type_archetype("vanity_dresser", "Peinadora con cajonera", "vanity", "desk", 120, 45, 78, sequence=270, drawers=3, shelves=0, vertical=0, min_height=65.0, min_width=90.0, price=280.0, description="Tablero de tocador y cajonera."),
    _new_type_archetype("vanity_compact", "Peinadora compacta", "vanity", "desk", 80, 40, 140, sequence=280, drawers=1, shelves=1, vertical=0, min_height=65.0, price=240.0, description="Ideal para dormitorio pequeño."),
    _new_type_archetype("closet_2", "Closet 2 bahías", "closet", "modular_closet", 160, 60, 240, sequence=290, drawers=3, shelves=3, vertical=1, back_required=True, price=740.0, description="Compacto para dormitorio principal."),
    _new_type_archetype("closet_3", "Closet 3 bahías", "closet", "modular_closet", 240, 60, 240, sequence=300, drawers=3, shelves=3, vertical=1, back_required=True, price=980.0, description="Equilibrio entre colgar, cajones y calzado."),
    _new_type_archetype("closet_open", "Vestidor abierto", "closet", "modular_closet", 200, 55, 230, sequence=310, drawers=2, shelves=2, vertical=1, back_required=True, price=860.0, description="Sin puertas, visual y ligero."),
    _new_type_archetype("corner_l", "Esquinero en L", "corner_cabinet", "corner_cabinet", 160, 60, 85, sequence=320, drawers=0, shelves=2, vertical=1, min_width=80.0, price=420.0, description="Dos tramos a 90°."),
    _new_type_archetype("corner_diag", "Esquinero diagonal", "corner_cabinet", "corner_cabinet", 90, 60, 85, sequence=330, drawers=0, shelves=1, vertical=0, min_width=80.0, price=265.0, description="Frente diagonal en esquina."),
    _new_type_archetype("corner_tall", "Esquinero con puertas", "corner_cabinet", "corner_cabinet", 170, 60, 220, sequence=340, drawers=0, shelves=3, vertical=1, door_mode="vertical", min_width=80.0, price=610.0, description="Torre esquinera alta."),
]


DRAWER_TYPE_SEED = [
    {
        "code": "standard",
        "name": "Cajón estándar",
        "sequence": 10,
        "slide_hardware_code": "kit-drawer-basic",
        "slide_qty": 1.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "box_material_code": "mel-white-18",
        "box_thickness_mm": 12.0,
        "box_height_mm": 120.0,
        "assembly_duration_minutes": 8.0,
        "max_width_cm": 100.0,
        "max_load_kg": 25.0,
    },
    {
        "code": "premium_softclose",
        "name": "Cajón premium soft-close",
        "sequence": 20,
        "slide_hardware_code": "kit-drawer-premium",
        "slide_qty": 1.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "box_material_code": "mel-white-18",
        "box_thickness_mm": 15.0,
        "box_height_mm": 140.0,
        "assembly_duration_minutes": 12.0,
        "max_width_cm": 120.0,
        "max_load_kg": 35.0,
    },
    {
        "code": "push_open",
        "name": "Cajón push-open",
        "sequence": 30,
        "slide_hardware_code": "kit-drawer-premium",
        "slide_qty": 1.0,
        "handle_hardware_code": False,
        "handle_qty": 0.0,
        "box_material_code": "mel-white-18",
        "box_thickness_mm": 12.0,
        "box_height_mm": 120.0,
        "assembly_duration_minutes": 10.0,
        "max_width_cm": 100.0,
        "max_load_kg": 25.0,
    },
]

DOOR_RULE_SEED = [
    {
        "code": "hinged_standard",
        "name": "Batiente estándar (hasta 900 mm)",
        "style": "hinged",
        "sequence": 10,
        "min_height_mm": 0.0,
        "max_height_mm": 900.0,
        "min_width_mm": 0.0,
        "max_width_mm": 100000.0,
        "hinge_hardware_code": "hinge-standard",
        "hinge_qty": 2.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "assembly_duration_minutes": 8.0,
    },
    {
        "code": "hinged_tall",
        "name": "Batiente alto (900–1600 mm)",
        "style": "hinged",
        "sequence": 20,
        "min_height_mm": 900.01,
        "max_height_mm": 1600.0,
        "min_width_mm": 0.0,
        "max_width_mm": 100000.0,
        "hinge_hardware_code": "hinge-standard",
        "hinge_qty": 3.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "assembly_duration_minutes": 10.0,
    },
    {
        "code": "hinged_extra_tall",
        "name": "Batiente extra alto (> 1600 mm)",
        "style": "hinged",
        "sequence": 30,
        "min_height_mm": 1600.01,
        "max_height_mm": 100000.0,
        "min_width_mm": 0.0,
        "max_width_mm": 100000.0,
        "hinge_hardware_code": "hinge-standard",
        "hinge_qty": 4.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "assembly_duration_minutes": 12.0,
    },
    {
        "code": "sliding_standard",
        "name": "Corrediza estándar",
        "style": "sliding",
        "sequence": 40,
        "min_height_mm": 0.0,
        "max_height_mm": 100000.0,
        "min_width_mm": 0.0,
        "max_width_mm": 100000.0,
        "rail_hardware_code": "slide-door-kit",
        "rail_qty": 1.0,
        "hinge_hardware_code": False,
        "handle_hardware_code": False,
        "assembly_duration_minutes": 12.0,
    },
    {
        "code": "lift_up_standard",
        "name": "Abatible / elevación",
        "style": "lift_up",
        "sequence": 50,
        "min_height_mm": 0.0,
        "max_height_mm": 100000.0,
        "min_width_mm": 0.0,
        "max_width_mm": 100000.0,
        "lift_hardware_code": "lift-mechanism",
        "lift_qty": 2.0,
        "handle_hardware_code": "handle-bar-128",
        "handle_qty": 1.0,
        "assembly_duration_minutes": 12.0,
    },
]

FABRICATION_OPERATION_SEED = [
    {
        "code": "cut_panels",
        "name": "Corte de tableros",
        "sequence": 10,
        "applies_to": "per_board",
        "minutes": 8.0,
    },
    {
        "code": "edge_banding",
        "name": "Canteado",
        "sequence": 20,
        "applies_to": "per_edge_meter",
        "minutes": 0.6,
    },
    {
        "code": "cnc_drilling",
        "name": "Taladrado / CNC",
        "sequence": 30,
        "applies_to": "per_panel",
        "minutes": 2.5,
    },
    {
        "code": "module_assembly",
        "name": "Armado de módulos",
        "sequence": 40,
        "applies_to": "per_module",
        "minutes": 25.0,
    },
    {
        "code": "finishing",
        "name": "Acabados",
        "sequence": 50,
        "applies_to": "per_order",
        "minutes": 20.0,
    },
    {
        "code": "packaging",
        "name": "Embalaje",
        "sequence": 60,
        "applies_to": "per_order",
        "minutes": 10.0,
    },
]


PRINT_TEMPLATE_SEED = [
    {
        "code": "despiece_document",
        "name": "Despiece de fabricación",
        "layout_xmlid": "web.report_layout_bold",
        "sequence": 10,
        "show_reference_image": True,
        "show_costs": True,
    },
]


def ensure_print_templates(env):
    """Crea la plantilla de impresión del despiece con Document Layout Bold por defecto."""
    Template = env["infiniti.print.template"].sudo().with_context(active_test=False)
    company = env.company.sudo()
    created = 0
    for row in PRINT_TEMPLATE_SEED:
        if Template.search(
            [("code", "=", row["code"]), ("company_id", "=", company.id)], limit=1
        ):
            continue
        layout = env.ref(row["layout_xmlid"], raise_if_not_found=False)
        Template.create(
            {
                "name": row["name"],
                "code": row["code"],
                "company_id": company.id,
                "layout_id": layout.id if layout else env.ref("web.report_layout_standard").id,
                "sequence": row["sequence"],
                "show_reference_image": row.get("show_reference_image", True),
                "show_costs": row.get("show_costs", True),
            }
        )
        created += 1
    return created


def ensure_pricing_seed(env):
    """Semilla idempotente de tipos de cajón, reglas de puerta y operaciones."""
    Hardware = env["infiniti.hardware"].sudo().with_context(active_test=False)
    Material = env["infiniti.material"].sudo().with_context(active_test=False)
    Drawer = env["infiniti.drawer.type"].sudo().with_context(active_test=False)
    Rule = env["infiniti.door.hardware.rule"].sudo().with_context(active_test=False)
    Operation = env["infiniti.fabrication.operation"].sudo().with_context(active_test=False)
    hardware_ids = {item.code: item.id for item in Hardware.search([])}
    material_ids = {item.code: item.id for item in Material.search([])}
    created = 0
    existing = set(Drawer.search([]).mapped("code"))
    for row in DRAWER_TYPE_SEED:
        if row["code"] in existing:
            continue
        vals = {
            "code": row["code"],
            "name": row["name"],
            "sequence": row["sequence"],
            "slide_hardware_id": hardware_ids.get(row.get("slide_hardware_code")),
            "slide_qty": row["slide_qty"],
            "handle_hardware_id": hardware_ids.get(row.get("handle_hardware_code")),
            "handle_qty": row["handle_qty"],
            "box_material_id": material_ids.get(row.get("box_material_code")),
            "box_thickness_mm": row["box_thickness_mm"],
            "box_height_mm": row["box_height_mm"],
            "assembly_duration_minutes": row["assembly_duration_minutes"],
            "max_width_cm": row["max_width_cm"],
            "max_load_kg": row["max_load_kg"],
        }
        Drawer.create(vals)
        created += 1
    existing = set(Rule.search([]).mapped("code"))
    for row in DOOR_RULE_SEED:
        if row["code"] in existing:
            continue
        vals = {
            "code": row["code"],
            "name": row["name"],
            "style": row["style"],
            "sequence": row["sequence"],
            "min_height_mm": row["min_height_mm"],
            "max_height_mm": row["max_height_mm"],
            "min_width_mm": row["min_width_mm"],
            "max_width_mm": row["max_width_mm"],
            "hinge_hardware_id": hardware_ids.get(row.get("hinge_hardware_code")),
            "hinge_qty": row.get("hinge_qty", 0.0),
            "handle_hardware_id": hardware_ids.get(row.get("handle_hardware_code")),
            "handle_qty": row.get("handle_qty", 0.0),
            "rail_hardware_id": hardware_ids.get(row.get("rail_hardware_code")),
            "rail_qty": row.get("rail_qty", 0.0),
            "roller_hardware_id": hardware_ids.get(row.get("roller_hardware_code")),
            "roller_qty": row.get("roller_qty", 0.0),
            "lift_hardware_id": hardware_ids.get(row.get("lift_hardware_code")),
            "lift_qty": row.get("lift_qty", 0.0),
            "assembly_duration_minutes": row.get("assembly_duration_minutes", 0.0),
        }
        Rule.create(vals)
        created += 1
    existing = set(Operation.search([]).mapped("code"))
    settings = env["infiniti.settings"].sudo().get_settings()
    labor_rate = settings.labor_hourly_rate or 3.875
    for row in FABRICATION_OPERATION_SEED:
        if row["code"] in existing:
            continue
        Operation.create(
            {
                "code": row["code"],
                "name": row["name"],
                "sequence": row["sequence"],
                "applies_to": row["applies_to"],
                "material_type": row.get("material_type") or False,
                "minutes": row["minutes"],
                "cost_per_hour": labor_rate,
            }
        )
        created += 1
    # Enlaza arquetipos existentes con un tipo de cajón recomendado coherente.
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    drawer_by_slide = {
        row["slide_hardware_code"]: Drawer.search([("code", "=", row["code"])], limit=1)
        for row in DRAWER_TYPE_SEED
    }
    for archetype in Archetype.search([]):
        if archetype.default_drawer_type_id:
            continue
        slide_code = (
            archetype.default_hardware_id.code
            if archetype.default_hardware_id
            else "kit-drawer-basic"
        )
        drawer_type = drawer_by_slide.get(slide_code) or Drawer.search(
            [("code", "=", "standard")], limit=1
        )
        if drawer_type:
            archetype.with_context(infiniti_skip_archetype_product_sync=True).write(
                {"default_drawer_type_id": drawer_type.id}
            )
    return created


def ensure_material_types(env):
    """Crea los tipos de material de la semilla que falten (idempotente)."""
    MaterialType = env["infiniti.material.type"].sudo()
    existing = set(MaterialType.with_context(active_test=False).search([]).mapped("code"))
    missing = [row for row in MATERIAL_TYPE_SEED if row["code"] not in existing]
    if missing:
        MaterialType.create(missing)
    return len(missing)


def ensure_material_colors(env):
    """Crea los colores de material de la semilla que falten (idempotente)."""
    MaterialColor = env["infiniti.material.color"].sudo()
    existing = set(MaterialColor.with_context(active_test=False).search([]).mapped("code"))
    missing = [row for row in MATERIAL_COLOR_SEED if row["code"] not in existing]
    if missing:
        MaterialColor.create(missing)
    return len(missing)


def assign_material_taxonomy(env):
    """Enlaza tipo y color normalizados con los materiales existentes (idempotente)."""
    Material = env["infiniti.material"].sudo()
    MaterialType = env["infiniti.material.type"].sudo()
    MaterialColor = env["infiniti.material.color"].sudo()
    updated = 0
    for material in Material.with_context(active_test=False).search([]):
        vals = {}
        if not material.material_type_id and material.material_type:
            material_type = MaterialType.search(
                [("code", "=", material.material_type)], limit=1
            )
            if material_type:
                vals["material_type_id"] = material_type.id
        if not material.color_id and material.color_hex:
            color = MaterialColor.search(
                [("color_hex", "=ilike", material.color_hex)], limit=1
            )
            if color:
                vals["color_id"] = color.id
        if vals:
            material.with_context(infiniti_skip_taxonomy_sync=True).write(vals)
            updated += 1
    return updated


def ensure_hardware(env):
    """Crea los herrajes/insumos semilla que falten sin sobrescribir ediciones."""
    Hardware = env["infiniti.hardware"].sudo().with_context(active_test=False)
    existing = {record.code: record for record in Hardware.search([])}
    created = 0
    for row in HARDWARE_SEED:
        if row["code"] in existing:
            continue
        Hardware.create(row)
        created += 1
    if "infiniti.manufacturing.service" in env:
        service = env["infiniti.manufacturing.service"].sudo()
        service.ensure_hardware_products(
            Hardware.search([])
        )
    return created


def ensure_archetypes(env):
    """Crea los arquetipos de la semilla que falten (idempotente, no pisa ediciones)."""
    Archetype = env["infiniti.archetype"].sudo()
    Material = env["infiniti.material"].sudo()
    Hardware = env["infiniti.hardware"].sudo()
    Type = env["infiniti.furniture.type"].sudo().with_context(active_test=False)
    material_ids = {m.code: m.id for m in Material.with_context(active_test=False).search([])}
    hardware_ids = {h.code: h.id for h in Hardware.with_context(active_test=False).search([])}
    type_ids = {t.code: t.id for t in Type.search([])}
    existing_records = {
        a.code: a for a in Archetype.with_context(active_test=False).search([])
    }
    existing = set(existing_records)
    missing = []
    skip_keys = {
        "default_primary_material_code",
        "default_secondary_material_code",
        "default_back_panel_material_code",
        "default_hardware_code",
        "furniture_type_code",
    }
    for code, archetype in existing_records.items():
        if not archetype.furniture_type_id:
            row = next((item for item in ARCHETYPE_SEED if item["code"] == code), None)
            type_code = (
                row.get("furniture_type_code")
                if row
                else ("bench" if archetype.geometry == "flat_bench" else "under_stairs_cabinet")
            )
            if type_code and type_ids.get(type_code):
                archetype.with_context(infiniti_skip_archetype_product_sync=True).write(
                    {"furniture_type_id": type_ids[type_code]}
                )
    for row in ARCHETYPE_SEED:
        if row["code"] in existing:
            continue
        vals = {key: value for key, value in row.items() if key not in skip_keys}
        vals["furniture_type_id"] = type_ids.get(row.get("furniture_type_code"))
        primary = material_ids.get(row.get("default_primary_material_code"))
        secondary = material_ids.get(row.get("default_secondary_material_code"))
        back_panel = material_ids.get(row.get("default_back_panel_material_code"))
        hardware = hardware_ids.get(row.get("default_hardware_code"))
        if primary:
            vals["default_primary_material_id"] = primary
        if secondary:
            vals["default_secondary_material_id"] = secondary
        if back_panel:
            vals["default_back_panel_material_id"] = back_panel
        if hardware:
            vals["default_hardware_id"] = hardware
        missing.append(vals)
    if missing:
        Archetype.create(missing)
    return len(missing)


def ensure_archetype_vertical_divisions(env):
    """Completa los límites/valores de divisiones verticales en arquetipos existentes."""
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    updated = 0
    for row in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", row["code"])], limit=1)
        if not record:
            continue
        vals = {}
        if record.min_vertical_divisions_per_shelf < 0:
            vals["min_vertical_divisions_per_shelf"] = row["min_vertical_divisions_per_shelf"]
        if record.max_vertical_divisions_per_shelf <= 0:
            vals["max_vertical_divisions_per_shelf"] = row["max_vertical_divisions_per_shelf"]
        if record.default_vertical_divisions_per_shelf <= 0:
            vals["default_vertical_divisions_per_shelf"] = row[
                "default_vertical_divisions_per_shelf"
            ]
        if vals:
            record.write(vals)
            updated += 1
    return updated


def ensure_archetype_fixed_fees(env):
    """Desactiva el fee por arquetipo (legado) y completa precios de referencia semilla."""
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    records = Archetype.search([("fabrication_fee_fixed", "!=", 0.0)])
    if records:
        records.with_context(infiniti_skip_archetype_product_sync=True).write(
            {"fabrication_fee_fixed": 0.0}
        )
    updated = len(records)
    for row in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", row["code"])], limit=1)
        if record and row.get("website_price", 0) > 0 and not record.website_price:
            record.with_context(infiniti_skip_archetype_product_sync=True).write(
                {"website_price": row["website_price"]}
            )
            updated += 1
    return updated


def ensure_archetype_back_panel_defaults(env):
    """Completa la configuración de respaldo de los arquetipos semilla existentes."""
    Archetype = env["infiniti.archetype"].sudo().with_context(active_test=False)
    Material = env["infiniti.material"].sudo().with_context(active_test=False)
    updated = 0
    for row in ARCHETYPE_SEED:
        record = Archetype.search([("code", "=", row["code"])], limit=1)
        if not record:
            continue
        vals = {}
        if not record.back_panel_required:
            vals["back_panel_required"] = True
        if not record.default_back_panel_material_id:
            material = Material.search(
                [("code", "=", row.get("default_back_panel_material_code"))], limit=1
            )
            if material:
                vals["default_back_panel_material_id"] = material.id
        if record.default_back_panel_thickness_mode != "custom":
            vals["default_back_panel_thickness_mode"] = "custom"
        if record.default_back_panel_thickness_mm <= 0:
            vals["default_back_panel_thickness_mm"] = row[
                "default_back_panel_thickness_mm"
            ]
        if vals:
            record.with_context(infiniti_skip_archetype_product_sync=True).write(vals)
            updated += 1
    return updated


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


def ensure_report_url(env):
    """En Docker, wkhtmltopdf debe poder descargar los assets del reporte."""
    params = env["ir.config_parameter"].sudo()
    if params.get_param("report.url"):
        return False
    try:
        socket.gethostbyname("odoo")
    except OSError:
        return False
    params.set_param("report.url", "http://odoo:8069")
    return True


def post_init_hook(env):
    """Semilla inicial: catálogo, producto configurable, ajustes y token del BFF."""
    ensure_report_url(env)
    params = env["ir.config_parameter"].sudo()
    token = (
        os.environ.get("INFINITI_API_TOKEN")
        or params.get_param("infiniti_configurator.api_token")
        or "dev-token"
    )
    params.set_param("infiniti_configurator.api_token", token)

    ensure_edgebands(env)
    ensure_material_types(env)
    ensure_material_colors(env)
    ensure_materials(env)
    ensure_material_boards(env)
    ensure_board_sizes(env)
    ensure_material_edgebands(env)
    assign_material_taxonomy(env)

    ensure_hardware(env)
    ensure_furniture_types(env)
    ensure_pricing_seed(env)
    ensure_archetypes(env)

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

    ensure_archetype_fixed_fees(env)
    ensure_archetype_vertical_divisions(env)
    ensure_archetype_back_panel_defaults(env)
    ensure_print_templates(env)
    ensure_website_content(env)
    ensure_infiniti_theme(env)
