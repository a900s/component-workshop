"""Recognizable low-poly Arduino UNO + 5mm LED teaching bench (Blender -b)."""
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
    rough: float = 0.55,
    metal: float = 0.0,
    emit: float = 0.0,
    alpha: float = 1.0,
):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    m.blend_method = "HASHED" if alpha < 1.0 else "OPAQUE"
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = rough
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metal
        if alpha < 1.0 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emit > 0:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = color
                if "Emission Strength" in bsdf.inputs:
                    bsdf.inputs["Emission Strength"].default_value = emit
            elif "Emission" in bsdf.inputs:
                bsdf.inputs["Emission"].default_value = (*color[:3], 1.0)
    return m


def mesh(name: str, prim: str, loc, scale, material, **kw):
    if prim == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif prim == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=kw.get("verts", 24), radius=1, depth=1, location=loc
        )
    elif prim == "uvsphere":
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=kw.get("segs", 24),
            ring_count=kw.get("rings", 12),
            radius=1,
            location=loc,
        )
    elif prim == "cone":
        bpy.ops.mesh.primitive_cone_add(
            vertices=kw.get("verts", 24), radius1=1, radius2=kw.get("r2", 0), depth=1, location=loc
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
        if hasattr(obj.data, "use_auto_smooth"):
            obj.data.use_auto_smooth = True
    return obj


def bevel(obj, width=0.012, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def pin_hit(name: str, loc, pin_id: str, material):
    """Visible clickable nub that exports (empties often do not)."""
    o = mesh(name, "uvsphere", loc, (0.055, 0.055, 0.055), material, segs=12, rings=8)
    o["pin_id"] = pin_id
    o["role"] = "pin"
    return o


def build_arduino(origin=(0.95, 0.0, 0.0)):
    ox, oy, oz = origin
    pcb = mat("PCB", (0.12, 0.48, 0.30, 1), rough=0.65)
    pcb_edge = mat("PCBEdge", (0.08, 0.32, 0.20, 1), rough=0.7)
    silk = mat("Silk", (0.92, 0.93, 0.90, 1), rough=0.85)
    black = mat("Chip", (0.08, 0.08, 0.09, 1), rough=0.45)
    metal = mat("Metal", (0.78, 0.80, 0.82, 1), rough=0.28, metal=0.85)
    gold = mat("Gold", (0.86, 0.68, 0.22, 1), rough=0.35, metal=0.9)
    usb = mat("USB", (0.72, 0.74, 0.76, 1), rough=0.3, metal=0.7)
    plastic = mat("Jack", (0.15, 0.15, 0.16, 1), rough=0.5)
    pin_mat = mat("PinHit", (0.95, 0.75, 0.15, 1), rough=0.4, emit=0.35)

    # Uno-like board ~ 2.1 x 1.4 teaching units
    board = mesh("ArduinoBoard", "cube", (ox, oy, oz + 0.06), (2.15, 1.35, 0.12), pcb)
    board["role"] = "board"
    bevel(board, 0.02, 3)

    # Mounting holes (dark rings)
    for hx, hy in ((-0.9, 0.52), (0.95, 0.52), (-0.9, -0.52), (0.72, -0.52)):
        mesh(f"Hole_{hx}", "cylinder", (ox + hx, oy + hy, oz + 0.07), (0.06, 0.06, 0.14), pcb_edge, verts=12)

    # USB-B
    mesh("USB_Shell", "cube", (ox - 1.15, oy + 0.15, oz + 0.18), (0.28, 0.38, 0.22), usb)
    mesh("USB_Inner", "cube", (ox - 1.22, oy + 0.15, oz + 0.18), (0.12, 0.26, 0.12), black)

    # Barrel jack
    mesh("PowerJack", "cylinder", (ox - 1.05, oy - 0.35, oz + 0.16), (0.12, 0.12, 0.28), plastic, verts=16, rot=(0, math.pi / 2, 0))
    mesh("PowerTip", "cylinder", (ox - 1.22, oy - 0.35, oz + 0.16), (0.05, 0.05, 0.08), metal, verts=12, rot=(0, math.pi / 2, 0))

    # MCU
    mesh("ATmega", "cube", (ox + 0.05, oy - 0.05, oz + 0.16), (0.55, 0.55, 0.12), black)
    bevel(bpy.data.objects["ATmega"], 0.01, 2)
    mesh("MCU_Dot", "uvsphere", (ox - 0.12, oy + 0.12, oz + 0.23), (0.04, 0.04, 0.04), silk, segs=8, rings=6)

    # Voltage regulator / crystals as small blocks
    mesh("Regulator", "cube", (ox - 0.55, oy - 0.35, oz + 0.15), (0.28, 0.18, 0.1), black)
    mesh("Crystal", "cube", (ox + 0.45, oy - 0.35, oz + 0.14), (0.22, 0.12, 0.08), metal)

    # Digital header strip (right)
    mesh("Header_Digital", "cube", (ox + 0.92, oy + 0.08, oz + 0.16), (0.14, 1.05, 0.1), black)
    for i, label in enumerate(["D13", "D12", "D11", "D10", "D9", "D8"]):
        y = 0.42 - i * 0.14
        mesh(f"PinMetal_D{13-i}", "cylinder", (ox + 0.92, oy + y, oz + 0.24), (0.035, 0.035, 0.12), gold, verts=8)

    # Power header (left-top)
    mesh("Header_Power", "cube", (ox - 0.55, oy + 0.48, oz + 0.16), (0.7, 0.14, 0.1), black)
    for i, _ in enumerate(["VIN", "GND", "GND", "5V", "3V3"]):
        x = -0.85 + i * 0.14
        mesh(f"PinMetal_P{i}", "cylinder", (ox + x, oy + 0.48, oz + 0.24), (0.035, 0.035, 0.12), gold, verts=8)

    # Silk labels as raised bars (readable as stripes, not text)
    mesh("Silk_UNO", "cube", (ox - 0.2, oy + 0.25, oz + 0.125), (0.55, 0.08, 0.02), silk)
    mesh("Silk_Reset", "cube", (ox + 0.55, oy + 0.45, oz + 0.14), (0.16, 0.16, 0.06), silk)
    mesh("ResetBtn", "cylinder", (ox + 0.55, oy + 0.45, oz + 0.2), (0.07, 0.07, 0.05), plastic, verts=16)

    # Onboard LEDs (tiny)
    mesh("BoardLED_L", "cube", (ox + 0.7, oy - 0.45, oz + 0.14), (0.08, 0.05, 0.04), mat("TinyLED", (0.9, 0.2, 0.15, 1), emit=1.2))
    mesh("BoardLED_TX", "cube", (ox + 0.55, oy - 0.45, oz + 0.14), (0.08, 0.05, 0.04), mat("TinyTX", (0.2, 0.85, 0.35, 1), emit=0.6))

    # Click targets for mission
    pin_hit("Pin_Board_D13", (ox + 0.92, oy + 0.42, oz + 0.32), "開發板 D13", pin_mat)
    pin_hit("Pin_Board_GND", (ox - 0.71, oy + 0.48, oz + 0.32), "開發板 GND", pin_mat)
    return board


def build_led(origin=(-1.15, 0.0, 0.0)):
    ox, oy, oz = origin
    epoxy = mat("LedEpoxy", (0.95, 0.18, 0.12, 1), rough=0.18, emit=0.15, alpha=0.92)
    glow = mat("LedGlow", (1.0, 0.45, 0.2, 1), rough=0.25, emit=3.5)
    flange = mat("LedFlange", (0.85, 0.12, 0.1, 1), rough=0.35)
    metal = mat("Lead", (0.82, 0.84, 0.86, 1), rough=0.22, metal=0.9)
    pin_mat = mat("LedPinHit", (0.95, 0.75, 0.15, 1), rough=0.4, emit=0.35)

    # 5mm-style LED: flange + dome
    body = mesh("LED_Body", "cylinder", (ox, oy, oz + 0.22), (0.16, 0.16, 0.28), epoxy, verts=28)
    body["role"] = "led"
    rim = mesh("LED_Flange", "cylinder", (ox, oy, oz + 0.08), (0.2, 0.2, 0.05), flange, verts=28)
    rim["role"] = "led"
    dome = mesh("LED_Dome", "uvsphere", (ox, oy, oz + 0.38), (0.16, 0.16, 0.16), glow, segs=28, rings=14)
    dome["role"] = "led_glow"
    # Flatten bottom of dome a bit via scale already ok

    # Anode (long) / cathode (short) — classic teaching cue
    long_leg = mesh("LED_LongLeg", "cylinder", (ox + 0.05, oy, oz - 0.02), (0.022, 0.022, 0.42), metal, verts=10)
    short_leg = mesh("LED_ShortLeg", "cylinder", (ox - 0.05, oy, oz + 0.02), (0.022, 0.022, 0.32), metal, verts=10)
    long_leg["role"] = "leg_anode"
    short_leg["role"] = "leg_cathode"

    # Flat on cathode flange (cut indicator)
    mesh("LED_CathodeFlat", "cube", (ox - 0.14, oy, oz + 0.08), (0.04, 0.18, 0.05), flange)

    pin_hit("Pin_LED_Long", (ox + 0.05, oy, oz + 0.12), "LED 長腳(+)", pin_mat)
    pin_hit("Pin_LED_Short", (ox - 0.05, oy, oz + 0.12), "LED 短腳(−)", pin_mat)


def build_desk():
    wood = mat("Desk", (0.48, 0.32, 0.20, 1), rough=0.8)
    mat_edge = mat("DeskEdge", (0.35, 0.22, 0.12, 1), rough=0.85)
    desk = mesh("Desk", "cube", (0, 0, -0.08), (4.8, 2.8, 0.16), wood)
    bevel(desk, 0.03, 3)
    mesh("DeskLip", "cube", (0, -1.35, 0.02), (4.6, 0.08, 0.08), mat_edge)


def build_jumper_hint():
    """Loose jumper wire props (not interactive)."""
    red = mat("WireRed", (0.85, 0.12, 0.12, 1), rough=0.55)
    black = mat("WireBlack", (0.12, 0.12, 0.12, 1), rough=0.55)
    mesh("JumperRed", "cylinder", (-0.15, 0.55, 0.05), (0.03, 0.03, 0.9), red, verts=8, rot=(0, math.pi / 2, 0.4))
    mesh("JumperBlack", "cylinder", (-0.15, -0.55, 0.05), (0.03, 0.03, 0.85), black, verts=8, rot=(0, math.pi / 2, -0.35))


def main() -> None:
    clear_scene()
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False

    build_desk()
    build_arduino()
    build_led()
    build_jumper_hint()

    bpy.ops.object.camera_add(location=(-0.15, -4.6, 3.1))
    cam = bpy.context.active_object
    cam.name = "BenchCamera"
    cam.rotation_euler = (math.radians(50), 0, math.radians(4))
    bpy.context.scene.camera = cam

    bpy.ops.object.light_add(type="AREA", location=(1.2, -2.0, 3.2))
    key = bpy.context.active_object
    key.data.energy = 120
    key.data.size = 3.0
    bpy.ops.object.light_add(type="AREA", location=(-2.0, 1.5, 2.2))
    fill = bpy.context.active_object
    fill.data.energy = 40
    fill.data.size = 2.5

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
