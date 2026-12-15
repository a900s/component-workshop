"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CORRECT_LED_PAIRS } from "@/components/games/LedArduinoBench";
import { pairsMatch } from "@/lib/pairs";

type Props = {
  onSolved: (detail: { pairs: [string, string][]; mode: "3d" }) => void;
  onFallback: () => void;
};

const PIN_IDS = [
  "LED 長腳(+)",
  "LED 短腳(−)",
  "開發板 D13",
  "開發板 GND",
] as const;

export function LedBench3D({ onSolved, onFallback }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [message, setMessage] = useState("點 LED 腳，再點開發板腳位。");
  const [ready, setReady] = useState(false);

  const used = useMemo(() => {
    const s = new Set<string>();
    pairs.forEach(([a, b]) => {
      s.add(a);
      s.add(b);
    });
    return s;
  }, [pairs]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    const pinMeshes = new Map<string, THREE.Object3D>();

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#b9e4ea");
      const camera = new THREE.PerspectiveCamera(
        38,
        host.clientWidth / Math.max(host.clientHeight, 1),
        0.1,
        50,
      );
      camera.position.set(-0.1, 2.7, 4.4);
      camera.lookAt(-0.05, 0.2, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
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
        "/models/si-01-led.glb",
        (gltf) => {
          if (disposed) return;
          root.add(gltf.scene);
          gltf.scene.traverse((obj) => {
            const pin =
              (obj.userData?.pin_id as string | undefined) ||
              (obj.name.startsWith("Pin_") ? guessPin(obj.name) : "");
            if (pin && PIN_IDS.includes(pin as (typeof PIN_IDS)[number])) {
              pinMeshes.set(pin, obj);
              // Visible hit sphere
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
              pinMeshes.set(`marker:${pin}`, marker);
            }
          });
          setReady(true);
        },
        undefined,
        () => {
          if (!disposed) onFallback();
        },
      );

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const onClick = (e: MouseEvent) => {
        if (!renderer) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const targets = [...pinMeshes.values()];
        const hits = raycaster.intersectObjects(targets, true);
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

      const animate = () => {
        frame = requestAnimationFrame(animate);
        renderer!.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        renderer?.domElement.removeEventListener("click", onClick);
        renderer?.dispose();
        if (renderer?.domElement.parentElement === host) {
          host.removeChild(renderer.domElement);
        }
      };
    } catch {
      onFallback();
      return;
    }
  }, [onFallback]);

  function pickPin(pin: string) {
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
      <div ref={hostRef} className="h-[360px] w-full overflow-hidden rounded-[1.4rem] bg-[#d9f0f2]" />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.2rem] bg-white/80 px-4 py-3 text-sm text-[#0b3c46]">
        <p>{ready ? message : "載入 3D 工作台…"}</p>
        <button
          type="button"
          className="rounded-full bg-[#0b3c46] px-3 py-1.5 text-xs font-semibold text-white"
          onClick={onFallback}
        >
          改用平面模式
        </button>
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
