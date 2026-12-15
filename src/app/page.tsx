import { listMissions } from "@/lib/missions";
import { IslandMap } from "@/components/three/IslandMap";

export default function HomePage() {
  const missions = listMissions();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <section className="relative overflow-hidden rounded-[2rem] island-card px-6 py-10 sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-8 top-0 h-36 w-36 rounded-full bg-[#7ec8e3]/50 blur-2xl floaty" />
        <div className="pointer-events-none absolute bottom-0 left-8 h-28 w-28 rounded-full bg-[#ff6b4a]/25 blur-2xl floaty floaty-delay" />
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#0b6e6a]">
          Component Workshop
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0b3c46] sm:text-5xl">
          元件工坊
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#0b3c46]/85 sm:text-lg">
          在島上的工作台接好元件與開發板。知識就是規則——接對、標對、調對才通關。
        </p>
      </section>

      <section className="mt-8 space-y-4">
        <div className="flex items-end justify-between gap-3 px-1">
          <h2 className="font-display text-2xl font-bold text-[#0b3c46]">島嶼任務</h2>
          <p className="text-sm text-[#0b3c46]/70">3D 地圖；載入失敗會改平面列表</p>
        </div>
        <IslandMap missions={missions} />
      </section>
    </main>
  );
}
