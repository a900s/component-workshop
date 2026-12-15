"""Stylized but recognizable Arduino Uno + 5mm LED (teaching quality, not photo-real).

Visual bar: closer to clean product-illustrations (blue PCB, clear parts) than raw cubes.
"""
from __future__ import annotations

import math
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT_BLEND = ROOT / "blender" / "missions" / "si-01-led.blend"
OUT_GLB = ROOT / "public" / "models" / "si-01-led.glb"


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            block.remove(item)


def mat(
    name: str,
    color,
    *,
    rough: float = 0.45,
    metal: float = 0.0,
    emit: float = 0.0,
    alpha: float = 1.0,
    transmission: float = 0.0,
):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    if alpha < 1.0 or transmission > 0:
        m.blend_method = "HASHED"
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if not bsdf:
        return m
    bsdf.inputs["Base Color"].default_value = color
    if "Roughness" in bsdf.inputs:
        bsdf.inputs["Roughness"].default_value = rough
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metal
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    # Blender 4+/5 Principled transmission
    for key in ("Transmission Weight", "Transmission"):
        if transmission > 0 and key in bsdf.inputs:
            bsdf.inputs[key].default_value = transmission
            break
    if emit > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = color
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit
    return m


def mesh(name: str, prim: str, loc, scale, material, **kw):
    if prim == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif prim == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=kw.get("verts", 32), radius=1, depth=1, location=loc
        )
    elif prim == "uvsphere":
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=kw.get("segs", 32),
            ring_count=kw.get("rings", 16),
            radius=1,
            location=loc,
        )
    elif prim == "cone":
        bpy.ops.mesh.primitive_cone_add(
            vertices=kw.get("verts", 24),
            radius1=1,
            radius2=kw.get("r2", 0),
            depth=1,
            location=loc,
        )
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
    if obj.type == "MESH":
        bpy.ops.object.shade_smooth()
    return obj


def bevel(obj, width=0.008, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def pin_hit(name: str, loc, pin_id: str, material):
    o = mesh(name, "uvsphere", loc, (0.045, 0.045, 0.045), material, segs=16, rings=10)
    o["pin_id"] = pin_id
    o["role"] = "pin"
    return o


def build_desk():
    wood = mat("Desk", (0.72, 0.62, 0.48, 1), rough=0.82)
    edge = mat("DeskEdge", (0.55, 0.45, 0.32, 1), rough=0.85)
    desk = mesh("Desk", "cube", (0, 0, -0.06), (5.2, 3.0, 0.12), wood)
    bevel(desk, 0.025, 3)
    mesh("DeskLip", "cube", (0, -1.48, 0.02), (5.0, 0.06, 0.06), edge)


def build_arduino(origin=(0.85, 0.0, 0.0)):
    """Classic blue Uno silhouette — readable teaching proportions."""
    ox, oy, oz = origin
    # Arduino teal-blue PCB
    pcb = mat("PCB", (0.00, 0.45, 0.58, 1), rough=0.55)
    pcb_dark = mat("PCBDark", (0.00, 0.32, 0.42, 1), rough=0.6)
    silk = mat("Silk", (0.95, 0.95, 0.93, 1), rough=0.9)
    black = mat("Chip", (0.07, 0.07, 0.08, 1), rough=0.4)
    metal = mat("Metal", (0.82, 0.84, 0.86, 1), rough=0.25, metal=0.9)
    gold = mat("Gold", (0.90, 0.72, 0.22, 1), rough=0.28, metal=0.95)
    silver = mat("Silver", (0.78, 0.80, 0.82, 1), rough=0.22, metal=0.85)
    plastic = mat("Plastic", (0.12, 0.12, 0.13, 1), rough=0.45)
    pin_mat = mat("PinHit", (1.0, 0.72, 0.12, 1), rough=0.35, emit=0.55)

    # Board ~ 68.6 x 53.4 mm → teaching units ~ 2.2 x 1.7
    board = mesh("ArduinoBoard", "cube", (ox, oy, oz + 0.05), (2.2, 1.7, 0.1), pcb)
    board["role"] = "board"
    bevel(board, 0.018, 3)

    # Corner mounting holes
    for i, (hx, hy) in enumerate(((-0.95, 0.7), (0.95, 0.7), (-0.95, -0.7), (0.72, -0.7))):
        mesh(f"MHole_{i}", "cylinder", (ox + hx, oy + hy, oz + 0.06), (0.07, 0.07, 0.12), pcb_dark, verts=16)

    # USB-B (left)
    mesh("USB_Shell", "cube", (ox - 1.2, oy + 0.28, oz + 0.16), (0.32, 0.42, 0.24), silver)
    mesh("USB_Opening", "cube", (ox - 1.32, oy + 0.28, oz + 0.16), (0.1, 0.28, 0.12), black)

    # DC jack
    mesh(
        "PowerJack",
        "cylinder",
        (ox - 1.12, oy - 0.42, oz + 0.15),
        (0.13, 0.13, 0.3),
        plastic,
        verts=24,
        rot=(0, math.pi / 2, 0),
    )
    mesh(
        "PowerTip",
        "cylinder",
        (ox - 1.3, oy - 0.42, oz + 0.15),
        (0.05, 0.05, 0.08),
        metal,
        verts=16,
        rot=(0, math.pi / 2, 0),
    )

    # ATmega (center)
    mcu = mesh("ATmega", "cube", (ox + 0.05, oy - 0.05, oz + 0.14), (0.62, 0.62, 0.12), black)
    bevel(mcu, 0.012, 2)
    mesh("MCU_Pin1", "uvsphere", (ox - 0.18, oy + 0.18, oz + 0.21), (0.035, 0.035, 0.035), silk, segs=10, rings=6)

    # 16U2 / regulator blocks
    mesh("USBChip", "cube", (ox - 0.55, oy + 0.35, oz + 0.12), (0.28, 0.22, 0.08), black)
    mesh("Regulator", "cube", (ox - 0.45, oy - 0.45, oz + 0.13), (0.32, 0.2, 0.1), black)
    mesh("Crystal", "cube", (ox + 0.5, oy - 0.45, oz + 0.12), (0.24, 0.14, 0.08), silver)

    # Digital header (right side) — black plastic + gold pins
    mesh("Header_Digital", "cube", (ox + 0.98, oy + 0.05, oz + 0.13), (0.16, 1.25, 0.1), black)
    for i in range(8):
        y = 0.55 - i * 0.14
        mesh(f"DPin_{i}", "cylinder", (ox + 0.98, oy + y, oz + 0.22), (0.03, 0.03, 0.14), gold, verts=8)

    # Power header (top)
    mesh("Header_Power", "cube", (ox - 0.35, oy + 0.72, oz + 0.13), (0.95, 0.16, 0.1), black)
    for i in range(6):
        x = -0.7 + i * 0.14
        mesh(f"PPin_{i}", "cylinder", (ox + x, oy + 0.72, oz + 0.22), (0.03, 0.03, 0.14), gold, verts=8)

    # Analog header (bottom)
    mesh("Header_Analog", "cube", (ox + 0.15, oy - 0.72, oz + 0.13), (0.85, 0.16, 0.1), black)
    for i in range(6):
        x = -0.2 + i * 0.14
        mesh(f"APin_{i}", "cylinder", (ox + x, oy - 0.72, oz + 0.22), (0.03, 0.03, 0.14), gold, verts=8)

    # Silk / reset
    mesh("Silk_Bar", "cube", (ox - 0.15, oy + 0.35, oz + 0.105), (0.7, 0.07, 0.015), silk)
    mesh("ResetBase", "cube", (ox + 0.55, oy + 0.55, oz + 0.12), (0.18, 0.18, 0.05), silk)
    mesh("ResetBtn", "cylinder", (ox + 0.55, oy + 0.55, oz + 0.18), (0.07, 0.07, 0.05), plastic, verts=20)

    # Tiny onboard LEDs
    mesh("LED_L", "cube", (ox + 0.78, oy - 0.55, oz + 0.12), (0.08, 0.05, 0.035), mat("TinyL", (0.95, 0.2, 0.15, 1), emit=1.4))
    mesh("LED_TX", "cube", (ox + 0.62, oy - 0.55, oz + 0.12), (0.08, 0.05, 0.035), mat("TinyTX", (0.2, 0.9, 0.35, 1), emit=0.8))

    # Mission click targets
    pin_hit("Pin_Board_D13", (ox + 0.98, oy + 0.55, oz + 0.3), "開發板 D13", pin_mat)
    pin_hit("Pin_Board_GND", (ox - 0.42, oy + 0.72, oz + 0.3), "開發板 GND", pin_mat)


def build_led(origin=(-1.35, 0.05, 0.0)):
    ox, oy, oz = origin
    epoxy = mat(
        "LedEpoxy",
        (0.95, 0.12, 0.1, 1),
        rough=0.12,
        emit=0.2,
        alpha=0.85,
        transmission=0.55,
    )
    glow = mat("LedGlow", (1.0, 0.4, 0.15, 1), rough=0.2, emit=2.8, alpha=0.9, transmission=0.35)
    flange = mat("LedFlange", (0.8, 0.1, 0.08, 1), rough=0.3)
    metal = mat("Lead", (0.85, 0.86, 0.88, 1), rough=0.18, metal=0.92)
    pin_mat = mat("LedPinHit", (1.0, 0.72, 0.12, 1), rough=0.35, emit=0.55)

    body = mesh("LED_Body", "cylinder", (ox, oy, oz + 0.2), (0.17, 0.17, 0.32), epoxy, verts=32)
    body["role"] = "led"
    mesh("LED_Flange", "cylinder", (ox, oy, oz + 0.05), (0.22, 0.22, 0.05), flange, verts=32)
    dome = mesh("LED_Dome", "uvsphere", (ox, oy, oz + 0.38), (0.17, 0.17, 0.17), glow, segs=32, rings=16)
    dome["role"] = "led_glow"

    mesh("LED_LongLeg", "cylinder", (ox + 0.055, oy, oz - 0.08), (0.02, 0.02, 0.48), metal, verts=10)
    mesh("LED_ShortLeg", "cylinder", (ox - 0.055, oy, oz - 0.02), (0.02, 0.02, 0.36), metal, verts=10)
    # Cathode flat
    mesh("LED_CathodeFlat", "cube", (ox - 0.16, oy, oz + 0.05), (0.035, 0.2, 0.05), flange)

    pin_hit("Pin_LED_Long", (ox + 0.055, oy, oz + 0.1), "LED 長腳(+)", pin_mat)
    pin_hit("Pin_LED_Short", (ox - 0.055, oy, oz + 0.1), "LED 短腳(−)", pin_mat)


def build_props():
    red = mat("WireRed", (0.85, 0.1, 0.1, 1), rough=0.5)
    blk = mat("WireBlack", (0.1, 0.1, 0.1, 1), rough=0.5)
    mesh("JumperRed", "cylinder", (-0.2, 0.85, 0.04), (0.025, 0.025, 1.0), red, verts=10, rot=(0.15, math.pi / 2, 0.35))
    mesh("JumperBlack", "cylinder", (-0.25, -0.9, 0.04), (0.025, 0.025, 0.95), blk, verts=10, rot=(-0.1, math.pi / 2, -0.4))


def main() -> None:
    clear_scene()
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False

    build_desk()
    build_arduino()
    build_led()
    build_props()

    bpy.ops.object.camera_add(location=(-0.2, -4.8, 3.4))
    cam = bpy.context.active_object
    cam.name = "BenchCamera"
    cam.rotation_euler = (math.radians(48), 0, math.radians(6))
    bpy.context.scene.camera = cam

    bpy.ops.object.light_add(type="AREA", location=(2.0, -2.5, 4.0))
    key = bpy.context.active_object
    key.data.energy = 160
    key.data.size = 4.0
    bpy.ops.object.light_add(type="AREA", location=(-2.5, 2.0, 2.5))
    fill = bpy.context.active_object
    fill.data.energy = 55
    fill.data.size = 3.0
    bpy.ops.object.light_add(type="AREA", location=(0, 1.5, 1.2))
    rim = bpy.context.active_object
    rim.data.energy = 30
    rim.data.size = 2.0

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
