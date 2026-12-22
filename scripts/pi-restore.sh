#!/bin/sh
# Replace the database and guest photos with a backup made by pi-backup.sh.
#
#   scripts/pi-restore.sh data/backups/painting-YYYYMMDD-HHMMSS
#
# Everything added since that backup is lost. The site is offline while this runs.
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENV_FILE=${ENV_FILE:-$ROOT/.env.pi}

compose() {
  docker compose -f "$ROOT/docker-compose.pi.yml" --env-file "$ENV_FILE" "$@"
}

SRC=${1:?usage: pi-restore.sh <backup folder>}
[ -s "$SRC/database.dump" ] && [ -s "$SRC/uploads.tar.gz" ] || {
  echo "Not a backup folder: $SRC" >&2
  exit 1
}
# Check both files are readable before anything is deleted.
tar -tzf "$SRC/uploads.tar.gz" >/dev/null
compose up -d --wait db
compose exec -T db pg_restore --list <"$SRC/database.dump" >/dev/null

printf 'This replaces ALL current requests and photos with %s.\nType "restore" to continue: ' "$SRC"
read -r answer
[ "$answer" = "restore" ] || {
  echo "Cancelled."
  exit 1
}

compose stop tunnel app
compose exec -T db dropdb -U painting --force painting
compose exec -T db createdb -U painting painting
compose exec -T db pg_restore -U painting -d painting --no-owner --exit-on-error \
  <"$SRC/database.dump"
# The image's entrypoint hands the photo folder to the "node" user before running these.
compose run --rm --no-deps -T app find /data/uploads -mindepth 1 -delete
compose run --rm --no-deps -T app tar -C /data/uploads -xzf - <"$SRC/uploads.tar.gz"
compose up -d

echo "Restored from $SRC"
