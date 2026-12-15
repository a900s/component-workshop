"use client";

import { FormEvent, useEffect, useState } from "react";
import { loadIdentity, saveIdentity } from "@/lib/identity";
import type { StudentIdentity } from "@/lib/types";

type Props = {
  children: (identity: StudentIdentity, reset: () => void) => React.ReactNode;
};

export function StudentGate({ children }: Props) {
  const [identity, setIdentity] = useState<StudentIdentity | null>(null);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ classCode: "301", seat: "", name: "" });

  useEffect(() => {
    setIdentity(loadIdentity());
    setReady(true);
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = {
      classCode: form.classCode.trim(),
      seat: form.seat.trim(),
      name: form.name.trim(),
    };
    if (!next.classCode || !next.seat || !next.name) return;
    saveIdentity(next);
    setIdentity(next);
  }

  function reset() {
    setIdentity(null);
  }

  if (!ready) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-[1.5rem] island-card p-8 text-center text-[#0b3c46]">
        載入中…
      </div>
    );
  }

  if (!identity) {
    return (
      <form
        onSubmit={onSubmit}
        className="mx-auto mt-10 max-w-md island-card rounded-[1.75rem] p-6 sm:p-8"
      >
        <h2 className="font-display text-2xl font-bold text-[#0b3c46]">
          進入元件工坊
        </h2>
        <p className="mt-2 text-sm text-[#0b3c46]/75">
          填班級、座號、姓名後開始任務。
        </p>
        <div className="mt-5 space-y-3">
          <Field
            label="班級"
            value={form.classCode}
            onChange={(v) => setForm((f) => ({ ...f, classCode: v }))}
            placeholder="301"
          />
          <Field
            label="座號"
            value={form.seat}
            onChange={(v) => setForm((f) => ({ ...f, seat: v }))}
            placeholder="12"
          />
          <Field
            label="姓名"
            value={form.name}
            onChange={(v) => setForm((f) => ({ ...f, name: v }))}
            placeholder="王小明"
          />
        </div>
        <button
          type="submit"
          className="mt-5 w-full rounded-full bg-[#ff6b4a] py-3 text-sm font-bold text-white shadow-md hover:brightness-105"
        >
          開始探險
        </button>
      </form>
    );
  }

  return <>{children(identity, reset)}</>;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block text-sm font-medium text-[#0b3c46]">
      {label}
      <input
        className="mt-1 w-full rounded-xl border-0 bg-white/80 px-3 py-2.5 text-[#0b3c46] outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-[#0b6e6a]"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </label>
  );
}
