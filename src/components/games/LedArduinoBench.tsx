"use client";

import { useMemo, useState, type ReactNode } from "react";
import { pairsMatch } from "@/lib/pairs";

const COMPONENT = {
  long: "LED 長腳(+)",
  short: "LED 短腳(−)",
} as const;

const BOARD = {
  d13: "開發板 D13",
  gnd: "開發板 GND",
} as const;

export const CORRECT_LED_PAIRS: [string, string][] = [
  [COMPONENT.long, BOARD.d13],
  [COMPONENT.short, BOARD.gnd],
];

const CORRECT = CORRECT_LED_PAIRS;

type Props = {
  onSolved: (detail: { pairs: [string, string][] }) => void;
  ledOn?: boolean;
  locked?: boolean;
  lockedPairs?: [string, string][];
};

/** Hotspot positions as % of each photo box */
const LED_HOTSPOTS: Record<string, { left: string; top: string; label: string; hint: string }> = {
  // led-product.jpg: long anode left, short cathode right
  [COMPONENT.long]: {
    left: "34%",
    top: "78%",
    label: "長腳 (+)",
    hint: "陽極 · 接高電位",
  },
  [COMPONENT.short]: {
    left: "58%",
    top: "72%",
    label: "短腳 (−)",
    hint: "陰極 · 接 GND",
  },
};

const BOARD_HOTSPOTS: Record<string, { left: string; top: string; label: string; hint: string }> = {
  // arduino-uno-real.jpg (USB 在左): D13 在上方數位排右側；GND 在電源排
  [BOARD.d13]: {
    left: "78%",
    top: "18%",
    label: "D13",
    hint: "數位腳 13",
  },
  [BOARD.gnd]: {
    left: "42%",
    top: "78%",
    label: "GND",
    hint: "接地",
  },
};

export function LedArduinoBench({
  onSolved,
  ledOn = false,
  locked = false,
  lockedPairs,
}: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>(
    lockedPairs || (locked ? CORRECT : []),
  );
  const [message, setMessage] = useState(
    locked ? "接線完成" : "點真實照片上的黃點：先 LED 腳，再開發板腳位。",
  );

  const used = useMemo(() => {
    const s = new Set<string>();
    pairs.forEach(([a, b]) => {
      s.add(a);
      s.add(b);
    });
    return s;
  }, [pairs]);

  function isComponent(id: string) {
    return id === COMPONENT.long || id === COMPONENT.short;
  }

  function pick(id: string) {
    if (locked) return;
    if (used.has(id)) return;
    if (!selected) {
      setSelected(id);
      const short = id.replace("LED ", "").replace("開發板 ", "");
      setMessage(
        isComponent(id)
          ? `已選 ${short}，再點開發板上的腳位`
          : `已選 ${short}，再點 LED 的長腳或短腳`,
      );
      return;
    }
    if (selected === id) {
      setSelected(null);
      setMessage("取消選取。再點黃點開始接線。");
      return;
    }
    const aComp = isComponent(selected);
    const bComp = isComponent(id);
    if (aComp === bComp) {
      setSelected(id);
      setMessage("要一邊選 LED、一邊選開發板。");
      return;
    }
    const ordered: [string, string] = aComp ? [selected, id] : [id, selected];
    const updated = [...pairs, ordered];
    setPairs(updated);
    setSelected(null);

    if (updated.length < CORRECT.length) {
      setMessage(`已接 ${updated.length}/${CORRECT.length} 條，繼續。`);
      return;
    }
    if (pairsMatch(updated, CORRECT)) {
      setMessage("接線正確！");
      onSolved({ pairs: updated });
    } else {
      setMessage("接錯了。長腳(+)→D13，短腳(−)→GND。已清空。");
      setPairs([]);
    }
  }

  function reset() {
    setPairs([]);
    setSelected(null);
    setMessage("點真實照片上的黃點：先 LED 腳，再開發板腳位。");
  }

  const wireLines = pairs.map(([a, b]) => {
    const fromLed = isComponent(a);
    const ledId = fromLed ? a : b;
    const boardId = fromLed ? b : a;
    const led = LED_HOTSPOTS[ledId];
    const board = BOARD_HOTSPOTS[boardId];
    const isAnode =
      [a, b].sort().join("|") ===
      [COMPONENT.long, BOARD.d13].sort().join("|");
    return { led, board, color: isAnode ? "#e53935" : "#111827", key: `${a}-${b}` };
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#eee] bg-[#fafafa] px-4 py-2.5">
        <div>
          <p className="text-sm font-bold text-[#222]">接線練習 · 真實元件照片</p>
          <p className="text-xs text-[#666]">長腳(+)→D13　短腳(−)→GND</p>
        </div>
        {!locked ? (
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#f3f4f6] px-3 py-1 text-xs font-semibold text-[#333] hover:bg-[#e5e7eb]"
          >
            重接
          </button>
        ) : null}
      </div>

      <div className="relative grid gap-3 bg-[#f8fafc] p-3 md:grid-cols-2 md:gap-4 md:p-4">
        {/* SVG wires across both panels */}
        <svg
          className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full md:block"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {wireLines.map((w) => {
            // left panel 0-50%, right 50-100% of grid; approximate midpoints
            const x1 = pct(w.led.left) * 0.48 + 1;
            const y1 = pct(w.led.top) * 0.9 + 5;
            const x2 = 52 + pct(w.board.left) * 0.46;
            const y2 = pct(w.board.top) * 0.9 + 5;
            return (
              <line
                key={w.key}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={w.color}
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.85"
              />
            );
          })}
        </svg>

        {/* LED photo */}
        <PhotoStage
          title="LED"
          subtitle="點長腳／短腳"
          src="/components/led-product.jpg"
          alt="實體紅光 LED"
          lit={ledOn}
        >
          {Object.entries(LED_HOTSPOTS).map(([id, hs]) => (
            <Hotspot
              key={id}
              {...hs}
              active={selected === id}
              used={used.has(id)}
              locked={locked}
              onClick={() => pick(id)}
            />
          ))}
          {/* mobile wire hints */}
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-10 space-y-1 md:hidden">
            {pairs.map(([a, b]) => (
              <p key={`${a}-${b}`} className="rounded bg-black/60 px-2 py-0.5 text-[10px] text-white">
                {a.replace("LED ", "").replace("開發板 ", "")} →{" "}
                {b.replace("LED ", "").replace("開發板 ", "")}
              </p>
            ))}
          </div>
        </PhotoStage>

        {/* Arduino photo */}
        <PhotoStage
          title="Arduino UNO"
          subtitle="點 D13／GND"
          src="/components/arduino-uno-real.jpg"
          alt="實體 Arduino UNO"
        >
          {Object.entries(BOARD_HOTSPOTS).map(([id, hs]) => (
            <Hotspot
              key={id}
              {...hs}
              active={selected === id}
              used={used.has(id)}
              locked={locked}
              onClick={() => pick(id)}
            />
          ))}
        </PhotoStage>
      </div>

      <div className="border-t border-[#eee] bg-white px-4 py-3">
        <p className="text-center text-sm font-medium text-[#222]">{message}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2 text-[11px] text-[#64748b]">
          <span className="rounded-full bg-[#fff7ed] px-2 py-0.5 text-[#9a3412]">
            長腳＝陽極(+)
          </span>
          <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5">短腳＝陰極(−)</span>
          <span className="rounded-full bg-[#ecfeff] px-2 py-0.5 text-[#0e7490]">
            照片可對照手上的零件
          </span>
        </div>
      </div>
    </div>
  );
}

function pct(v: string) {
  return Number.parseFloat(v);
}

function PhotoStage({
  title,
  subtitle,
  src,
  alt,
  lit = false,
  children,
}: {
  title: string;
  subtitle: string;
  src: string;
  alt: string;
  lit?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-xs font-bold text-[#0f172a]">{title}</p>
        <p className="text-[11px] text-[#64748b]">{subtitle}</p>
      </div>
      <div className="relative aspect-square w-full bg-[#f1f5f9]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-contain"
          draggable={false}
        />
        {lit ? (
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,120,40,0.35),transparent_55%)]" />
        ) : null}
        {children}
      </div>
    </div>
  );
}

function Hotspot({
  left,
  top,
  label,
  hint,
  active,
  used,
  locked,
  onClick,
}: {
  left: string;
  top: string;
  label: string;
  hint: string;
  active: boolean;
  used: boolean;
  locked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={`${label} · ${hint}`}
      disabled={locked || used}
      onClick={onClick}
      className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
      style={{ left, top }}
    >
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-md transition ${
          used
            ? "border-slate-400 bg-slate-300"
            : active
              ? "border-amber-700 bg-amber-400 scale-110"
              : "border-amber-800 bg-amber-300 hover:scale-105"
        }`}
      >
        <span className="absolute -bottom-5 whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {label}
        </span>
      </span>
    </button>
  );
}
