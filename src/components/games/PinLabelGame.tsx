"use client";

import { useMemo, useState } from "react";

type Props = {
  pins: string[];
  roles: Record<string, string>;
  onSolved: (detail: { answers: Record<string, string> }) => void;
};

export function PinLabelGame({ pins, roles, onSolved }: Props) {
  const options = useMemo(() => Array.from(new Set(Object.values(roles))), [roles]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("幫每個腳位選正確用途。");

  function check() {
    const missing = pins.filter((p) => !answers[p]);
    if (missing.length) {
      setMessage(`還有 ${missing.length} 個腳位沒選。`);
      return;
    }
    const ok = pins.every((pin) => answers[pin] === roles[pin]);
    if (ok) {
      setMessage("腳位全對！");
      onSolved({ answers });
      return;
    }
    const wrong = pins.filter((pin) => answers[pin] !== roles[pin]).length;
    setMessage(`${wrong} 個腳位不對，再對照說明試試。`);
  }

  return (
    <div className="space-y-4 rounded-[1.5rem] bg-white/75 p-4 shadow-sm ring-1 ring-black/5">
      <div className="space-y-3">
        {pins.map((pin) => (
          <label
            key={pin}
            className="flex flex-col gap-1 rounded-2xl bg-[#f6e2b3]/50 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="font-display text-lg font-semibold text-[#0b3c46]">
              {pin}
            </span>
            <select
              className="rounded-xl border-0 bg-white px-3 py-2 text-sm text-[#0b3c46] outline-none ring-1 ring-black/10"
              value={answers[pin] || ""}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [pin]: e.target.value }))
              }
            >
              <option value="">選擇用途…</option>
              {options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={check}
          className="rounded-full bg-[#ff6b4a] px-5 py-2.5 text-sm font-bold text-white"
        >
          檢查腳位
        </button>
        <p className="text-sm text-[#0b3c46]/80">{message}</p>
      </div>
    </div>
  );
}
