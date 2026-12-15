"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CORRECT_LED_PAIRS } from "@/components/games/LedArduinoBench";
import { pairsMatch } from "@/lib/pairs";

type Props = {
  onSolved: (detail: { pairs: [string, string][]; mode: "3d" }) => void;
  onFallback: () => void;
  /** After wiring: show lit LED and lock picking */
  locked?: boolean;
  ledOn?: boolean;
};

const PIN_IDS = [
  "LED 長腳(+)",
  "LED 短腳(−)",
  "開發板 D13",
  "開發板 GND",
] as const;

export function LedBench3D({
  onSolved,
  onFallback,
  locked = false,
  ledOn = false,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>(
    locked ? CORRECT_LED_PAIRS : [],
  );
  const [message, setMessage] = useState(
    locked ? "接線完成，試著亮燈／關燈。" : "點 LED 腳（黃點），再點開發板腳位。",
  );
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  const used = useMemo(() => {
    const s = new Set<string>();
    pairs.forEach(([a, b]) => {
      s.add(a);
      s.add(b);
    });
    return s;
  }, [pairs]);

  useEffect(() => {
    for (const m of glowRef.current) {
      m.emissiveIntensity = ledOn ? 4.5 : 0.35;
      m.color.set(ledOn ? 0xffc266 : 0xff7333);
    }
  }, [ledOn]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    const pinMeshes = new Map<string, THREE.Object3D>();
    const markers: THREE.Mesh[] = [];

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#b9e4ea");
      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(host.clientWidth, 1) / Math.max(host.clientHeight, 1),
        0.1,
        50,
      );
      camera.position.set(-0.1, 2.7, 4.4);
      camera.lookAt(-0.05, 0.2, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(
        Math.max(host.clientWidth, 1),
        Math.max(host.clientHeight, 1),
      );
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xe8f6ff, 0x6b4a2e, 0.7));
      const key = new THREE.DirectionalLight(0xfff5e6, 1.25);
      key.position.set(2.5, 4.5, 3);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x9ad0ff, 0.4);
      rim.position.set(-3, 2, -2);
      scene.add(rim);

      const root = new THREE.Group();
      scene.add(root);

      const loader = new GLTFLoader();
      loader.load(
        `/models/si-01-led.glb?v=2`,
        (gltf) => {
          if (disposed) return;
          root.add(gltf.scene);
          const glows: THREE.MeshStandardMaterial[] = [];
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              for (const mat of mats) {
                const std = mat as THREE.MeshStandardMaterial;
                if (
                  std &&
                  (obj.name.includes("LED_Dome") ||
                    obj.name.includes("Dome") ||
                    (std.emissive && std.emissive.getHex() > 0))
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
                  new THREE.SphereGeometry(0.07, 16, 16),
                  new THREE.MeshStandardMaterial({
                    color: 0xff6b4a,
                    emissive: 0xff6b4a,
                    emissiveIntensity: 0.35,
                  }),
                );
                marker.position.copy(obj.getWorldPosition(new THREE.Vector3()));
                marker.userData.pin_id = pin;
                scene.add(marker);
                markers.push(marker);
                pinMeshes.set(`marker:${pin}`, marker);
              }
            }
          });
          glowRef.current = glows;
          for (const m of glows) {
            m.emissiveIntensity = ledOn ? 4.5 : 0.35;
          }
          setReady(true);
        },
        undefined,
        (err) => {
          if (disposed) return;
          setLoadError(String(err));
          onFallback();
        },
      );

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const onClick = (e: MouseEvent) => {
        if (!renderer || locked) return;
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
        if (!pin) return;
        pickPin(pin);
      };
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
        renderer!.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        renderer?.domElement.removeEventListener("click", onClick);
        renderer?.dispose();
        markers.forEach((m) => {
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        });
        if (renderer?.domElement.parentElement === host) {
          host.removeChild(renderer.domElement);
        }
      };
    } catch (e) {
      setLoadError(String(e));
      onFallback();
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once; ledOn via glowRef
  }, [onFallback, locked]);

  function pickPin(pin: string) {
    if (locked) return;
    if (used.has(pin)) {
      setMessage("這個腳位已經接過了。");
      return;
    }
    if (!selected) {
      setSelected(pin);
      setMessage(`已選 ${pin}，再點另一端。`);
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
      setMessage("接線正確，燈亮了！");
      onSolved({ pairs: updated, mode: "3d" });
    } else {
      setMessage("接錯了，已清空。長腳→D13、短腳→GND。");
      setPairs([]);
    }
  }

  return (
    <div className="space-y-3">
      <div
        ref={hostRef}
        className="h-[420px] w-full overflow-hidden rounded-[1.4rem] bg-[#d9f0f2] ring-1 ring-black/5"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.2rem] bg-white/80 px-4 py-3 text-sm text-[#0b3c46]">
        <p>
          {ready
            ? message
            : loadError
              ? `3D 載入失敗：${loadError}`
              : "載入 3D 工作台…"}
        </p>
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
