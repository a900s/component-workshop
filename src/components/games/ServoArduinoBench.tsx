"use client";

import { useMemo, useState } from "react";
import { normalizePair, pairsMatch } from "@/lib/pairs";
import { PhysicalRef } from "./PhysicalRef";

const COMP = {
  orange: "伺服 橘線(訊號)",
  red: "伺服 紅線(+)",
  black: "伺服 黑線(−)",
} as const;

const BOARD = {
  signal: "開發板 D9",
  five: "開發板 5V",
  gnd: "開發板 GND",
} as const;

export const CORRECT_SERVO_PAIRS: [string, string][] = [
  [COMP.orange, BOARD.signal],
  [COMP.red, BOARD.five],
  [COMP.black, BOARD.gnd],
];

const WIRE_COLOR: Record<string, string> = {
  [COMP.orange]: "#f0872a",
  [COMP.red]: "#e23b3b",
  [COMP.black]: "#2b2b2b",
};

type Pt = { x: number; y: number };

const PINS: Record<string, Pt> = {
  [COMP.orange]: { x: 128, y: 248 },
  [COMP.red]: { x: 108, y: 248 },
  [COMP.black]: { x: 88, y: 248 },
  [BOARD.signal]: { x: 348, y: 268 },
  [BOARD.five]: { x: 318, y: 92 },
  [BOARD.gnd]: { x: 292, y: 92 },
};

type Props = {
  targetAngle: number;
  onComplete: (detail: Record<string, unknown>) => void;
};

export function ServoArduinoBench({ targetAngle, onComplete }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [wired, setWired] = useState(false);
  const [angle, setAngle] = useState(0);
  const [ranCode, setRanCode] = useState(false);
  const [message, setMessage] = useState(
    "依線色接線：橘→訊號、紅→5V、黑→GND。點線頭再點開發板腳位。",
  );

  const codeChoices = [
    {
      id: "write90",
      label: `myservo.write(${targetAngle});`,
      hint: "把伺服轉到目標角度",
      angle: targetAngle,
      correct: true,
    },
    {
      id: "write0",
      label: "myservo.write(0);",
      hint: "會轉到 0°，不是目標",
      angle: 0,
      correct: false,
    },
    {
      id: "write180",
      label: "myservo.write(180);",
      hint: "會轉到 180°，不是目標",
      angle: 180,
      correct: false,
    },
    {
      id: "digital",
      label: "digitalWrite(9, HIGH);",
      hint: "這是開關腳位，不是設角度",
      angle: null as number | null,
      correct: false,
    },
  ];

  const used = useMemo(() => {
    const s = new Set<string>();
    pairs.forEach(([a, b]) => {
      s.add(a);
      s.add(b);
    });
    return s;
  }, [pairs]);

  function isComp(id: string) {
    return Object.values(COMP).includes(id as (typeof COMP)[keyof typeof COMP]);
  }

  function pick(id: string) {
    if (wired) return;
    if (used.has(id)) return;
    if (!selected) {
      setSelected(id);
      setMessage(
        isComp(id)
          ? `已選 ${id.replace("伺服 ", "")}，再點開發板腳位`
          : `已選 ${id.replace("開發板 ", "")}，再點伺服線頭`,
      );
      return;
    }
    if (selected === id) {
      setSelected(null);
      setMessage("已取消。再點線頭或腳位。");
      return;
    }
    if (isComp(selected) === isComp(id)) {
      setSelected(id);
      setMessage("一邊選伺服線，一邊選開發板。");
      return;
    }
    const ordered: [string, string] = isComp(selected)
      ? [selected, id]
      : [id, selected];
    const updated = [...pairs, ordered];
    setPairs(updated);
    setSelected(null);

    if (updated.length < CORRECT_SERVO_PAIRS.length) {
      setMessage(`已接 ${updated.length}/3 條線，繼續。`);
      return;
    }
    if (pairsMatch(updated, CORRECT_SERVO_PAIRS)) {
      setWired(true);
      setAngle(0);
      setRanCode(false);
      setMessage(`接線正確！選程式指令讓伺服轉到 ${targetAngle}°。`);
    } else {
      setMessage("接錯了。橘→D9、紅→5V、黑→GND。已清空。");
      setPairs([]);
    }
  }

  function reset() {
    setPairs([]);
    setSelected(null);
    setWired(false);
    setAngle(0);
    setRanCode(false);
    setMessage("依線色接線：橘→訊號、紅→5V、黑→GND。");
  }

  function runCode(choice: (typeof codeChoices)[number]) {
    if (!wired || ranCode) return;
    if (choice.angle !== null) {
      setAngle(choice.angle);
    }
    if (choice.correct) {
      setRanCode(true);
      setMessage(`執行 ${choice.label} → 伺服轉到 ${targetAngle}°。通關！`);
      window.setTimeout(() => {
        onComplete({
          pairs,
          angle: targetAngle,
          wired: true,
          code: choice.label,
        });
      }, 650);
      return;
    }
    setMessage(`${choice.hint}。再選一次正確的 write(${targetAngle})。`);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="overflow-hidden rounded-[1.75rem] bg-[#6eb7c9] shadow-[0_25px_60px_rgba(11,60,70,0.28)] ring-1 ring-white/35">
        <div className="bg-[linear-gradient(180deg,#9fd6e6_0%,#6eb7c9_40%,#4f9e8f_40%,#3d7f72_100%)] px-3 pb-4 pt-4 sm:px-5">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="font-display text-sm font-semibold text-[#0b3c46]">
              工作台 · 伺服 × 開發板
            </p>
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-white/55 px-3 py-1 text-[11px] font-medium text-[#0b3c46]"
            >
              重接
            </button>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#c48a55_0%,#a86f3f_55%,#8b5e3c_100%)] p-3 shadow-inner ring-1 ring-black/10 sm:p-4">
            <svg
              viewBox="0 0 420 300"
              className="mx-auto h-auto w-full max-w-xl"
              role="img"
              aria-label="伺服馬達與 Arduino 接線台"
            >
              <defs>
                <linearGradient id="pcb2" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3da86a" />
                  <stop offset="100%" stopColor="#2a7d4e" />
                </linearGradient>
              </defs>

              <rect x="20" y="40" width="170" height="220" rx="16" fill="#f3e2c4" opacity="0.55" />
              <rect x="220" y="40" width="176" height="220" rx="16" fill="#d9f0e2" opacity="0.45" />

              {/* Servo body */}
              <g>
                <text x="105" y="60" textAnchor="middle" fill="#5a3a22" fontSize="13" fontWeight="700">
                  伺服馬達
                </text>
                <rect x="58" y="78" width="94" height="110" rx="8" fill="#2b6cb0" stroke="#1d4f88" strokeWidth="2" />
                <rect x="68" y="88" width="74" height="18" rx="3" fill="#eef3f8" />
                <circle cx="105" cy="145" r="22" fill="#1a1a1a" />
                <g
                  style={{
                    transformOrigin: "105px 145px",
                    transform: `rotate(${angle - 90}deg)`,
                    transition: "transform 280ms cubic-bezier(0.22,1,0.36,1)",
                  }}
                >
                  <rect x="105" y="139" width="48" height="12" rx="3" fill="#f5f5f5" />
                  <circle cx="105" cy="145" r="5" fill="#888" />
                </g>
                {/* wire stubs */}
                <rect x="84" y="188" width="6" height="48" fill="#2b2b2b" />
                <rect x="104" y="188" width="6" height="48" fill="#e23b3b" />
                <rect x="124" y="188" width="6" height="48" fill="#f0872a" />
                <text x="78" y="250" fill="#5a3a22" fontSize="9">
                  黑
                </text>
                <text x="100" y="250" fill="#5a3a22" fontSize="9">
                  紅
                </text>
                <text x="120" y="250" fill="#5a3a22" fontSize="9">
                  橘
                </text>
              </g>

              {/* Arduino */}
              <g>
                <text x="308" y="60" textAnchor="middle" fill="#1d4d38" fontSize="13" fontWeight="700">
                  開發板 Arduino
                </text>
                <rect x="236" y="72" width="148" height="190" rx="10" fill="url(#pcb2)" stroke="#1f5c3a" strokeWidth="2" />
                <rect x="278" y="130" width="58" height="42" rx="3" fill="#171717" />
                <text x="307" y="155" textAnchor="middle" fill="#7dffa3" fontSize="9" fontFamily="monospace">
                  UNO
                </text>
                <text x="292" y="108" textAnchor="middle" fill="#e9fff2" fontSize="9">
                  GND
                </text>
                <text x="318" y="108" textAnchor="middle" fill="#e9fff2" fontSize="9">
                  5V
                </text>
                <text x="348" y="286" textAnchor="middle" fill="#e9fff2" fontSize="9">
                  D9
                </text>
              </g>

              {pairs.map(([a, b]) => {
                const p0 = PINS[a];
                const p1 = PINS[b];
                if (!p0 || !p1) return null;
                const midX = (p0.x + p1.x) / 2;
                const path = `M ${p0.x} ${p0.y} C ${midX} ${p0.y - 36}, ${midX} ${p1.y - 28}, ${p1.x} ${p1.y}`;
                return (
                  <path
                    key={`${a}-${b}`}
                    d={path}
                    fill="none"
                    stroke={WIRE_COLOR[a] || "#333"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="wire-pop"
                  />
                );
              })}

              {(Object.values(COMP) as string[]).map((id) => (
                <PinHit
                  key={id}
                  cx={PINS[id].x}
                  cy={PINS[id].y}
                  color={WIRE_COLOR[id]}
                  active={selected === id}
                  used={used.has(id)}
                  disabled={wired}
                  onClick={() => pick(id)}
                />
              ))}
              {(Object.values(BOARD) as string[]).map((id) => (
                <PinHit
                  key={id}
                  cx={PINS[id].x}
                  cy={PINS[id].y}
                  color="#fff8e8"
                  active={selected === id}
                  used={used.has(id)}
                  disabled={wired}
                  onClick={() => pick(id)}
                />
              ))}
            </svg>
          </div>

          <p className="mt-3 text-center text-sm font-medium text-[#0b3c46]">
            {message}
          </p>

          {wired ? (
            <div className="mt-3 rounded-2xl bg-[#0b3c46] p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7dffa3]">
                  程式控制
                </p>
                <p className="text-xs text-white/70">
                  目前角度 {angle}° · 目標 {targetAngle}°
                </p>
              </div>
              <p className="mb-3 text-sm text-white/85">
                真實控制是下指令，不是手拉角度。選會轉到{" "}
                <span className="font-semibold text-[#f6e2b3]">
                  {targetAngle}°
                </span>{" "}
                的那一行：
              </p>
              <div className="grid gap-2">
                {codeChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={ranCode}
                    onClick={() => runCode(choice)}
                    className="rounded-xl bg-[#122f36] px-3 py-3 text-left font-mono text-sm text-[#7dffa3] ring-1 ring-white/10 transition hover:bg-[#1a3d46] disabled:opacity-50"
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <PhysicalRef
        src="/components/servo-product.jpg"
        title="常見 SG90 伺服"
        captions={[
          "橘線＝訊號（接數位腳，常用 D9）",
          "紅線＝正電 5V",
          "黑／棕線＝GND",
          "角度用程式：myservo.write(度)",
        ]}
      />
    </div>
  );
}

function PinHit({
  cx,
  cy,
  color,
  active,
  used,
  disabled,
  onClick,
}: {
  cx: number;
  cy: number;
  color: string;
  active: boolean;
  used: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <g
      onClick={disabled || used ? undefined : onClick}
      className={disabled || used ? "opacity-50" : "cursor-pointer"}
      role="button"
    >
      <circle
        cx={cx}
        cy={cy}
        r={active ? 15 : 12}
        fill={active ? "#ff6b4a" : color}
        stroke="#0b3c46"
        strokeWidth={active ? 3 : 2}
      />
      <circle cx={cx} cy={cy} r={3.5} fill="#222" />
    </g>
  );
}
