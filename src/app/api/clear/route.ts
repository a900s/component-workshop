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

  const dataDir = path.join(process.cwd(), "data");
  await mkdir(dataDir, { recursive: true });
  await appendFile(
    path.join(dataDir, "clears.jsonl"),
    `${JSON.stringify(row)}\n`,
    "utf8",
  );

  const webhook = process.env.SHEETS_WEBHOOK_URL?.trim();
  let sheetNote = "已寫入本機 data/clears.jsonl";
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      if (!res.ok) {
        sheetNote = `本機已存；Sheet webhook HTTP ${res.status}`;
      } else {
        sheetNote = "本機已存，並已送到 Sheet webhook";
      }
    } catch {
      sheetNote = "本機已存；Sheet webhook 連線失敗";
    }
  }

  return NextResponse.json({ ok: true, note: sheetNote });
}
