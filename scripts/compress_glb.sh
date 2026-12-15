#!/usr/bin/env bash
# Size-gate exported GLBs. Optional gltf-transform if installed.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
in="${1:?usage: compress_glb.sh input.glb [max_mb]}"
max_mb="${2:-8}"
out="${3:-$in}"

bytes=$(stat -c%s "$in")
max=$((max_mb * 1024 * 1024))
echo "size_before=$bytes max=$max"

if command -v npx >/dev/null 2>&1; then
  # Prefer meshopt if available; otherwise keep original and only gate size.
  if npx --yes @gltf-transform/cli@4.1.1 inspect "$in" >/tmp/cw-gltf-inspect.txt 2>/dev/null; then
    tmp="${out}.tmp.glb"
    # Do NOT use meshopt: Three.js needs MeshoptDecoder or load fails → ugly 2D fallback.
    if npx --yes @gltf-transform/cli@4.1.1 prune "$in" "$tmp" 2>/tmp/cw-gltf-opt.txt; then
      mv "$tmp" "$out"
    else
      rm -f "$tmp"
      [[ "$in" != "$out" ]] && cp -f "$in" "$out"
    fi
  else
    [[ "$in" != "$out" ]] && cp -f "$in" "$out"
  fi
else
  [[ "$in" != "$out" ]] && cp -f "$in" "$out"
fi

bytes=$(stat -c%s "$out")
echo "size_after=$bytes"
if (( bytes > max )); then
  echo "FAIL oversize: ${bytes} > ${max}" >&2
  exit 1
fi
echo "OK $out"
