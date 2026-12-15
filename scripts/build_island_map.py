"""Create a low-poly teaching island map with 8 mission pads. Blender -b --python."""
from __future__ import annotations

import math
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT_BLEND = ROOT / "blender" / "maps" / "island.blend"
OUT_GLB = ROOT / "public" / "models" / "island-map.glb"

MISSIONS = [
    ("si-01-led", "LED"),
    ("si-02-servo", "SERVO"),
    ("si-03-matrix", "MATRIX"),
    ("si-04-rgb", "RGB"),
    ("si-05-button", "BUTTON"),
    ("si-06-buzzer", "BUZZER"),
    ("si-07-ultrasonic", "SONIC"),
    ("si-08-ldr", "LDR"),
]


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            block.remove(item)


def mat(name: str, color: tuple[float, float, float, float], rough: float = 0.7):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = rough
    return m


def add_mesh(name: str, primitive: str, location, scale, material, **kwargs):
    if primitive == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=location)
    elif primitive == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=1, depth=1, location=location)
    elif primitive == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    elif primitive == "plane":
        bpy.ops.mesh.primitive_plane_add(size=1, location=location)
    else:
        raise ValueError(primitive)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if material:
        obj.data.materials.append(material)
    return obj


def main() -> None:
    clear_scene()
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False

    water = mat("Water", (0.04, 0.43, 0.42, 1.0), 0.2)
    sand = mat("Sand", (0.96, 0.89, 0.70, 1.0), 0.85)
    grass = mat("Grass", (0.18, 0.56, 0.36, 1.0), 0.9)
    coral = mat("Coral", (1.0, 0.42, 0.29, 1.0), 0.55)
    wood = mat("Wood", (0.55, 0.37, 0.24, 1.0), 0.75)

    add_mesh("Ocean", "plane", (0, 0, -0.05), (28, 28, 1), water)
    island = add_mesh("IslandBase", "ico", (0, 0, 0.1), (7.5, 5.5, 1.2), sand)
    island.rotation_euler = (0, 0, 0.2)
    hill = add_mesh("Hill", "ico", (-1.5, 1.2, 0.9), (2.2, 1.8, 1.4), grass)
    hill.rotation_euler = (0.1, 0.05, 0.4)

    # Workshop shed
    add_mesh("Workshop", "cube", (2.2, -0.8, 0.85), (2.4, 1.8, 1.2), wood)
    add_mesh("WorkshopRoof", "cube", (2.2, -0.8, 1.55), (2.7, 2.0, 0.25), coral)

    # 8 mission pads around the island
    for i, (mid, label) in enumerate(MISSIONS):
        ang = i * (2 * math.pi / 8) - math.pi / 2
        r = 5.2
        x, y = math.cos(ang) * r, math.sin(ang) * r
        pad = add_mesh(f"Pad_{mid}", "cylinder", (x, y, 0.35), (0.85, 0.85, 0.25), coral)
        pad["mission_id"] = mid
        pad["mission_label"] = label
        # Empty marker for Three.js hotspots
        bpy.ops.object.empty_add(type="PLAIN_AXES", location=(x, y, 0.7))
        empty = bpy.context.active_object
        empty.name = f"Hotspot_{mid}"
        empty["mission_id"] = mid

    # Camera
    bpy.ops.object.camera_add(location=(0, -16, 12))
    cam = bpy.context.active_object
    cam.name = "MapCamera"
    cam.rotation_euler = (math.radians(50), 0, 0)
    bpy.context.scene.camera = cam

    # Light
    bpy.ops.object.light_add(type="SUN", location=(5, -4, 12))
    sun = bpy.context.active_object
    sun.data.energy = 3.0

    OUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_apply=True,
        export_animations=False,
        export_image_format="WEBP",
        export_yup=True,
        export_extras=True,
    )
    print(f"Saved {OUT_BLEND}")
    print(f"Exported {OUT_GLB} size={OUT_GLB.stat().st_size}")


if __name__ == "__main__":
    main()
