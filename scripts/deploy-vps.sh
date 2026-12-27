#!/usr/bin/env bash
# Script de despliegue invocado por GitHub Actions mediante SSH.
# La clave de despliegue del VPS tiene este script como forced command:
#   deploy <commit_sha_de_40_caracteres>
# Solo permite desplegar commits que ya forman parte de origin/main.
set -Eeuo pipefail

APP_DIR="/opt/infiniti-furniti"
BRANCH="main"
HEALTH_URL="http://127.0.0.1:8080/api/health"
CATALOG_URL="http://127.0.0.1:8080/api/v1/catalog"
WEB_URL="http://127.0.0.1:8080/configurador/"
LOCK_FILE="/var/lock/infiniti-furniti-deploy.lock"
LOG_FILE="/var/log/infiniti-furniti-deploy.log"

if [[ "${SSH_ORIGINAL_COMMAND:-}" =~ ^deploy[[:space:]]+([0-9a-f]{40})$ ]]; then
  TARGET_SHA="${BASH_REMATCH[1]}"
else
  echo "Uso permitido: deploy <commit_sha_de_40_caracteres>" >&2
  exit 2
fi

mkdir -p /var/lock
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[deploy] Ya hay un despliegue en curso." >&2
  exit 1
fi

touch "$LOG_FILE"
exec > >(tee -a "$LOG_FILE") 2>&1

log() {
  printf '[%s] [deploy] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

log "Solicitud para desplegar commit=$TARGET_SHA"
cd "$APP_DIR"

git fetch --prune origin "$BRANCH"

if ! git cat-file -e "${TARGET_SHA}^{commit}" 2>/dev/null; then
  log "ERROR: el commit $TARGET_SHA no existe en el repositorio."
  exit 1
fi

if ! git merge-base --is-ancestor "$TARGET_SHA" "origin/$BRANCH"; then
  log "ERROR: el commit $TARGET_SHA no pertenece a origin/$BRANCH."
  exit 1
fi

PREVIOUS_SHA="$(git rev-parse HEAD)"
log "Commit actual=$PREVIOUS_SHA; objetivo=$TARGET_SHA"

git checkout -q "$BRANCH"
git reset --hard "$TARGET_SHA"

ADDONS_CHANGED=0
if [[ "$PREVIOUS_SHA" != "$TARGET_SHA" ]] && ! git diff --quiet "$PREVIOUS_SHA" "$TARGET_SHA" -- odoo/addons; then
  ADDONS_CHANGED=1
fi

if [[ ! -f .env ]]; then
  log "ERROR: falta $APP_DIR/.env"
  exit 1
fi

if [[ ! -f docker-compose.override.yml ]]; then
  log "AVISO: no existe docker-compose.override.yml; el proxy Traefik no se actualizará."
fi

log "Validando configuración de Docker Compose..."
docker compose config --quiet

if [[ "$ADDONS_CHANGED" -eq 1 ]]; then
  log "Cambios en addons de Odoo detectados; actualizando módulos..."
  ODOO_MODULE_ARGS=(-u infiniti_configurator,infiniti_manufacturing)
  if [[ -d odoo/addons/infiniti_notifications ]]; then
    MODULE_STATE="$(
      docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tA' <<'SQL' 2>/dev/null | tr -d '[:space:]'
SELECT state FROM ir_module_module WHERE name = 'infiniti_notifications';
SQL
    )"
    if [[ "$MODULE_STATE" == "installed" ]]; then
      ODOO_MODULE_ARGS=(-u infiniti_configurator,infiniti_manufacturing,infiniti_notifications)
    else
      log "El addon infiniti_notifications no está instalado; se instalará en este despliegue."
      ODOO_MODULE_ARGS=(-i infiniti_notifications -u infiniti_configurator,infiniti_manufacturing)
    fi
  fi
  docker compose stop odoo
  if ! docker compose run --rm --no-deps odoo -d odoo \
    "${ODOO_MODULE_ARGS[@]}" --stop-after-init; then
    log "ERROR: falló la actualización de módulos de Odoo; reiniciando Odoo con el código actual."
    docker compose up -d odoo || true
    exit 1
  fi
else
  log "Sin cambios en addons de Odoo; no se ejecuta actualización de módulos."
fi

log "Construyendo imágenes y levantando servicios..."
docker compose up -d --build --remove-orphans

log "Esperando a que web, BFF y catálogo de Odoo respondan..."
READY=0
for _ in $(seq 1 90); do
  if curl -fsS --max-time 5 "$HEALTH_URL" 2>/dev/null | grep -q '"ok":true' \
    && curl -fsS --max-time 5 -o /dev/null "$WEB_URL" 2>/dev/null \
    && curl -fsS --max-time 8 -o /dev/null "$CATALOG_URL" 2>/dev/null; then
    READY=1
    break
  fi
  sleep 2
done

if [[ "$READY" -ne 1 ]]; then
  log "ERROR: los health checks no respondieron a tiempo."
  docker compose ps || true
  docker compose logs --tail=60 server web odoo || true
  exit 1
fi

printf '%s %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$TARGET_SHA" > /root/.infiniti-furniti-last-deploy
log "Despliegue completado correctamente: $(git rev-parse --short HEAD) ($TARGET_SHA)"
docker compose ps
