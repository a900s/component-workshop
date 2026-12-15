"""Background Blender export: .blend → GLB (WebP images).

Usage:
  BLENDER_BIN=... blender -b scene.blend --python scripts/export_glb.py -- \
    --out public/models/foo.glb
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import bpy


def parse_args(argv: list[str]) -> argparse.Namespace:
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True, help="Output .glb path")
    p.add_argument("--webp-quality", type=int, default=80)
    return p.parse_args(argv)


def main() -> None:
    args = parse_args(sys.argv)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    # Disable autoexec for safety when opening untrusted files later.
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_apply=True,
        export_animations=True,
        export_image_format="WEBP",
        export_jpeg_quality=args.webp_quality,
        export_yup=True,
    )
    print(f"Exported {out} size={out.stat().st_size}")


if __name__ == "__main__":
    main()
