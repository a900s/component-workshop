"""Tropical workshop island with recognizable component pads (Blender -b)."""
from __future__ import annotations

import math
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT_BLEND = ROOT / "blender" / "maps" / "island.blend"
OUT_GLB = ROOT / "public" / "models" / "island-map.glb"

MISSIONS = [
    ("si-01-led", "led"),
    ("si-02-servo", "servo"),
    ("si-03-matrix", "matrix"),
    ("si-04-rgb", "rgb"),
    ("si-05-button", "button"),
    ("si-06-buzzer", "buzzer"),
    ("si-07-ultrasonic", "ultrasonic"),
    ("si-08-ldr", "ldr"),
]


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            block.remove(item)


def mat(name, color, rough=0.7, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = rough
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metal
        if emit > 0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = color
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit
    return m


def mesh(name, prim, loc, scale, material, **kw):
    if prim == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif prim == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=kw.get("verts", 20), radius=1, depth=1, location=loc
        )
    elif prim == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(
            subdivisions=kw.get("sub", 2), radius=1, location=loc
        )
    elif prim == "uvsphere":
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=kw.get("segs", 16), ring_count=kw.get("rings", 8), radius=1, location=loc
        )
    elif prim == "cone":
        bpy.ops.mesh.primitive_cone_add(
            vertices=kw.get("verts", 16), radius1=1, radius2=0, depth=1, location=loc
        )
    elif prim == "plane":
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    else:
        raise ValueError(prim)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if kw.get("rot"):
        obj.rotation_euler = kw["rot"]
    if material:
        obj.data.materials.append(material)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.location = loc
    if obj.type == "MESH" and prim != "plane":
        bpy.ops.object.shade_smooth()
        if hasattr(obj.data, "use_auto_smooth"):
            obj.data.use_auto_smooth = True
    return obj


def bevel(obj, width=0.04, segments=2):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def icon_led(parent, x, y, z, mats):
    mesh(f"{parent}_led", "cylinder", (x, y, z + 0.12), (0.18, 0.18, 0.22), mats["led"], verts=16)
    mesh(f"{parent}_dome", "uvsphere", (x, y, z + 0.28), (0.18, 0.18, 0.16), mats["led_on"], segs=12, rings=8)
    mesh(f"{parent}_leg1", "cylinder", (x + 0.06, y, z - 0.02), (0.03, 0.03, 0.2), mats["metal"], verts=6)
    mesh(f"{parent}_leg2", "cylinder", (x - 0.06, y, z), (0.03, 0.03, 0.14), mats["metal"], verts=6)


def icon_servo(parent, x, y, z, mats):
    mesh(f"{parent}_body", "cube", (x, y, z + 0.12), (0.42, 0.28, 0.28), mats["servo"])
    mesh(f"{parent}_top", "cylinder", (x, y, z + 0.3), (0.12, 0.12, 0.08), mats["plastic"], verts=12)
    mesh(f"{parent}_horn", "cube", (x + 0.16, y, z + 0.34), (0.32, 0.08, 0.05), mats["plastic"])


def icon_matrix(parent, x, y, z, mats):
    mesh(f"{parent}_board", "cube", (x, y, z + 0.08), (0.5, 0.5, 0.08), mats["pcb"])
    for i in range(3):
        for j in range(3):
            mesh(
                f"{parent}_px_{i}_{j}",
                "cube",
                (x - 0.14 + i * 0.14, y - 0.14 + j * 0.14, z + 0.14),
                (0.08, 0.08, 0.04),
                mats["led_on"] if (i + j) % 2 == 0 else mats["led"],
            )


def icon_rgb(parent, x, y, z, mats):
    mesh(f"{parent}_body", "cylinder", (x, y, z + 0.12), (0.16, 0.16, 0.22), mats["plastic"], verts=16)
    mesh(f"{parent}_r", "uvsphere", (x - 0.07, y, z + 0.28), (0.07, 0.07, 0.07), mats["led"], segs=8, rings=6)
    mesh(f"{parent}_g", "uvsphere", (x, y, z + 0.3), (0.07, 0.07, 0.07), mats["green"], segs=8, rings=6)
    mesh(f"{parent}_b", "uvsphere", (x + 0.07, y, z + 0.28), (0.07, 0.07, 0.07), mats["blue"], segs=8, rings=6)


def icon_button(parent, x, y, z, mats):
    mesh(f"{parent}_base", "cube", (x, y, z + 0.06), (0.36, 0.36, 0.1), mats["pcb"])
    mesh(f"{parent}_cap", "cylinder", (x, y, z + 0.18), (0.14, 0.14, 0.12), mats["coral"], verts=16)


def icon_buzzer(parent, x, y, z, mats):
    mesh(f"{parent}_can", "cylinder", (x, y, z + 0.12), (0.22, 0.22, 0.2), mats["metal"], verts=20)
    mesh(f"{parent}_hole", "cylinder", (x, y, z + 0.23), (0.1, 0.1, 0.04), mats["black"], verts=12)


def icon_ultrasonic(parent, x, y, z, mats):
    mesh(f"{parent}_board", "cube", (x, y, z + 0.06), (0.55, 0.28, 0.08), mats["pcb"])
    mesh(f"{parent}_eyeL", "cylinder", (x - 0.14, y, z + 0.16), (0.12, 0.12, 0.1), mats["metal"], verts=16)
    mesh(f"{parent}_eyeR", "cylinder", (x + 0.14, y, z + 0.16), (0.12, 0.12, 0.1), mats["metal"], verts=16)


def icon_ldr(parent, x, y, z, mats):
    mesh(f"{parent}_head", "cylinder", (x, y, z + 0.14), (0.18, 0.18, 0.08), mats["ldr"], verts=16)
    mesh(f"{parent}_grid", "cube", (x, y, z + 0.19), (0.22, 0.22, 0.02), mats["metal"])
    mesh(f"{parent}_leg1", "cylinder", (x + 0.06, y, z), (0.025, 0.025, 0.2), mats["metal"], verts=6)
    mesh(f"{parent}_leg2", "cylinder", (x - 0.06, y, z), (0.025, 0.025, 0.2), mats["metal"], verts=6)


ICONS = {
    "led": icon_led,
    "servo": icon_servo,
    "matrix": icon_matrix,
    "rgb": icon_rgb,
    "button": icon_button,
    "buzzer": icon_buzzer,
    "ultrasonic": icon_ultrasonic,
    "ldr": icon_ldr,
}


def main() -> None:
    clear_scene()
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False

    mats = {
        "water": mat("Water", (0.04, 0.43, 0.42, 1), rough=0.15),
        "sand": mat("Sand", (0.90, 0.78, 0.52, 1), rough=0.88),
        "grass": mat("Grass", (0.20, 0.58, 0.34, 1), rough=0.85),
        "coral": mat("Coral", (1.0, 0.38, 0.22, 1), rough=0.4, emit=0.45),
        "wood": mat("Wood", (0.55, 0.37, 0.24, 1), rough=0.75),
        "roof": mat("Roof", (0.95, 0.45, 0.28, 1), rough=0.55),
        "pcb": mat("PCB", (0.12, 0.48, 0.30, 1), rough=0.65),
        "led": mat("LedRed", (0.9, 0.15, 0.12, 1), rough=0.3, emit=0.4),
        "led_on": mat("LedOn", (1.0, 0.5, 0.2, 1), rough=0.25, emit=2.5),
        "metal": mat("Metal", (0.78, 0.8, 0.82, 1), rough=0.3, metal=0.8),
        "plastic": mat("Plastic", (0.88, 0.88, 0.9, 1), rough=0.5),
        "servo": mat("Servo", (0.15, 0.25, 0.55, 1), rough=0.45),
        "green": mat("Green", (0.2, 0.85, 0.3, 1), emit=1.2),
        "blue": mat("Blue", (0.2, 0.35, 0.95, 1), emit=1.0),
        "black": mat("Black", (0.08, 0.08, 0.09, 1), rough=0.6),
        "ldr": mat("LDR", (0.75, 0.55, 0.2, 1), rough=0.55),
        "path": mat("Path", (0.85, 0.72, 0.48, 1), rough=0.8),
    }

    mesh("Ocean", "cylinder", (0, 0, -0.4), (13, 13, 0.55), mats["water"], verts=64)
    # Soft island (no covering disc — pads must stay visible)
    base = mesh("IslandBase", "ico", (0, 0, 0.15), (6.6, 5.1, 1.15), mats["sand"], sub=3)
    bevel(base, 0.07, 2)
    # Beach pebbles along shore instead of a solid lid
    for i in range(16):
        ang = i * (2 * math.pi / 16)
        bx, by = math.cos(ang) * 5.9, math.sin(ang) * 4.5
        mesh(f"Pebble_{i}", "uvsphere", (bx, by, 0.12), (0.35, 0.28, 0.12), mats["path"], segs=8, rings=6)
    hill = mesh("Hill", "ico", (-1.8, 1.2, 0.95), (2.0, 1.7, 1.2), mats["grass"], sub=2)
    hill.rotation_euler = (0.08, 0.05, 0.35)
    mesh("Hill2", "ico", (1.0, 1.6, 0.65), (1.3, 1.1, 0.85), mats["grass"], sub=2)

    # Workshop
    shed = mesh("Workshop", "cube", (2.4, -1.0, 0.95), (2.6, 2.0, 1.4), mats["wood"])
    bevel(shed, 0.05, 2)
    mesh("WorkshopRoof", "cube", (2.4, -1.0, 1.75), (2.95, 2.35, 0.28), mats["roof"])
    mesh("Door", "cube", (2.4, -2.05, 0.7), (0.7, 0.08, 1.0), mats["path"])
    mesh("Window", "cube", (3.55, -1.0, 1.1), (0.08, 0.55, 0.45), mats["water"])

    # Palm-ish (simple)
    mesh("Trunk", "cylinder", (-3.2, -1.8, 1.1), (0.12, 0.12, 2.0), mats["wood"], verts=8)
    mesh("Frond1", "cube", (-3.2, -1.8, 2.2), (1.2, 0.15, 0.08), mats["grass"], rot=(0.2, 0.3, 0.4))
    mesh("Frond2", "cube", (-3.2, -1.8, 2.15), (1.0, 0.12, 0.08), mats["grass"], rot=(-0.3, -0.2, -0.5))

    for i, (mid, kind) in enumerate(MISSIONS):
        ang = i * (2 * math.pi / 8) - math.pi / 2
        r = 4.55
        x, y = math.cos(ang) * r, math.sin(ang) * r
        pad = mesh(f"Pad_{mid}", "cylinder", (x, y, 0.42), (1.05, 1.05, 0.28), mats["coral"], verts=24)
        pad["mission_id"] = mid
        bevel(pad, 0.05, 2)
        mesh(f"PadTop_{mid}", "cylinder", (x, y, 0.58), (0.88, 0.88, 0.07), mats["sand"], verts=24)
        ICONS[kind](f"Icon_{mid}", x, y, 0.62, mats)
        # Invisible click volume (alpha 0) so icons stay visible
        hit_mat = mat(f"Hit_{mid}", (1, 1, 1, 0.01), rough=1.0)
        hit_mat.blend_method = "BLEND"
        bsdf = hit_mat.node_tree.nodes.get("Principled BSDF")
        if bsdf and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = 0.0
        hit = mesh(f"Hotspot_{mid}", "cylinder", (x, y, 0.9), (1.15, 1.15, 0.85), hit_mat, verts=16)
        hit["mission_id"] = mid
        hit.display_type = "WIRE"

    bpy.ops.object.camera_add(location=(0, -14.5, 11.5))
    cam = bpy.context.active_object
    cam.name = "MapCamera"
    cam.rotation_euler = (math.radians(52), 0, 0)
    bpy.context.scene.camera = cam

    bpy.ops.object.light_add(type="SUN", location=(8, -6, 14))
    sun = bpy.context.active_object
    sun.data.energy = 3.5
    bpy.ops.object.light_add(type="AREA", location=(-6, 4, 6))
    fill = bpy.context.active_object
    fill.data.energy = 80
    fill.data.size = 8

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
