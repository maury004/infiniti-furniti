# 12 — Despliegue con GitHub Actions y autorización manual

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
4. Si cambiaron archivos bajo `odoo/addons/`, actualiza `infiniti_configurator` e `infiniti_manufacturing` con `docker compose run --rm --no-deps odoo -u ...`.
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
