"use client";

import { useMemo, useState } from "react";
import { normalizePair, pairsMatch } from "@/lib/pairs";
import { ArduinoBoard } from "./ArduinoBoard";
import { RealisticLed } from "./RealisticLed";

type Props = {
  /** 元件側端子，例如 LED 長腳 / 短腳 */
  componentPins: string[];
  /** 開發板側腳位，例如 D13 / GND */
  boardPins: string[];
  correctPairs: [string, string][];
  onSolved: (detail: { pairs: [string, string][] }) => void;
  componentTitle?: string;
  boardTitle?: string;
  /** 元件側視覺：led 顯示擬真 LED，其他用標籤卡 */
  componentVisual?: "led" | "generic";
  ledOn?: boolean;
  accent?: string;
};

export function WirePairsPanel({
  componentPins,
  boardPins,
  correctPairs,
  onSolved,
  componentTitle = "LED／元件",
  boardTitle = "開發板 Arduino",
  componentVisual = "generic",
  ledOn = false,
  accent = "#1f8f86",
}: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [message, setMessage] = useState(
    `先點「${componentTitle}」端子，再點「${boardTitle}」腳位。`,
  );

  const used = useMemo(() => {
    const s = new Set<string>();
    for (const [a, b] of pairs) {
      s.add(a);
      s.add(b);
    }
    return s;
  }, [pairs]);

  const boardHighlights = pairs.map(([, b]) => b);
  const selectedLeg =
    selected?.includes("長") || selected?.includes("+")
      ? "long"
      : selected?.includes("短") || selected?.includes("−") || selected?.includes("-")
        ? "short"
        : null;

  function pick(label: string, side: "component" | "board") {
    if (used.has(label)) return;
    if (!selected) {
      setSelected(label);
      setMessage(`已選「${label}」，請改點另一側（${side === "component" ? boardTitle : componentTitle}）。`);
      return;
    }
    const selectedSide = componentPins.includes(selected)
      ? "component"
      : boardPins.includes(selected)
        ? "board"
        : null;
    if (!selectedSide || selectedSide === side) {
      setSelected(label);
      setMessage(`改選「${label}」。`);
      return;
    }
    const next: [string, string] =
      side === "board" ? [selected, label] : [label, selected];
    // normalize so component pin is always first if possible
    const ordered: [string, string] = componentPins.includes(next[0])
      ? next
      : [next[1], next[0]];

    const key = normalizePair(ordered[0], ordered[1]);
    if (pairs.some(([a, b]) => normalizePair(a, b) === key)) {
      setSelected(null);
      return;
    }
    const updated = [...pairs, ordered];
    setPairs(updated);
    setSelected(null);
    if (updated.length === correctPairs.length) {
      if (pairsMatch(updated, correctPairs)) {
        setMessage("接線正確：元件 ↔ 開發板");
        onSolved({ pairs: updated });
      } else {
        setMessage("接線不對。LED 要接到開發板正確腳位，清掉重來。");
      }
    } else {
      setMessage(`已接 ${updated.length}/${correctPairs.length} 條線（元件→開發板）。`);
    }
  }

  function reset() {
    setPairs([]);
    setSelected(null);
    setMessage(`先點「${componentTitle}」端子，再點「${boardTitle}」腳位。`);
  }

  return (
    <div className="space-y-4">
      {/* 擬真工作台：左元件、右開發板 */}
      <div className="grid items-center gap-3 rounded-3xl bg-zinc-950/50 p-4 ring-1 ring-white/10 sm:grid-cols-[1fr_auto_1fr]">
        <div className="flex flex-col items-center rounded-2xl bg-[#1a1510]/p-3 ring-1 ring-amber-900/40">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-sand-300">
            {componentTitle}
          </p>
          {componentVisual === "led" ? (
            <RealisticLed on={ledOn} highlightLeg={selectedLeg} />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-white/10 text-sm text-sea-50">
              元件
            </div>
          )}
        </div>

        <div className="hidden min-w-[88px] flex-col items-center gap-2 sm:flex">
          {pairs.length === 0 ? (
            <p className="text-center text-[11px] text-sea-100/60">連線預覽</p>
          ) : (
            pairs.map(([a, b]) => (
              <div key={`${a}-${b}`} className="flex w-full flex-col items-center">
                <span className="text-[10px] text-sand-100">{a}</span>
                <div className="wire-line my-1 h-0.5 w-full rounded bg-gradient-to-r from-sand-300 via-reef-400 to-sea-300" />
                <span className="text-[10px] text-sea-100">{b}</span>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col items-center rounded-2xl bg-[#0d2a1c]/p-3 ring-1 ring-emerald-700/50">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
            {boardTitle}
          </p>
          <ArduinoBoard highlightPins={boardHighlights} compact />
        </div>
      </div>

      {/* 選項分兩欄：LED／元件 vs 開發板 */}
      <div className="grid gap-4 sm:grid-cols-2">
        <PinColumn
          badge="元件側"
          title={componentTitle}
          hint="點選 LED 的腳"
          items={componentPins}
          selected={selected}
          used={used}
          onPick={(item) => pick(item, "component")}
          accent={accent}
          tone="component"
        />
        <PinColumn
          badge="開發板側"
          title={boardTitle}
          hint="點選 Arduino 腳位"
          items={boardPins}
          selected={selected}
          used={used}
          onPick={(item) => pick(item, "board")}
          accent="#3d9b6a"
          tone="board"
        />
      </div>

      <div className="rounded-2xl bg-sea-900/40 p-4 text-sm text-sea-50">
        <p className="font-medium">{message}</p>
        {pairs.length > 0 && (
          <ul className="mt-2 space-y-1 text-sea-100/90">
            {pairs.map(([a, b]) => (
              <li key={`${a}-${b}`}>
                <span className="text-sand-300">{a}</span>
                <span className="mx-2 opacity-60">→</span>
                <span className="text-emerald-200">{b}</span>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={reset}
          className="mt-3 rounded-full border border-sea-300/40 px-4 py-1.5 text-xs text-sea-100 hover:bg-sea-700/50"
        >
          清除重接
        </button>
      </div>
    </div>
  );
}

function PinColumn({
  badge,
  title,
  hint,
  items,
  selected,
  used,
  onPick,
  accent,
  tone,
}: {
  badge: string;
  title: string;
  hint: string;
  items: string[];
  selected: string | null;
  used: Set<string>;
  onPick: (item: string) => void;
  accent: string;
  tone: "component" | "board";
}) {
  return (
    <div
      className={`rounded-2xl p-3 ring-1 ${
        tone === "component"
          ? "bg-amber-950/30 ring-amber-700/40"
          : "bg-emerald-950/30 ring-emerald-700/40"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p
            className={`text-[10px] font-bold uppercase tracking-wider ${
              tone === "component" ? "text-sand-300" : "text-emerald-200"
            }`}
          >
            {badge}
          </p>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
        </div>
        <p className="text-[11px] text-sea-100/70">{hint}</p>
      </div>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const isUsed = used.has(item);
          const isSelected = selected === item;
          return (
            <button
              key={item}
              type="button"
              disabled={isUsed}
              onClick={() => onPick(item)}
              className="rounded-xl px-4 py-3 text-left text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-35"
              style={{
                background: isSelected ? accent : "rgba(255,255,255,0.08)",
                color: "#fff",
                boxShadow: isSelected ? `0 0 0 2px ${accent}` : undefined,
              }}
            >
              {item}
            </button>
          );
        })}
      </div>
    </div>
  );
}
