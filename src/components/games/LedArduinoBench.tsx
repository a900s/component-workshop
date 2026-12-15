"use client";

import { useMemo, useState } from "react";
import { normalizePair, pairsMatch } from "@/lib/pairs";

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
  /** After clear wiring: show final wires, no more clicks */
  locked?: boolean;
  lockedPairs?: [string, string][];
};

type Pt = { x: number; y: number };

const PINS: Record<string, Pt> = {
  [COMPONENT.long]: { x: 118, y: 248 },
  [COMPONENT.short]: { x: 82, y: 228 },
  [BOARD.d13]: { x: 348, y: 268 },
  [BOARD.gnd]: { x: 292, y: 92 },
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
    locked ? "接線完成" : "點 LED 的腳，再點開發板上的腳位。",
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
      setMessage(
        isComponent(id)
          ? `已選 ${id}，請點開發板上的腳位`
          : `已選 ${id}，請點 LED 的長腳或短腳`,
      );
      return;
    }
    if (selected === id) {
      setSelected(null);
      setMessage("取消選取。再點一次開始接線。");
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
    setMessage("點 LED 的腳，再點開發板上的腳位。");
  }

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-[#6eb7c9] shadow-[0_25px_60px_rgba(11,60,70,0.35)] ring-1 ring-white/30">
      <div className="relative bg-[linear-gradient(180deg,#9fd6e6_0%,#6eb7c9_42%,#4f9e8f_42%,#3d7f72_100%)] px-3 pb-3 pt-4 sm:px-5">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="font-display text-sm font-semibold text-[#0b3c46]/90">
            工作台 · LED × 開發板
          </p>
          {!locked ? (
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-white/50 px-3 py-1 text-[11px] font-medium text-[#0b3c46] hover:bg-white/80"
            >
              重接
            </button>
          ) : (
            <span className="rounded-full bg-[#ff6b4a]/20 px-3 py-1 text-[11px] font-semibold text-[#0b3c46]">
              {ledOn ? "亮燈中" : "關燈"}
            </span>
          )}
        </div>

        {/* Wooden desk */}
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#c48a55_0%,#a86f3f_55%,#8b5e3c_100%)] p-3 shadow-inner ring-1 ring-black/10 sm:p-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-white/10" />
          <svg
            viewBox="0 0 420 300"
            className="mx-auto h-auto w-full max-w-xl"
            role="img"
            aria-label="LED 與 Arduino 接線台"
          >
            <defs>
              <radialGradient id="dome" cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor={ledOn ? "#fff6c8" : "#ffc9c9"} />
                <stop offset="50%" stopColor={ledOn ? "#ff7a3a" : "#e25555"} />
                <stop offset="100%" stopColor={ledOn ? "#b10f0f" : "#7a2020"} />
              </radialGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="5" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3da86a" />
                <stop offset="100%" stopColor="#2a7d4e" />
              </linearGradient>
            </defs>

            {/* Soft pad under parts */}
            <rect x="24" y="36" width="160" height="230" rx="18" fill="#f3e2c4" opacity="0.55" />
            <rect x="220" y="36" width="176" height="230" rx="18" fill="#d9f0e2" opacity="0.45" />

            {/* === LED === */}
            <g>
              <text x="104" y="58" textAnchor="middle" fill="#5a3a22" fontSize="13" fontWeight="700">
                LED
              </text>
              {ledOn ? (
                <circle cx="100" cy="110" r="48" fill="rgba(255,140,40,0.28)" filter="url(#glow)" />
              ) : null}
              <ellipse
                cx="100"
                cy="112"
                rx="34"
                ry="40"
                fill="url(#dome)"
                stroke={ledOn ? "#ffd9a0" : "#9a3a3a"}
                strokeWidth="2"
                filter={ledOn ? "url(#glow)" : undefined}
              />
              <ellipse cx="100" cy="142" rx="36" ry="9" fill={ledOn ? "#c43b2a" : "#5c2222"} />
              {/* legs */}
              <rect x="112" y="148" width="6" height="88" rx="1" fill="#e8e8e8" stroke="#999" />
              <rect x="82" y="148" width="6" height="62" rx="1" fill="#bdbdbd" stroke="#777" />
              <text x="128" y="210" fill="#5a3a22" fontSize="10">
                長腳(+)
              </text>
              <text x="48" y="190" fill="#5a3a22" fontSize="10">
                短腳(−)
              </text>
            </g>

            {/* === Arduino === */}
            <g>
              <text x="308" y="58" textAnchor="middle" fill="#1d4d38" fontSize="13" fontWeight="700">
                開發板 Arduino
              </text>
              <rect x="236" y="72" width="148" height="190" rx="10" fill="url(#pcb)" stroke="#1f5c3a" strokeWidth="2" />
              <circle cx="250" cy="88" r="4" fill="#ddd" />
              <circle cx="370" cy="88" r="4" fill="#ddd" />
              <circle cx="250" cy="246" r="4" fill="#ddd" />
              <circle cx="370" cy="246" r="4" fill="#ddd" />
              <rect x="228" y="140" width="14" height="28" rx="2" fill="#c5c9ce" />
              <rect x="278" y="130" width="58" height="42" rx="3" fill="#171717" />
              <text x="307" y="155" textAnchor="middle" fill="#7dffa3" fontSize="9" fontFamily="monospace">
                UNO
              </text>
              {/* header labels */}
              <text x="292" y="108" textAnchor="middle" fill="#e9fff2" fontSize="9">
                GND
              </text>
              <text x="348" y="286" textAnchor="middle" fill="#e9fff2" fontSize="9">
                D13
              </text>
            </g>

            {/* Wires */}
            {pairs.map(([a, b]) => {
              const p0 = PINS[a];
              const p1 = PINS[b];
              if (!p0 || !p1) return null;
              const midX = (p0.x + p1.x) / 2;
              const path = `M ${p0.x} ${p0.y} C ${midX} ${p0.y - 30}, ${midX} ${p1.y - 30}, ${p1.x} ${p1.y}`;
              const color = a.includes("長") ? "#ff6b4a" : "#2a6fd6";
              return (
                <path
                  key={`${a}-${b}`}
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="wire-pop"
                />
              );
            })}

            {/* Clickable pin hit areas */}
            <PinHit
              cx={PINS[COMPONENT.long].x}
              cy={PINS[COMPONENT.long].y}
              label="長"
              active={selected === COMPONENT.long}
              used={used.has(COMPONENT.long)}
              onClick={() => pick(COMPONENT.long)}
            />
            <PinHit
              cx={PINS[COMPONENT.short].x}
              cy={PINS[COMPONENT.short].y}
              label="短"
              active={selected === COMPONENT.short}
              used={used.has(COMPONENT.short)}
              onClick={() => pick(COMPONENT.short)}
            />
            <PinHit
              cx={PINS[BOARD.d13].x}
              cy={PINS[BOARD.d13].y}
              label="D13"
              active={selected === BOARD.d13}
              used={used.has(BOARD.d13)}
              onClick={() => pick(BOARD.d13)}
            />
            <PinHit
              cx={PINS[BOARD.gnd].x}
              cy={PINS[BOARD.gnd].y}
              label="GND"
              active={selected === BOARD.gnd}
              used={used.has(BOARD.gnd)}
              onClick={() => pick(BOARD.gnd)}
            />
          </svg>
        </div>

        <p className="mt-3 text-center text-sm font-medium text-[#0b3c46]">
          {message}
        </p>
        {pairs.length > 0 && (
          <ul className="mt-2 flex flex-wrap justify-center gap-2 text-[11px] text-[#0b3c46]/85">
            {pairs.map(([a, b]) => (
              <li
                key={`${a}-${b}`}
                className="rounded-full bg-white/55 px-3 py-1"
              >
                {a.replace("LED ", "").replace("開發板 ", "")} →{" "}
                {b.replace("LED ", "").replace("開發板 ", "")}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function PinHit({
  cx,
  cy,
  label,
  active,
  used,
  onClick,
}: {
  cx: number;
  cy: number;
  label: string;
  active: boolean;
  used: boolean;
  onClick: () => void;
}) {
  return (
    <g
      onClick={used ? undefined : onClick}
      className={used ? "opacity-45" : "cursor-pointer"}
      role="button"
      tabIndex={0}
    >
      <circle
        cx={cx}
        cy={cy}
        r={active ? 16 : 13}
        fill={active ? "#ff6b4a" : used ? "#f0c98a" : "#fff8e8"}
        stroke={active ? "#fff" : "#0b3c46"}
        strokeWidth={active ? 3 : 2}
      />
      <circle cx={cx} cy={cy} r={4} fill="#333" />
      <title>{label}</title>
    </g>
  );
}
