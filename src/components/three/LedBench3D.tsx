"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CORRECT_LED_PAIRS } from "@/components/games/LedArduinoBench";
import { pairsMatch } from "@/lib/pairs";

type Props = {
  onSolved: (detail: { pairs: [string, string][]; mode: "3d" }) => void;
  onFallback: () => void;
  locked?: boolean;
  ledOn?: boolean;
};

const PIN_IDS = [
  "LED 長腳(+)",
  "LED 短腳(−)",
  "開發板 D13",
  "開發板 GND",
] as const;

const LABEL_HELP: Record<string, string> = {
  "LED 長腳(+)": "長腳（陽極）",
  "LED 短腳(−)": "短腳（陰極）",
  "開發板 D13": "D13",
  "開發板 GND": "GND",
};

export function LedBench3D({
  onSolved,
  onFallback,
  locked = false,
  ledOn = false,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const pickRef = useRef<(pin: string) => void>(() => undefined);
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>(
    locked ? CORRECT_LED_PAIRS : [],
  );
  const [message, setMessage] = useState(
    locked
      ? "接線完成，試著亮燈／關燈。"
      : "拖曳旋轉檢視 · 點黃點接線（長腳→D13、短腳→GND）",
  );
  const [ready, setReady] = useState(false);

  const used = useMemo(() => {
    const s = new Set<string>();
    pairs.forEach(([a, b]) => {
      s.add(a);
      s.add(b);
    });
    return s;
  }, [pairs]);

  pickRef.current = (pin: string) => {
    if (locked) return;
    if (used.has(pin)) {
      setMessage("這個腳位已經接過了。");
      return;
    }
    if (!selected) {
      setSelected(pin);
      setMessage(`已選 ${LABEL_HELP[pin] || pin}，再點另一端。`);
      return;
    }
    if (selected === pin) {
      setSelected(null);
      setMessage("取消選擇。");
      return;
    }
    const next: [string, string] = [selected, pin];
    const updated = [...pairs, next];
    setPairs(updated);
    setSelected(null);
    if (updated.length < 2) {
      setMessage("再接一條線。");
      return;
    }
    if (pairsMatch(updated, CORRECT_LED_PAIRS)) {
      setMessage("接線正確！");
      onSolved({ pairs: updated, mode: "3d" });
    } else {
      setMessage("接錯了，已清空。長腳→D13、短腳→GND。");
      setPairs([]);
    }
  };

  useEffect(() => {
    for (const m of glowRef.current) {
      m.emissiveIntensity = ledOn ? 5.5 : 0.45;
      m.color.set(ledOn ? 0xffd080 : 0xff6a3a);
      m.emissive.set(ledOn ? 0xffaa44 : 0xff5522);
    }
  }, [ledOn]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    let controls: OrbitControls | null = null;
    const pinMeshes = new Map<string, THREE.Object3D>();
    const markers: THREE.Mesh[] = [];

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#f3efe6");
      scene.fog = new THREE.Fog("#f3efe6", 9, 20);

      const camera = new THREE.PerspectiveCamera(
        36,
        Math.max(host.clientWidth, 1) / Math.max(host.clientHeight, 1),
        0.05,
        40,
      );
      camera.position.set(0.4, 2.8, 4.6);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(
        Math.max(host.clientWidth, 1),
        Math.max(host.clientHeight, 1),
      );
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      host.appendChild(renderer.domElement);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.15, 0);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.2;
      controls.maxDistance = 7.5;
      controls.maxPolarAngle = Math.PI * 0.48;

      scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6a7a88, 0.85));
      const key = new THREE.DirectionalLight(0xfff3df, 1.35);
      key.position.set(3.2, 5.5, 2.5);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 0.5;
      key.shadow.camera.far = 20;
      key.shadow.camera.left = -4;
      key.shadow.camera.right = 4;
      key.shadow.camera.top = 4;
      key.shadow.camera.bottom = -4;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xb8d4ff, 0.45);
      fill.position.set(-3.5, 2.2, -1.5);
      scene.add(fill);

      const root = new THREE.Group();
      scene.add(root);

      const loader = new GLTFLoader();
      loader.load(
        `/models/si-01-led.glb?v=3`,
        (gltf) => {
          if (disposed) return;
          root.add(gltf.scene);
          const glows: THREE.MeshStandardMaterial[] = [];
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              for (const mat of mats) {
                const std = mat as THREE.MeshStandardMaterial;
                if (!std?.isMeshStandardMaterial) continue;
                if (
                  obj.name.includes("LED_Dome") ||
                  obj.name.includes("Dome") ||
                  (std.emissive && std.emissive.getHex() > 0x111111)
                ) {
                  glows.push(std);
                }
              }
            }
            const pin =
              (obj.userData?.pin_id as string | undefined) ||
              (obj.name.startsWith("Pin_") ? guessPin(obj.name) : "");
            if (pin && PIN_IDS.includes(pin as (typeof PIN_IDS)[number])) {
              pinMeshes.set(pin, obj);
              if (!locked) {
                const marker = new THREE.Mesh(
                  new THREE.SphereGeometry(0.06, 20, 20),
                  new THREE.MeshStandardMaterial({
                    color: 0xffb020,
                    emissive: 0xff8a00,
                    emissiveIntensity: 0.55,
                    roughness: 0.35,
                  }),
                );
                marker.position.copy(obj.getWorldPosition(new THREE.Vector3()));
                marker.position.y += 0.02;
                marker.userData.pin_id = pin;
                marker.castShadow = true;
                scene.add(marker);
                markers.push(marker);
                pinMeshes.set(`marker:${pin}`, marker);
              }
            }
          });
          glowRef.current = glows;
          setReady(true);
        },
        undefined,
        () => {
          if (!disposed) onFallback();
        },
      );

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let down = { x: 0, y: 0 };
      const onPointerDown = (e: PointerEvent) => {
        down = { x: e.clientX, y: e.clientY };
      };
      const onClick = (e: MouseEvent) => {
        if (!renderer || locked) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([...pinMeshes.values()], true);
        if (!hits.length) return;
        let obj: THREE.Object3D | null = hits[0].object;
        let pin = "";
        while (obj) {
          pin = (obj.userData.pin_id as string) || "";
          if (pin) break;
          obj = obj.parent;
        }
        if (pin) pickRef.current(pin);
      };
      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("click", onClick);

      const onResize = () => {
        if (!renderer || !host) return;
        const w = Math.max(host.clientWidth, 1);
        const h = Math.max(host.clientHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      const animate = () => {
        frame = requestAnimationFrame(animate);
        controls?.update();
        renderer!.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        renderer?.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer?.domElement.removeEventListener("click", onClick);
        controls?.dispose();
        renderer?.dispose();
        markers.forEach((m) => {
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        });
        if (renderer?.domElement.parentElement === host) {
          host.removeChild(renderer.domElement);
        }
      };
    } catch {
      onFallback();
      return;
    }
  }, [onFallback, locked]);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[1.25rem] bg-[#f3efe6] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
        <div
          ref={hostRef}
          className="h-[460px] w-full cursor-grab active:cursor-grabbing"
        />
        {!locked ? (
          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
            {PIN_IDS.map((id) => (
              <span
                key={id}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
                  selected === id
                    ? "bg-[#ff6b4a] text-white"
                    : used.has(id)
                      ? "bg-white/70 text-[#7a8894] line-through"
                      : "bg-white/90 text-[#0b3c46]"
                }`}
              >
                {LABEL_HELP[id]}
              </span>
            ))}
          </div>
        ) : null}
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-[#5a6a74] shadow-sm">
          拖曳旋轉 · 滾輪縮放
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.1rem] bg-white/90 px-4 py-3 text-sm text-[#0b3c46] shadow-sm ring-1 ring-black/5">
        <p>{ready ? message : "載入 3D 工作台…"}</p>
        {!locked ? (
          <button
            type="button"
            className="rounded-full bg-[#0b3c46] px-3 py-1.5 text-xs font-semibold text-white"
            onClick={onFallback}
          >
            改用平面模式
          </button>
        ) : null}
      </div>
    </div>
  );
}

function guessPin(name: string): string {
  if (name.includes("LED_Long") || name.includes("Long")) return "LED 長腳(+)";
  if (name.includes("LED_Short") || name.includes("Short")) return "LED 短腳(−)";
  if (name.includes("D13")) return "開發板 D13";
  if (name.includes("GND")) return "開發板 GND";
  return "";
}
