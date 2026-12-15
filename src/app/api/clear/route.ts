import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { ClearPayload } from "@/lib/types";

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

async function appendLocalClear(row: Record<string, unknown>): Promise<"local" | "tmp" | "skip"> {
  // Vercel filesystem is ephemeral; prefer /tmp so the request still succeeds.
  const base = isVercelRuntime()
    ? path.join("/tmp", "component-workshop")
    : path.join(process.cwd(), "data");
  try {
    await mkdir(base, { recursive: true });
    await appendFile(path.join(base, "clears.jsonl"), `${JSON.stringify(row)}\n`, "utf8");
    return isVercelRuntime() ? "tmp" : "local";
  } catch {
    return "skip";
  }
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
  const webhook = process.env.SHEETS_WEBHOOK_URL?.trim();
  const notes: string[] = [];

  if (localMode === "local") {
    notes.push("已寫入本機 data/clears.jsonl");
  } else if (localMode === "tmp") {
    notes.push("已暫存於伺服器（Vercel 不永久保留）");
  }

  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      if (!res.ok) {
        notes.push(`Sheet webhook HTTP ${res.status}`);
      } else {
        notes.push("已送到 Sheet webhook");
      }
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
