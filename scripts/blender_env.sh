#!/usr/bin/env bash
# Resolve pinned Blender LTS for component-workshop exports.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="$(tr -d '[:space:]' < "$ROOT/blender/VERSION")"
BLENDER_HOME="${BLENDER_HOME:-$HOME/.local/opt/blender-${VER}-linux-x64}"
BLENDER_BIN="${BLENDER_BIN:-$BLENDER_HOME/blender}"
if [[ ! -x "$BLENDER_BIN" ]]; then
  echo "Blender not found: $BLENDER_BIN" >&2
  exit 1
fi
got="$("$BLENDER_BIN" -b --version 2>/dev/null | head -1 || true)"
if [[ "$got" != *"$VER"* ]]; then
  echo "Unexpected Blender version: $got (want $VER)" >&2
  exit 1
fi
export BLENDER_HOME BLENDER_BIN
echo "$BLENDER_BIN"
