#!/usr/bin/env bash
# Hourly backup of the crew folders as git bundles. Keeps 30 days. Local only.
set -euo pipefail
DEST="${CREW_BACKUP_DIR:-$HOME/Library/Application Support/crew-backups}"
mkdir -p "$DEST"; chmod 700 "$DEST"
stamp=$(date +%Y%m%d-%H%M)
for repo in "$HOME/crew-company" "$HOME/crew-me" "$HOME/crew"; do
  [ -d "$repo/.git" ] || continue
  name=$(basename "$repo")
  # Only the local company repo gets snapshot commits. Shared repos are never committed here.
  if [ "$name" = "crew-company" ]; then
    git -C "$repo" add -A >/dev/null 2>&1 && git -C "$repo" commit -qm "backup snapshot $stamp" >/dev/null 2>&1 || true
  fi
  git -C "$repo" bundle create "$DEST/$name-$stamp.bundle" --all >/dev/null 2>&1
done
find "$DEST" -name '*.bundle' -mtime +30 -delete
