"use client";

import { useEffect, useRef, useState } from "react";
import type { Mission } from "@/lib/types";
import { componentTitleFor, splitWireSides } from "@/lib/wire-sides";
import {
  ComponentStage,
  missionKind,
  type StageState,
} from "./ComponentStage";
import { WirePairsPanel } from "./WirePairsPanel";
import { PinLabelGame } from "./PinLabelGame";
import { CORRECT_LED_PAIRS, LedArduinoBench } from "./LedArduinoBench";
import { ServoArduinoBench } from "./ServoArduinoBench";
import { PhysicalRef } from "./PhysicalRef";
import { LedBench3D } from "@/components/three/LedBench3D";

type Props = {
  mission: Mission;
  onComplete: (detail: Record<string, unknown>) => void;
};

export function MissionPlayground({ mission, onComplete }: Props) {
  const play = mission.play;
  const kind = missionKind(mission.id);
  const compTitle = componentTitleFor(mission.id, mission.component);

  if (play.type === "label_pins") {
    return (
      <LabelPinsWithAnim
        kind={kind}
        pins={play.pins}
        roles={play.roles}
        onComplete={onComplete}
      />
    );
  }

  if (play.type === "drag_wire") {
    const sides = splitWireSides(play.correctPairs);
    if (kind === "led") {
      return (
        <LedWireGame
          {...sides}
          correctPairs={play.correctPairs}
          onComplete={onComplete}
        />
      );
    }
    if (kind === "buzzer") {
      return (
        <BuzzerWireGame
          {...sides}
          componentTitle={compTitle}
          correctPairs={play.correctPairs}
          onComplete={onComplete}
        />
      );
    }
    if (kind === "ldr") {
      return (
        <LdrWireGame
          {...sides}
          componentTitle={compTitle}
          correctPairs={play.correctPairs}
          onComplete={onComplete}
        />
      );
    }
    return (
      <>
        <ComponentStage kind={kind} state={{}} />
        <WirePairsPanel
          componentPins={sides.componentPins}
          boardPins={sides.boardPins}
          componentTitle={compTitle}
          boardTitle="開發板 Arduino"
          correctPairs={play.correctPairs}
          onSolved={(detail) => onComplete(detail)}
        />
      </>
    );
  }

  if (play.type === "wire_then_angle") {
    return (
      <ServoArduinoBench
        targetAngle={play.targetAngle}
        onComplete={onComplete}
      />
    );
  }

  if (play.type === "wire_and_mix") {
    return (
      <WireAndMix
        wirePairs={play.wirePairs}
        mixRule={play.mixRule}
        targetColor={play.targetColor}
        componentTitle={compTitle}
        onComplete={onComplete}
      />
    );
  }

  if (play.type === "wire_and_toggle") {
    return (
      <WireAndToggle
        wirePairs={play.wirePairs}
        componentTitle={compTitle}
        onComplete={onComplete}
      />
    );
  }

  return <p className="text-[#0b3c46]">此關模板尚未實作。</p>;
}

function LedWireGame({
  correctPairs,
  onComplete,
}: {
  componentPins: string[];
  boardPins: string[];
  correctPairs: [string, string][];
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [wired, setWired] = useState(false);
  const [powered, setPowered] = useState(false);
  const [seenOn, setSeenOn] = useState(false);
  const [seenOff, setSeenOff] = useState(false);
  const [message, setMessage] = useState("接好後，試亮燈與關燈。");
  const [use3d, setUse3d] = useState(true);

  useEffect(() => {
    if (powered) setSeenOn(true);
    if (wired && !powered && seenOn) setSeenOff(true);
  }, [powered, wired, seenOn]);

  function finish() {
    if (!(seenOn && seenOff)) {
      setMessage("請先亮燈一次、再關燈一次。");
      return;
    }
    onComplete({ pairs: correctPairs, poweredDemo: true });
  }

  const refPanel = (
    <PhysicalRef
      src="/components/led-product.jpg"
      title="常見 LED"
      captions={["長腳＝陽極(+)", "短腳＝陰極(−)／GND", "實務常加限流電阻"]}
    />
  );

  // Prefer Blender/Three.js bench; flat SVG only if 3D fails or user opts out.
  if (use3d) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-4">
          <LedBench3D
            locked={wired}
            ledOn={powered}
            onFallback={() => setUse3d(false)}
            onSolved={() => {
              setWired(true);
              setPowered(true);
              setMessage("接線完成！試著亮燈／關燈。");
            }}
          />
          {wired ? (
            <div className="rounded-2xl bg-white/70 p-4 text-center shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPowered(true)}
                  className="rounded-full bg-[#ff6b4a] px-6 py-2.5 text-sm font-bold text-white shadow-md"
                >
                  亮燈
                </button>
                <button
                  type="button"
                  onClick={() => setPowered(false)}
                  className="rounded-full bg-[#0b3c46] px-6 py-2.5 text-sm font-bold text-white shadow-md"
                >
                  關燈
                </button>
                <button
                  type="button"
                  onClick={finish}
                  className="rounded-full bg-[#f6e2b3] px-6 py-2.5 text-sm font-bold text-[#0b3c46] shadow-md"
                >
                  確認通關
                </button>
              </div>
              <p className="mt-3 text-sm font-medium text-[#0b3c46]">{message}</p>
            </div>
          ) : null}
        </div>
        {refPanel}
      </div>
    );
  }

  if (!wired) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
        <LedArduinoBench
          ledOn={false}
          onSolved={() => {
            setWired(true);
            setPowered(true);
            setMessage("接線完成！試著亮燈／關燈。");
          }}
        />
        {refPanel}
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="space-y-4">
        <LedArduinoBench
          ledOn={powered}
          locked
          lockedPairs={CORRECT_LED_PAIRS}
          onSolved={() => undefined}
        />
        <div className="rounded-2xl bg-white/70 p-4 text-center shadow-sm ring-1 ring-black/5">
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setPowered(true)}
              className="rounded-full bg-[#ff6b4a] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              亮燈
            </button>
            <button
              type="button"
              onClick={() => setPowered(false)}
              className="rounded-full bg-[#0b3c46] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              關燈
            </button>
            <button
              type="button"
              onClick={finish}
              className="rounded-full bg-[#f6e2b3] px-6 py-2.5 text-sm font-bold text-[#0b3c46] shadow-md"
            >
              確認通關
            </button>
          </div>
          <p className="mt-3 text-sm font-medium text-[#0b3c46]">{message}</p>
        </div>
      </div>
      {refPanel}
    </div>
  );
}

function BuzzerWireGame({
  componentPins,
  boardPins,
  componentTitle,
  correctPairs,
  onComplete,
}: {
  componentPins: string[];
  boardPins: string[];
  componentTitle: string;
  correctPairs: [string, string][];
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [wired, setWired] = useState(false);
  const [buzzing, setBuzzing] = useState(false);
  const [didBuzz, setDidBuzz] = useState(false);
  const stopTimer = useRef<number | null>(null);

  function beep(ms = 700) {
    setBuzzing(true);
    setDidBuzz(true);
    playBeep(ms);
    if (stopTimer.current) window.clearTimeout(stopTimer.current);
    stopTimer.current = window.setTimeout(() => setBuzzing(false), ms);
  }

  return (
    <div className="space-y-4">
      <ComponentStage
        kind="buzzer"
        state={{ buzzing: wired && buzzing }}
        label={wired ? "點擊鳴叫" : "蜂鳴器 → 開發板"}
      />
      {!wired ? (
        <WirePairsPanel
          componentPins={componentPins}
          boardPins={boardPins}
          componentTitle={componentTitle}
          boardTitle="開發板 Arduino"
          correctPairs={correctPairs}
          onSolved={() => {
            setWired(true);
            beep(900);
          }}
        />
      ) : (
        <div className="rounded-2xl bg-white/75 p-4 text-center">
          <button
            type="button"
            onClick={() => beep(800)}
            className="rounded-full bg-[#f6e2b3] px-6 py-3 text-sm font-bold text-[#0b3c46]"
          >
            鳴叫
          </button>
          <button
            type="button"
            disabled={!didBuzz}
            onClick={() => onComplete({ buzzed: true })}
            className="ml-3 rounded-full bg-[#ff6b4a] px-6 py-3 text-sm font-bold text-white disabled:opacity-40"
          >
            確認通關
          </button>
        </div>
      )}
    </div>
  );
}

function LdrWireGame({
  componentPins,
  boardPins,
  componentTitle,
  correctPairs,
  onComplete,
}: {
  componentPins: string[];
  boardPins: string[];
  componentTitle: string;
  correctPairs: [string, string][];
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [wired, setWired] = useState(false);
  const [level, setLevel] = useState(55);

  return (
    <div className="space-y-4">
      <ComponentStage
        kind="ldr"
        state={{ powered: wired, lightLevel: level }}
        label="光敏電阻 → 開發板類比腳"
      />
      {!wired ? (
        <WirePairsPanel
          componentPins={componentPins}
          boardPins={boardPins}
          componentTitle={componentTitle}
          boardTitle="開發板 Arduino"
          correctPairs={correctPairs}
          onSolved={() => setWired(true)}
        />
      ) : (
        <div className="rounded-2xl bg-white/75 p-4">
          <label className="block text-sm text-[#0b3c46]">
            環境光量：{level}
            <input
              type="range"
              min={0}
              max={100}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </label>
          <button
            type="button"
            onClick={() => onComplete({ lightLevel: level })}
            className="mt-4 rounded-full bg-[#ff6b4a] px-5 py-2.5 text-sm font-semibold text-white"
          >
            確認通關
          </button>
        </div>
      )}
    </div>
  );
}

function LabelPinsWithAnim({
  kind,
  pins,
  roles,
  onComplete,
}: {
  kind: ReturnType<typeof missionKind>;
  pins: string[];
  roles: Record<string, string>;
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [active, setActive] = useState(false);
  const state: StageState =
    kind === "matrix"
      ? { matrixOn: active }
      : kind === "ultrasonic"
        ? { sonarPing: active }
        : {};

  return (
    <div className="space-y-4">
      <ComponentStage
        kind={kind}
        state={state}
        label={active ? "腳位正確，動畫已啟用" : "標對腳位後啟動動畫"}
      />
      {!active ? (
        <PinLabelGame
          pins={pins}
          roles={roles}
          onSolved={(detail) => {
            setActive(true);
            window.setTimeout(() => onComplete(detail), 900);
          }}
        />
      ) : (
        <p className="text-center text-sm text-[#0b6e6a]">
          元件動畫運行中，即將通關…
        </p>
      )}
    </div>
  );
}

function WireAndMix({
  wirePairs,
  mixRule,
  targetColor,
  componentTitle,
  onComplete,
}: {
  wirePairs: [string, string][];
  mixRule: Record<string, string>;
  targetColor: string;
  componentTitle: string;
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [wired, setWired] = useState(false);
  const [channels, setChannels] = useState({ R: false, G: false, B: false });
  const [message, setMessage] = useState("先把 RGB 接到開發板。");
  const sides = splitWireSides(wirePairs);

  function toggle(ch: "R" | "G" | "B") {
    setChannels((prev) => ({ ...prev, [ch]: !prev[ch] }));
  }

  function checkColor() {
    const ok =
      (mixRule.R === "on") === channels.R &&
      (mixRule.G === "on") === channels.G &&
      (mixRule.B === "on") === channels.B;
    if (ok) {
      setMessage(`混出${targetColor}了！`);
      onComplete({ channels, wired: true });
      return;
    }
    setMessage(`還不是${targetColor}，再調 R／G／B。`);
  }

  return (
    <div className="space-y-5">
      <ComponentStage
        kind="rgb"
        state={{
          rgb: wired
            ? { r: channels.R, g: channels.G, b: channels.B }
            : { r: false, g: false, b: false },
        }}
        label="三色 LED → 開發板 PWM"
      />
      {!wired ? (
        <WirePairsPanel
          componentPins={sides.componentPins}
          boardPins={sides.boardPins}
          componentTitle={componentTitle}
          boardTitle="開發板 Arduino"
          correctPairs={wirePairs}
          onSolved={() => {
            setWired(true);
            setMessage(`接線完成，請混出「${targetColor}」。`);
          }}
        />
      ) : (
        <div className="rounded-2xl bg-white/75 p-4">
          <div className="flex justify-center gap-3">
            {(["R", "G", "B"] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => toggle(ch)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  channels[ch]
                    ? "bg-[#f6e2b3] text-[#0b3c46]"
                    : "bg-[#0b3c46] text-white"
                }`}
              >
                {ch} {channels[ch] ? "ON" : "OFF"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={checkColor}
            className="mt-4 rounded-full bg-[#ff6b4a] px-5 py-2.5 text-sm font-semibold text-white"
          >
            確認顏色
          </button>
          <p className="mt-2 text-sm text-[#0b3c46]/80">{message}</p>
        </div>
      )}
    </div>
  );
}

function WireAndToggle({
  wirePairs,
  componentTitle,
  onComplete,
}: {
  wirePairs: [string, string][];
  componentTitle: string;
  onComplete: (detail: Record<string, unknown>) => void;
}) {
  const [wired, setWired] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [verified, setVerified] = useState({ on: false, off: false });
  const [message, setMessage] = useState("先把按鈕接到開發板。");
  const sides = splitWireSides(wirePairs);

  function mark(state: "on" | "off") {
    const next = { ...verified, [state]: true };
    setVerified(next);
    if (next.on && next.off) {
      setMessage("按鈕邏輯正確！");
      onComplete({ wired: true, logic: "pressed=ON, released=OFF" });
      return;
    }
    setMessage(
      state === "on"
        ? "已確認按下＝開。再放開確認熄滅。"
        : "已確認放開＝關。再按下確認點亮。",
    );
  }

  return (
    <div className="space-y-5">
      <ComponentStage
        kind="button"
        state={{ pressed: wired && pressed, powered: wired && pressed }}
        label="按鈕 → 開發板"
      />
      {!wired ? (
        <WirePairsPanel
          componentPins={sides.componentPins}
          boardPins={sides.boardPins}
          componentTitle={componentTitle}
          boardTitle="開發板 Arduino"
          correctPairs={wirePairs}
          onSolved={() => {
            setWired(true);
            setMessage("接線完成。按住按鈕應點亮，放開應熄滅。");
          }}
        />
      ) : (
        <div className="rounded-2xl bg-white/75 p-4 text-center">
          <button
            type="button"
            onMouseDown={() => setPressed(true)}
            onMouseUp={() => setPressed(false)}
            onMouseLeave={() => setPressed(false)}
            onTouchStart={(e) => {
              e.preventDefault();
              setPressed(true);
            }}
            onTouchEnd={() => setPressed(false)}
            className="rounded-full bg-[#ff6b4a] px-8 py-4 text-base font-bold text-white active:scale-95"
          >
            按住按鈕
          </button>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => mark("on")}
              className="rounded-full bg-white/15 px-4 py-2 text-xs text-white"
            >
              確認：按下有亮
            </button>
            <button
              type="button"
              onClick={() => mark("off")}
              className="rounded-full bg-white/15 px-4 py-2 text-xs text-white"
            >
              確認：放開熄滅
            </button>
          </div>
          <p className="mt-3 text-sm text-[#0b3c46]/80">{message}</p>
        </div>
      )}
    </div>
  );
}

function playBeep(durationMs: number) {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    window.setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, durationMs);
  } catch {
    // ignore
  }
}
