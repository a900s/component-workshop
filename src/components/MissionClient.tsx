"use client";

import Link from "next/link";
import { useState } from "react";
import { clearIdentity } from "@/lib/identity";
import { maxScore, passScore } from "@/lib/missions";
import type { Mission, StudentIdentity } from "@/lib/types";
import { MissionPlayground } from "./games/MissionPlayground";
import { StudentGate } from "./StudentGate";

type Props = {
  mission: Mission;
};

export function MissionClient({ mission }: Props) {
  return (
    <StudentGate>
      {(identity, resetIdentity) => (
        <MissionSession
          mission={mission}
          identity={identity}
          onSwitchPlayer={() => {
            clearIdentity();
            resetIdentity();
          }}
        />
      )}
    </StudentGate>
  );
}

function MissionSession({
  mission,
  identity,
  onSwitchPlayer,
}: {
  mission: Mission;
  identity: StudentIdentity;
  onSwitchPlayer: () => void;
}) {
  const [cleared, setCleared] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [score] = useState(maxScore());
  const [showFacts, setShowFacts] = useState(true);

  async function handleComplete(detail: Record<string, unknown>) {
    if (cleared || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          missionId: mission.id,
          classCode: identity.classCode,
          seat: identity.seat,
          name: identity.name,
          score,
          passed: score >= passScore(),
          detail,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        note?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setSaveNote(data.error || "通關紀錄寫入失敗，但關卡已完成。");
      } else {
        setSaveNote(data.note || "通關已記錄。");
      }
      setCleared(true);
    } catch {
      setSaveNote("網路異常，通關狀態已保留在畫面。");
      setCleared(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-[#0b3c46] shadow-sm ring-1 ring-black/5 hover:bg-white"
        >
          ← 回地圖
        </Link>
        <div className="rounded-full bg-[#0b3c46]/80 px-4 py-2 text-sm text-[#f6e2b3]">
          {identity.classCode}　{identity.seat}號　{identity.name}
          <button
            type="button"
            onClick={onSwitchPlayer}
            className="ml-3 underline opacity-80 hover:opacity-100"
          >
            更換
          </button>
        </div>
      </div>

      <header className="island-card mb-5 rounded-[1.75rem] px-6 py-6">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0b6e6a]">
          Mission {mission.order}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#0b3c46] sm:text-4xl">
          {mission.title}
        </h1>
        <p className="mt-3 max-w-2xl text-[#0b3c46]/85">{mission.objective}</p>
      </header>

      <section className="mb-5 overflow-hidden rounded-[1.5rem] bg-white/75 shadow-sm ring-1 ring-black/5">
        <button
          type="button"
          className="flex w-full items-center justify-between px-5 py-3 text-left"
          onClick={() => setShowFacts((v) => !v)}
        >
          <span className="font-display text-base font-semibold text-[#0b3c46]">
            先看說明
          </span>
          <span className="text-sm text-[#0b6e6a]">
            {showFacts ? "收合" : "展開"}
          </span>
        </button>
        {showFacts ? (
          <ul className="space-y-1 border-t border-black/5 px-5 pb-4 pt-2 text-sm text-[#0b3c46]/85">
            {mission.facts.map((fact) => (
              <li key={fact} className="leading-relaxed">
                · {fact}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section>
        {cleared ? (
          <div className="island-card rounded-[1.75rem] p-8 text-center">
            <p className="font-display text-3xl font-bold text-[#0b6e6a]">通關！</p>
            <p className="mt-2 text-[#0b3c46]">
              得分 {score}（門檻 {passScore()}）
            </p>
            <p className="mt-1 text-sm text-[#0b3c46]/70">{saveNote}</p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-full bg-[#ff6b4a] px-6 py-3 text-sm font-bold text-white shadow-md"
            >
              回地圖選下一關
            </Link>
          </div>
        ) : (
          <MissionPlayground mission={mission} onComplete={handleComplete} />
        )}
        {saving && (
          <p className="mt-3 text-center text-sm text-[#0b3c46]/70">
            正在記錄通關…
          </p>
        )}
      </section>
    </div>
  );
}
