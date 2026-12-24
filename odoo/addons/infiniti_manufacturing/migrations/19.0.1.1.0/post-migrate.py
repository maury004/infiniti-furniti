"""Completa tarifas/hora semilla de los centros de trabajo al actualizar a 1.1.0."""

RATES = {
    "WC-MELAMINA": 12.0,
    "WC-MDF": 14.0,
    "WC-MADERA": 16.0,
    "WC-METAL": 18.0,
    "WC-ENSAMBLAJE": 15.0,
    "WC-ACABADOS": 13.0,
}


def migrate(cr, version):
    if not version:
        return
    for code, rate in RATES.items():
        cr.execute(
            """
            UPDATE mrp_workcenter
               SET costs_hour = %s
             WHERE code = %s
               AND (costs_hour IS NULL OR costs_hour = 0)
            """,
            (rate, code),
        )
