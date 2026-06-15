#!/usr/bin/env bash
# update-vault.sh
#
# Thin wrapper that runs the shared Node implementation (update-vault.mjs) which
# records Spec Kit SDD lifecycle activity into the bundled obsidian-mind vault.
#
# Usage: update-vault.sh --event <specify|plan|tasks|implement> [--feature <slug>] [--plan <path>]

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$(cd "$HERE/.." && pwd)/update-vault.mjs"

if ! command -v node >/dev/null 2>&1; then
  echo "obsidian-mind: node not found on PATH; skipping vault update." >&2
  exit 0
fi

exec node "$SCRIPT" "$@"
