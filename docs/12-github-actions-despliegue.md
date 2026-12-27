# 12 — Despliegue con GitHub Actions y autorización manual


> **Actualización vigente — 2026-12-27 (infiniti_configurator 1.22.0 / infiniti_manufacturing 1.6.2):**
> - **Fee de fabricación:** el fee fijo por arquetipo quedó **desactivado** (0 en todos los arquetipos). Ahora es un ajuste global en **Configurador → Ajustes → Mano de obra y fee**: `fabrication_fee_enabled` (por defecto **No**) y `fabrication_fee_fixed` (por defecto **0,00**). Solo si se activa se suma una vez por mueble antes del margen; el precio de referencia del catálogo viaja en `pricing.fabricationFeeFixedCents`.
> - **Configurador UI:** el bloque **Proyecto** (Exportar/Importar JSON) solo se muestra en **modo definición de arquetipo**; en cliente y petición queda oculto. El **Listado de materiales** muestra solo el resumen por material en cliente/petición; en modo arquetipo despliega además piezas agrupadas, cantos y herrajes/accesorios. La barra superior usa el mismo theme/encabezado del Website de Odoo (logo, menú y tipografía).
> - **Luces LED:** opción `params.interior.lightEnabled` (“Luces LED”) en Organizador, Closet, Velador, Cómoda y Peinadora; se contabiliza como insumo adicional al mismo nivel que los herrajes con el herraje de catálogo `led-light-kit` (producto de inventario `INF-ACC-LED-LIGHT-KIT`), precio, peso y costo en BOM/snapshot/PDF.
> - **Sitio web y tienda Odoo:** la home y `/muebles-a-medida` muestran una cuadrícula de **tipos de mueble visibles** (`active` + `customer_visible`), no de arquetipos. Cada tipo visible se publica como producto de tienda `INF-TYPE-<CODE>` en la categoría **Muebles a medida**, con enlace al configurador `/configurador/?tipo=<code>` cuando tiene arquetipos visibles. Los antiguos productos `INF-ARCH-*` quedan despublicados.
> - **Documentos/impresión:** plantilla de impresión administrable en **Configurador → Plantillas de impresión** (`infiniti.print.template`) con Document Layout **Bold** por defecto, vista previa HTML embebida y reporte de despiece con piezas agrupadas y columna Cantidad; en Docker local `report.url=http://odoo:8069` permite a wkhtmltopdf cargar los estilos del PDF.
> - **Pruebas y versiones:** `npm run typecheck`, `npm run build`, `npm run server:build` y `npm test` (**155/155** en 15 archivos) en verde; Odoo actualizado a `1.21.1` / `1.6.2` con migraciones `19.0.1.21.0`, `19.0.1.21.1` y `19.0.1.6.2`.

El repositorio incluye dos workflows en `.github/workflows/`:

- `ci.yml`: ejecuta typecheck, tests y builds en pull requests hacia `main` y bajo `workflow_dispatch`.
- `deploy.yml`: verifica el commit y, tras la **aprobación manual del entorno `production`**, despliega exactamente ese commit en el VPS de Hostinger.

## Flujo de autorización

```text
push a main / workflow_dispatch
        |
        v
  Job verify (typecheck + tests + builds)
        |
        v
  Job deploy: espera aprobación del entorno production
        |
        v
  Revisor aprueba en GitHub (Actions → Review deployments)
        |
        v
  SSH al VPS con clave restringida (forced command)
        |
        v
  scripts/deploy-vps.sh deploy <commit_sha>
        |
        v
  git reset al commit aprobado → actualización condicional de addons
  → docker compose up -d --build → health checks
```

El entorno `production` tiene configurado:

- **Required reviewer:** `maury004` (con auto-revisión permitida mientras sea el único mantenedor).
- **Deployment branches:** solo `main` (rama personalizada).
- Secretos del entorno: `VPS_HOST`, `VPS_USER`, `VPS_SSH_PRIVATE_KEY` y `VPS_KNOWN_HOSTS`.

El job `deploy` no se ejecuta hasta que un revisor pulsa **Approve**. Además, el workflow envía al VPS el SHA exacto del commit verificado (`github.sha`); el script rechaza cualquier SHA que no pertenezca a `origin/main`, de modo que un commit nuevo publicado mientras hay una aprobación pendiente no se despliega sin su propia aprobación.

## Operación

### Desplegar por push a `main`

1. Integrar el cambio en `main`.
2. El workflow **Deploy production** ejecuta `verify`.
3. En GitHub: **Actions → Deploy production → run → Review deployments → production → Approve and deploy**.
4. Tras la aprobación se ejecuta el despliegue en `/opt/infiniti-furniti` y se comprueban `/api/health`, `/configurador/` y `/api/v1/catalog`.

### Redesplegar sin nuevo commit

**Actions → Deploy production → Run workflow → Rama `main`**. El run queda igualmente pendiente de aprobación.

### Rollback controlado

Ejecutar **Re-run jobs** sobre un run anterior que ya haya sido aprobado, o lanzar el workflow desde un commit de `main` que siga siendo ancestro del actual. El script valida que el SHA solicitado esté en `origin/main`, actualiza el código a ese commit y reconstruye los contenedores.

## Detalles del script en el VPS

`scripts/deploy-vps.sh` se ejecuta como `root` a través de una clave SSH de despliegue cuyo `authorized_keys` tiene un **forced command**:

```text
command="/bin/bash /opt/infiniti-furniti/scripts/deploy-vps.sh",no-port-forwarding,no-X11-forwarding,no-agent-forwarding,no-pty ssh-ed25519 ...
```

Esto limita la clave de GitHub Actions a ejecutar únicamente el script de despliegue; no abre una shell interactiva ni permite reenvío de puertos. El script:

1. Toma un lock con `flock` para impedir despliegues simultáneos.
2. Verifica el formato `deploy <sha>` y que el commit esté en `origin/main`.
3. Hace `git reset --hard` al commit aprobado (respetando `.env`, `docker-compose.override.yml` y otros archivos ignorados/no versionados).
4. Si cambiaron archivos bajo `odoo/addons/`, actualiza `infiniti_configurator`, `infiniti_manufacturing` e `infiniti_notifications` con `docker compose run --rm --no-deps odoo -u ...`. Si `infiniti_notifications` aún no está instalado, consulta `ir_module_module` en PostgreSQL y ejecuta `-i infiniti_notifications -u infiniti_configurator,infiniti_manufacturing` en ese despliegue; los siguientes ya usan `-u` para los tres addons.
5. Ejecuta `docker compose up -d --build --remove-orphans`.
6. Espera hasta que respondan el health del BFF, la SPA y el catálogo de Odoo, y devuelve el estado de los contenedores.
7. Registra el despliegue en `/var/log/infiniti-furniti-deploy.log` y guarda el último SHA en `/root/.infiniti-furniti-last-deploy`.

## Configuración inicial de referencia

Estos pasos ya se aplicaron al VPS `187.77.199.121`; se documentan para recrear el entorno o rotar credenciales:

```bash
# En GitHub: crear entorno production con revisor y rama main
gh api --method PUT repos/maury004/infiniti-furniti/environments/production --input - <<'JSON'
{
  "wait_timer": 0,
  "prevent_self_review": false,
  "reviewers": [{ "type": "User", "id": 403626 }],
  "deployment_branch_policy": {
    "protected_branches": false,
    "custom_branch_policies": true
  }
}
JSON

gh api --method POST repos/maury004/infiniti-furniti/environments/production/deployment-branch-policies \
  -f name=main -f type=branch

# Secretos del entorno production
gh secret set VPS_HOST --env production --body 187.77.199.121
gh secret set VPS_USER --env production --body root
gh secret set VPS_SSH_PRIVATE_KEY --env production < ~/.ssh/id_ed25519_github_actions_deploy
gh secret set VPS_KNOWN_HOSTS --env production < known_hosts
```

## Seguridad

- La clave privada de despliegue solo existe en GitHub Actions (secreto del entorno `production`) y en el equipo del administrador; no se versiona.
- La clave pública del VPS está restringida con forced command, `no-pty` y sin reenvíos.
- `ALLOWED_ORIGINS` y los secretos de aplicación permanecen en `/opt/infiniti-furniti/.env` (modo `600`, ignorado por Git).
- El entorno `production` solo permite despliegues desde `main`.
- Rotación: generar una nueva clave, sustituir la línea correspondiente en `/root/.ssh/authorized_keys` y actualizar el secreto `VPS_SSH_PRIVATE_KEY` en GitHub.
