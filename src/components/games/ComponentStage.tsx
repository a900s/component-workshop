"use client";

import { RealisticLed } from "./RealisticLed";
import { ArduinoBoard } from "./ArduinoBoard";

export type StageKind =
  | "led"
  | "servo"
  | "matrix"
  | "rgb"
  | "button"
  | "buzzer"
  | "ultrasonic"
  | "ldr";

export type StageState = {
  powered?: boolean;
  angle?: number;
  rgb?: { r: boolean; g: boolean; b: boolean };
  pressed?: boolean;
  buzzing?: boolean;
  matrixOn?: boolean;
  sonarPing?: boolean;
  lightLevel?: number;
};

type Props = {
  kind: StageKind;
  state: StageState;
  label?: string;
};

export function ComponentStage({ kind, state, label }: Props) {
  return (
    <div className="mb-5 overflow-hidden rounded-[1.75rem] bg-white/70 p-5 shadow-sm ring-1 ring-black/5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0b6e6a]">
          元件動畫區
        </p>
        {label ? <p className="text-xs text-[#0b3c46]/65">{label}</p> : null}
      </div>
      <div className="flex min-h-[160px] items-center justify-center rounded-2xl bg-[linear-gradient(180deg,#9fd6e6_0%,#6eb7c9_45%,#4f9e8f_45%,#3d7f72_100%)] p-4">
        {kind === "led" && (
          <div className="flex flex-wrap items-end justify-center gap-6">
            <RealisticLed on={Boolean(state.powered)} />
            <ArduinoBoard
              compact
              highlightPins={state.powered ? ["D13", "GND"] : []}
            />
          </div>
        )}
        {kind === "servo" && <ServoVisual angle={state.angle ?? 0} />}
        {kind === "matrix" && <MatrixVisual on={Boolean(state.matrixOn)} />}
        {kind === "rgb" && (
          <RgbVisual rgb={state.rgb || { r: false, g: false, b: false }} />
        )}
        {kind === "button" && (
          <ButtonLoadVisual
            pressed={Boolean(state.pressed)}
            lit={Boolean(state.powered)}
          />
        )}
        {kind === "buzzer" && <BuzzerVisual buzzing={Boolean(state.buzzing)} />}
        {kind === "ultrasonic" && (
          <UltrasonicVisual ping={Boolean(state.sonarPing)} />
        )}
        {kind === "ldr" && (
          <LdrVisual
            level={state.lightLevel ?? 50}
            powered={Boolean(state.powered)}
          />
        )}
      </div>
    </div>
  );
}

function ServoVisual({ angle }: { angle: number }) {
  return (
    <div className="relative flex flex-col items-center">
      <div className="relative h-28 w-28 rounded-2xl bg-[#2b6cb0] shadow-island">
        <div className="absolute inset-x-4 top-3 h-4 rounded bg-white/80" />
        <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-800" />
        <div
          className="servo-arm absolute left-1/2 top-1/2 h-2.5 w-14 origin-left rounded-full bg-zinc-100"
          style={{ transform: `rotate(${angle - 90}deg)` }}
        />
      </div>
      <p className="mt-3 text-sm text-sea-50">角度 {angle}°</p>
    </div>
  );
}

function MatrixVisual({ on }: { on: boolean }) {
  const cells = Array.from({ length: 64 }, (_, i) => i);
  return (
    <div className="flex flex-col items-center">
      <div
        className={`grid grid-cols-8 gap-1 rounded-xl bg-zinc-900 p-2 ${
          on ? "matrix-live" : ""
        }`}
      >
        {cells.map((i) => (
          <span
            key={i}
            className={`h-2.5 w-2.5 rounded-sm ${
              on ? "matrix-dot" : "bg-zinc-700"
            }`}
            style={on ? { animationDelay: `${(i % 8) * 60 + Math.floor(i / 8) * 20}ms` } : undefined}
          />
        ))}
      </div>
      <p className="mt-3 text-sm text-sea-50">
        {on ? "點矩陣運行中" : "等待腳位正確…"}
      </p>
    </div>
  );
}

function RgbVisual({ rgb }: { rgb: { r: boolean; g: boolean; b: boolean } }) {
  const color = `rgb(${rgb.r ? 255 : 30}, ${rgb.g ? 210 : 30}, ${rgb.b ? 255 : 30})`;
  const any = rgb.r || rgb.g || rgb.b;
  return (
    <div className="flex flex-col items-center">
      <div
        className={`h-20 w-20 rounded-full transition-all duration-400 ${
          any ? "rgb-glow" : "bg-zinc-700"
        }`}
        style={
          any
            ? { background: color, boxShadow: `0 0 36px ${color}` }
            : undefined
        }
      />
      <p className="mt-3 text-sm text-sea-50">
        R{rgb.r ? "●" : "○"} G{rgb.g ? "●" : "○"} B{rgb.b ? "●" : "○"}
      </p>
    </div>
  );
}

function ButtonLoadVisual({
  pressed,
  lit,
}: {
  pressed: boolean;
  lit: boolean;
}) {
  return (
    <div className="flex items-center gap-8">
      <div className="flex flex-col items-center">
        <div
          className={`h-14 w-14 rounded-full border-4 border-zinc-500 transition ${
            pressed ? "translate-y-1 bg-reef-400" : "bg-zinc-300"
          }`}
        />
        <p className="mt-2 text-xs text-sea-100">按鈕</p>
      </div>
      <div className="flex flex-col items-center">
        <div
          className={`h-12 w-12 rounded-[40%] transition-all duration-300 ${
            lit ? "led-on" : "led-off"
          }`}
        />
        <p className="mt-2 text-xs text-sea-100">負載燈</p>
      </div>
    </div>
  );
}

function BuzzerVisual({ buzzing }: { buzzing: boolean }) {
  return (
    <div className="relative flex flex-col items-center">
      {buzzing ? (
        <>
          <span className="buzz-ring" />
          <span className="buzz-ring buzz-ring-delay" />
        </>
      ) : null}
      <div
        className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-8 border-zinc-600 bg-zinc-900 ${
          buzzing ? "buzzer-shake" : ""
        }`}
      >
        <div className="h-10 w-10 rounded-full bg-zinc-700" />
      </div>
      <p className="mt-3 text-sm text-sea-50">
        {buzzing ? "鳴叫中…" : "靜音"}
      </p>
    </div>
  );
}

function UltrasonicVisual({ ping }: { ping: boolean }) {
  return (
    <div className="relative flex flex-col items-center">
      <div className="flex gap-3">
        <div className="h-14 w-14 rounded-full border-4 border-zinc-400 bg-zinc-800" />
        <div className="h-14 w-14 rounded-full border-4 border-zinc-400 bg-zinc-800" />
      </div>
      {ping ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="sonar-ring" />
          <span className="sonar-ring sonar-ring-delay" />
        </div>
      ) : null}
      <p className="mt-8 text-sm text-sea-50">
        {ping ? "超音波探測中" : "待機"}
      </p>
    </div>
  );
}

function LdrVisual({
  level,
  powered,
}: {
  level: number;
  powered: boolean;
}) {
  const glow = powered ? Math.max(0.15, level / 100) : 0.08;
  return (
    <div className="flex flex-col items-center">
      <div
        className="ldr-disc h-20 w-20 rounded-full border-4 border-amber-700/80 transition-all duration-300"
        style={{
          background: `radial-gradient(circle, rgba(255,220,120,${glow}) 0%, #4a3728 70%)`,
          boxShadow: powered
            ? `0 0 ${12 + level / 4}px rgba(255,200,80,${glow})`
            : "none",
        }}
      />
      <p className="mt-3 text-sm text-sea-50">
        {powered ? `光量 ${level}` : "未供電"}
      </p>
    </div>
  );
}

export function missionKind(missionId: string): StageKind {
  if (missionId.includes("led") && !missionId.includes("rgb")) return "led";
  if (missionId.includes("servo")) return "servo";
  if (missionId.includes("matrix")) return "matrix";
  if (missionId.includes("rgb")) return "rgb";
  if (missionId.includes("button")) return "button";
  if (missionId.includes("buzzer")) return "buzzer";
  if (missionId.includes("ultrasonic")) return "ultrasonic";
  if (missionId.includes("ldr")) return "ldr";
  return "led";
}
