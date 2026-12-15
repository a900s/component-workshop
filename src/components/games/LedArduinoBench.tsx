"use client";

import { useMemo, useState } from "react";
import { pairsMatch } from "@/lib/pairs";
import { RealisticLed } from "./RealisticLed";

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

type Pt = { x: number; y: number };

/** Click targets in the SVG board viewBox */
const PINS: Record<string, Pt> = {
  // match RealisticLedInline inside translate(40,40)
  [COMPONENT.short]: { x: 92, y: 228 },
  [COMPONENT.long]: { x: 140, y: 250 },
  // match Uno board inside translate(250,48)
  [BOARD.gnd]: { x: 300, y: 71 },
  [BOARD.d13]: { x: 459, y: 248 },
}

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
    locked ? "接線完成" : "先點 LED 的長腳或短腳，再點開發板上的腳位。",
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
          ? `已選 ${id.replace("LED ", "").replace("開發板 ", "")}，請點開發板腳位`
          : `已選 ${id.replace("開發板 ", "")}，請點 LED 長腳或短腳`,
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
    setMessage("先點 LED 的長腳或短腳，再點開發板上的腳位。");
  }

  const highlightLeg =
    selected === COMPONENT.long
      ? "long"
      : selected === COMPONENT.short
        ? "short"
        : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#eee] bg-[#fafafa] px-4 py-2.5">
        <div>
          <p className="text-sm font-bold text-[#222]">接線練習 · LED × 開發板</p>
          <p className="text-xs text-[#666]">長腳接高電位（D13），短腳接 GND</p>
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

      <div className="grid gap-0 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Left: clear LED callout like tutorial docs */}
        <div className="flex flex-col items-center justify-center gap-3 border-b border-[#eee] bg-[#f8fafc] px-3 py-5 lg:border-b-0 lg:border-r">
          <RealisticLed
            on={ledOn}
            color="red"
            highlightLeg={highlightLeg}
            showLabels
          />
          <div className="w-full max-w-[180px] rounded-xl border border-[#ffe0c2] bg-[#fff7ed] px-3 py-2 text-[11px] leading-relaxed text-[#9a3412]">
            <p className="font-bold">怎麼分腳？</p>
            <p>· 長腳＝陽極 (+)</p>
            <p>· 短腳＝陰極 (−)／GND</p>
            <p>· 燈帽平邊也多在陰極側</p>
          </div>
          <img
            src="/components/led-real.jpg"
            alt="實體紅光 LED"
            className="h-24 w-full max-w-[180px] rounded-lg object-cover ring-1 ring-black/5"
          />
        </div>

        {/* Right: interactive wiring diagram */}
        <div className="bg-white p-3 sm:p-4">
          <svg viewBox="0 0 520 320" className="h-auto w-full">
            {/* soft desk */}
            <rect x="0" y="0" width="520" height="320" fill="#ffffff" />
            <rect x="16" y="16" width="488" height="288" rx="16" fill="#f8fafc" stroke="#e5e7eb" />

            {/* LED simplified for wiring hits */}
            <g transform="translate(40,40)">
              <RealisticLedInline on={ledOn} />
              {/* clickable pads under legs */}
              <PinDot
                cx={PINS[COMPONENT.short].x - 40}
                cy={PINS[COMPONENT.short].y - 40}
                active={selected === COMPONENT.short}
                used={used.has(COMPONENT.short)}
                label="短腳"
                onClick={() => pick(COMPONENT.short)}
                locked={locked}
              />
              <PinDot
                cx={PINS[COMPONENT.long].x - 40}
                cy={PINS[COMPONENT.long].y - 40}
                active={selected === COMPONENT.long}
                used={used.has(COMPONENT.long)}
                label="長腳"
                onClick={() => pick(COMPONENT.long)}
                locked={locked}
              />
            </g>

            {/* Arduino board — clean blue illustration */}
            <g transform="translate(250,48)">
              <rect x="0" y="0" width="230" height="220" rx="10" fill="#00979C" stroke="#006d70" strokeWidth="2" />
              <rect x="14" y="16" width="70" height="48" rx="4" fill="#cfd8dc" stroke="#90a4ae" />
              <text x="28" y="45" fill="#37474f" fontSize="11" fontWeight="700">
                USB
              </text>
              <rect x="14" y="80" width="36" height="28" rx="4" fill="#263238" />
              <text x="18" y="98" fill="#eceff1" fontSize="9">
                電源
              </text>
              <rect x="90" y="70" width="70" height="70" rx="4" fill="#212121" />
              <text x="102" y="110" fill="#fafafa" fontSize="12" fontWeight="700">
                UNO
              </text>

              {/* Power header row */}
              <rect x="40" y="14" width="150" height="18" rx="3" fill="#111" />
              <text x="8" y="28" fill="#fff" fontSize="10" fontWeight="700">
                GND
              </text>
              {/* Digital header */}
              <rect x="200" y="40" width="18" height="150" rx="3" fill="#111" />
              <text x="168" y="230" fill="#fff" fontSize="10" fontWeight="700">
                D13
              </text>

              <PinDot
                cx={PINS[BOARD.gnd].x - 250}
                cy={PINS[BOARD.gnd].y - 48}
                active={selected === BOARD.gnd}
                used={used.has(BOARD.gnd)}
                label="GND"
                onClick={() => pick(BOARD.gnd)}
                locked={locked}
              />
              <PinDot
                cx={PINS[BOARD.d13].x - 250}
                cy={PINS[BOARD.d13].y - 48}
                active={selected === BOARD.d13}
                used={used.has(BOARD.d13)}
                label="D13"
                onClick={() => pick(BOARD.d13)}
                locked={locked}
              />
            </g>

            {/* Wires */}
            {pairs.map(([a, b]) => {
              const pa = PINS[a];
              const pb = PINS[b];
              if (!pa || !pb) return null;
              const color =
                normalizePairKey(a, b) ===
                normalizePairKey(COMPONENT.long, BOARD.d13)
                  ? "#e53935"
                  : "#212121";
              return (
                <line
                  key={`${a}-${b}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={color}
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              );
            })}
          </svg>

          <p className="mt-2 text-center text-sm font-medium text-[#333]">{message}</p>
        </div>
      </div>
    </div>
  );
}

function normalizePairKey(a: string, b: string) {
  return [a, b].sort().join("|");
}

function PinDot({
  cx,
  cy,
  active,
  used,
  label,
  onClick,
  locked,
}: {
  cx: number;
  cy: number;
  active: boolean;
  used: boolean;
  label: string;
  onClick: () => void;
  locked: boolean;
}) {
  return (
    <g
      onClick={locked ? undefined : onClick}
      className={locked ? "" : "cursor-pointer"}
      role="button"
    >
      <circle
        cx={cx}
        cy={cy}
        r={active ? 14 : 12}
        fill={used ? "#94a3b8" : active ? "#f59e0b" : "#fff"}
        stroke={active ? "#b45309" : "#0f172a"}
        strokeWidth="2.5"
      />
      <text
        x={cx}
        y={cy + 24}
        textAnchor="middle"
        fill="#0f172a"
        fontSize="11"
        fontWeight="700"
      >
        {label}
      </text>
    </g>
  );
}

/** Compact inline LED for the wiring SVG (no outer labels). */
function RealisticLedInline({ on }: { on: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="inlineLed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={on ? "#ffe0b0" : "#ff8a80"} />
          <stop offset="55%" stopColor={on ? "#ff3d2e" : "#e53935"} />
          <stop offset="100%" stopColor={on ? "#9b0000" : "#8e0000"} />
        </linearGradient>
      </defs>
      <path
        d="M40 100 C40 55 55 28 80 24 C105 28 120 55 120 100 L115 100 C115 100 110 112 80 112 C50 112 45 100 45 100 Z"
        fill="url(#inlineLed)"
        stroke="#555"
        strokeWidth="1.5"
        opacity="0.95"
      />
      <ellipse cx="80" cy="108" rx="38" ry="7" fill={on ? "#b71c1c" : "#6d1b1b"} />
      <path d="M40 95 L40 108 L52 108" fill="none" stroke="#333" strokeWidth="3" />
      <path d="M68 112 L68 200" stroke="#bdbdbd" strokeWidth="6" strokeLinecap="round" />
      <path
        d="M92 112 L92 155 L100 165 L100 210"
        fill="none"
        stroke="#9e9e9e"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* internal frame hint */}
      <path d="M70 90 L70 60 L88 52 L95 72" fill="none" stroke="#7f1d1d" strokeWidth="3" opacity="0.45" />
      {on ? <circle cx="80" cy="70" r="42" fill="rgba(255,120,40,0.18)" /> : null}
    </g>
  );
}
