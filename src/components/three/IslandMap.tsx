"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Mission } from "@/lib/types";

type Props = {
  missions: Mission[];
};

export function IslandMap({ missions }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState("拖曳旋轉 · 點橘色登島點");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    const missionById = new Map(missions.map((m) => [m.id, m]));

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#7ec8e3");
      const camera = new THREE.PerspectiveCamera(
        42,
        host.clientWidth / Math.max(host.clientHeight, 1),
        0.1,
        100,
      );
      camera.position.set(0, 11, 13.5);
      camera.lookAt(0, 0.35, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xb8e0f0, 0x3d6b4f, 0.85));
      const sun = new THREE.DirectionalLight(0xfff2d6, 1.25);
      sun.position.set(6, 10, 4);
      sun.castShadow = true;
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xa8d8ff, 0.35);
      fill.position.set(-5, 4, -3);
      scene.add(fill);

      const pads: THREE.Object3D[] = [];
      const root = new THREE.Group();
      scene.add(root);

      const loader = new GLTFLoader();
      loader.load(
        `/models/island-map.glb?v=2`,
        (gltf) => {
          if (disposed) return;
          root.add(gltf.scene);
          gltf.scene.traverse((obj) => {
            const id = obj.userData?.mission_id as string | undefined;
            if (
              obj.name.startsWith("Pad_") ||
              obj.name.startsWith("Hotspot_") ||
              obj.name.startsWith("Icon_") ||
              id
            ) {
              pads.push(obj);
            }
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          setHint("拖曳旋轉 · 點橘色登島點進關");
        },
        undefined,
        () => {
          if (!disposed) setFailed(true);
        },
      );

      let dragging = false;
      let lastX = 0;
      const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        host.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        root.rotation.y += dx * 0.005;
      };
      const onUp = (e: PointerEvent) => {
        dragging = false;
        try {
          host.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      };
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const onClick = (e: MouseEvent) => {
        const rect = renderer!.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pads, true);
        if (!hits.length) return;
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj) {
          const id =
            (obj.userData?.mission_id as string | undefined) ||
            (obj.name.startsWith("Pad_")
              ? obj.name.slice(4)
              : obj.name.startsWith("Hotspot_")
                ? obj.name.slice(8)
                : "");
          if (id && missionById.has(id)) {
            window.location.href = `/mission/${id}`;
            return;
          }
          obj = obj.parent;
        }
      };

      host.addEventListener("pointerdown", onDown);
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerup", onUp);
      renderer.domElement.addEventListener("click", onClick);

      const animate = () => {
        frame = requestAnimationFrame(animate);
        if (!dragging) root.rotation.y += 0.0015;
        renderer!.render(scene, camera);
      };
      animate();

      const onResize = () => {
        if (!renderer || !host) return;
        camera.aspect = host.clientWidth / Math.max(host.clientHeight, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(host.clientWidth, host.clientHeight);
      };
      window.addEventListener("resize", onResize);

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        host.removeEventListener("pointerdown", onDown);
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerup", onUp);
        renderer?.domElement.removeEventListener("click", onClick);
        renderer?.dispose();
        if (renderer?.domElement.parentElement === host) {
          host.removeChild(renderer.domElement);
        }
      };
    } catch {
      setFailed(true);
      return;
    }
  }, [missions]);

  if (failed) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {missions.map((mission) => (
          <Link
            key={mission.id}
            href={`/mission/${mission.id}`}
            className="rounded-[1.4rem] bg-[#f6e2b3] p-4 text-[#0b3c46] shadow"
          >
            <p className="text-xs font-bold text-[#ff6b4a]">任務 {mission.order}</p>
            <h3 className="mt-1 font-display text-lg font-bold">{mission.component}</h3>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[1.6rem] bg-[#0b6e6a]">
      <div ref={hostRef} className="h-[420px] w-full sm:h-[520px]" />
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-sm text-white/85">
        {hint}
      </p>
    </div>
  );
}
