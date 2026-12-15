"""Create LED + Arduino teaching bench for mission si-01-led."""
from __future__ import annotations

from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT_BLEND = ROOT / "blender" / "missions" / "si-01-led.blend"
OUT_GLB = ROOT / "public" / "models" / "si-01-led.glb"


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials):
        for item in list(block):
            block.remove(item)


def mat(name: str, color, emit: float = 0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        if emit > 0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = color
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit
        elif emit > 0 and "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = color
    return m


def add(name, prim, loc, scale, material):
    if prim == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif prim == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1, depth=1, location=loc)
    elif prim == "uvsphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if material:
        obj.data.materials.append(material)
    return obj


def hotspot(name: str, loc, mission_key: str):
    bpy.ops.object.empty_add(type="SPHERE", location=loc)
    e = bpy.context.active_object
    e.name = name
    e.empty_display_size = 0.08
    e["pin_id"] = mission_key
    return e


def main() -> None:
    clear_scene()
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False

    desk = mat("Desk", (0.55, 0.37, 0.24, 1))
    pcb = mat("PCB", (0.12, 0.45, 0.28, 1))
    metal = mat("Metal", (0.75, 0.78, 0.8, 1), 0.0)
    plastic = mat("Plastic", (0.9, 0.9, 0.92, 1))
    led_red = mat("LedBody", (0.85, 0.15, 0.12, 1), 0.2)
    led_on = mat("LedOn", (1.0, 0.35, 0.15, 1), 4.0)

    add("Desk", "cube", (0, 0, -0.05), (4.5, 2.6, 0.1), desk)
    board = add("ArduinoBoard", "cube", (0.9, 0, 0.12), (1.8, 1.2, 0.12), pcb)
    board["role"] = "board"

    # Headers as clickable zones (names match catalog)
    hotspot("Pin_Board_D13", (1.55, 0.35, 0.28), "開發板 D13")
    hotspot("Pin_Board_GND", (0.35, 0.45, 0.28), "開發板 GND")
    add("Header_D", "cube", (1.55, 0.35, 0.22), (0.12, 0.55, 0.08), metal)
    add("Header_GND", "cube", (0.35, 0.45, 0.22), (0.12, 0.35, 0.08), metal)

    # LED body
    led = add("LED_Body", "cylinder", (-1.1, 0, 0.28), (0.18, 0.18, 0.35), led_red)
    led["role"] = "led"
    dome = add("LED_Dome", "uvsphere", (-1.1, 0, 0.48), (0.18, 0.18, 0.18), led_on)
    dome["role"] = "led_glow"
    # Legs
    add("LED_LongLeg", "cylinder", (-1.02, 0, 0.05), (0.025, 0.025, 0.35), metal)
    add("LED_ShortLeg", "cylinder", (-1.18, 0, 0.08), (0.025, 0.025, 0.28), metal)
    hotspot("Pin_LED_Long", (-1.02, 0, 0.22), "LED 長腳(+)")
    hotspot("Pin_LED_Short", (-1.18, 0, 0.22), "LED 短腳(−)")

    # Camera
    import math

    bpy.ops.object.camera_add(location=(0, -3.2, 2.4))
    cam = bpy.context.active_object
    cam.rotation_euler = (math.radians(55), 0, 0)
    bpy.context.scene.camera = cam
    bpy.ops.object.light_add(type="AREA", location=(0, -1.5, 2.5))
    light = bpy.context.active_object
    light.data.energy = 80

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
