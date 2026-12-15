import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { ClearPayload } from "@/lib/types";
import ingest from "@/lib/sheets-ingest.json";

export const runtime = "nodejs";

function isPayload(body: unknown): body is ClearPayload {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.missionId === "string" &&
    typeof b.classCode === "string" &&
    typeof b.seat === "string" &&
    typeof b.name === "string" &&
    typeof b.score === "number" &&
    typeof b.passed === "boolean"
  );
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

function webhookTarget(): string {
  return (
    process.env.SHEETS_WEBHOOK_URL?.trim() ||
    (ingest as { formResponseUrl?: string }).formResponseUrl ||
    ""
  );
}

async function appendLocalClear(
  row: Record<string, unknown>,
): Promise<"local" | "tmp" | "skip"> {
  const base = isVercelRuntime()
    ? path.join("/tmp", "component-workshop")
    : path.join(process.cwd(), "data");
  try {
    await mkdir(base, { recursive: true });
    await appendFile(
      path.join(base, "clears.jsonl"),
      `${JSON.stringify(row)}\n`,
      "utf8",
    );
    return isVercelRuntime() ? "tmp" : "local";
  } catch {
    return "skip";
  }
}

async function postClearWebhook(
  webhook: string,
  row: {
    timestamp: string;
    mission_id: string;
    class: string;
    seat: string;
    name: string;
    score: number;
    passed: boolean;
    attempts?: string | number;
    detail_json: string;
  },
): Promise<{ ok: boolean; note: string }> {
  if (webhook.includes("/formResponse")) {
    const entries = (ingest as { formEntries: Record<string, string> }).formEntries;
    const body = new URLSearchParams();
    body.set(`entry.${entries.timestamp}`, row.timestamp);
    body.set(`entry.${entries.mission_id}`, row.mission_id);
    body.set(`entry.${entries.class}`, row.class);
    body.set(`entry.${entries.seat}`, row.seat);
    body.set(`entry.${entries.name}`, row.name);
    body.set(`entry.${entries.score}`, String(row.score));
    body.set(`entry.${entries.passed}`, row.passed ? "true" : "false");
    body.set(`entry.${entries.attempts}`, String(row.attempts ?? ""));
    body.set(`entry.${entries.detail_json}`, row.detail_json);
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      redirect: "manual",
    });
    // Google Form often returns 200 or 302
    if (res.status >= 200 && res.status < 400) {
      return { ok: true, note: "已送到 a900s 通關表（Form）" };
    }
    return { ok: false, note: `Form webhook HTTP ${res.status}` };
  }

  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    return { ok: false, note: `Sheet webhook HTTP ${res.status}` };
  }
  return { ok: true, note: "已送到 Sheet webhook" };
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  if (!isPayload(body)) {
    return NextResponse.json({ ok: false, error: "missing fields" }, { status: 400 });
  }

  const row = {
    timestamp: new Date().toISOString(),
    mission_id: body.missionId,
    class: body.classCode,
    seat: body.seat,
    name: body.name,
    score: body.score,
    passed: body.passed,
    detail_json: JSON.stringify(body.detail || {}),
  };

  const localMode = await appendLocalClear(row);
  const webhook = webhookTarget();
  const notes: string[] = [];

  if (localMode === "local") {
    notes.push("已寫入本機 data/clears.jsonl");
  } else if (localMode === "tmp") {
    notes.push("已暫存於伺服器（Vercel 不永久保留）");
  }

  if (webhook) {
    try {
      const result = await postClearWebhook(webhook, row);
      notes.push(result.note);
    } catch {
      notes.push("Sheet webhook 連線失敗");
    }
  } else if (isVercelRuntime()) {
    notes.push("尚未設定 SHEETS_WEBHOOK_URL，通關僅畫面確認");
  }

  return NextResponse.json({
    ok: true,
    note: notes.join("；") || "通關已記錄",
  });
}
