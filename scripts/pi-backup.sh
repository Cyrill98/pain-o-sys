#!/bin/sh
# Back up the database and guest photos of the Raspberry Pi setup.
#
#   scripts/pi-backup.sh [destination folder]     (default: data/backups)
#
# Backups older than KEEP_DAYS (default 14) are removed. They contain client details and
# photos: store them somewhere private, and not only on the Pi's own disk.
set -eu
umask 077

ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENV_FILE=${ENV_FILE:-$ROOT/.env.pi}
KEEP_DAYS=${KEEP_DAYS:-14}
DEST=${1:-$ROOT/data/backups}

compose() {
  docker compose -f "$ROOT/docker-compose.pi.yml" --env-file "$ENV_FILE" "$@"
}

STAMP=$(date +%Y%m%d-%H%M%S)
WORK="$DEST/painting-$STAMP.partial"
mkdir -p "$WORK"
trap 'rm -rf "$WORK"' EXIT

compose exec -T db pg_dump -U painting -d painting --format=custom >"$WORK/database.dump"
compose exec -T app tar -C /data/uploads -czf - . >"$WORK/uploads.tar.gz"

mv "$WORK" "$DEST/painting-$STAMP"
trap - EXIT

# Only folders this script made are ever removed.
find "$DEST" -mindepth 1 -maxdepth 1 -type d -name 'painting-????????-??????' \
  -mtime +"$KEEP_DAYS" -exec rm -rf {} +

echo "Backup written to $DEST/painting-$STAMP"
