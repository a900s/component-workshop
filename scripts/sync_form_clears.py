#!/usr/bin/env python3
"""Sync a900s Google Form responses into the Clears tab."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import yaml

HERMES = Path.home() / ".hermes"
PY_SCRIPTS = HERMES / "skills" / "productivity" / "google-workspace" / "scripts"
CFG = Path.home() / "campus" / "config" / "component_workshop_sheets.yaml"

FIELDS = [
    "timestamp",
    "mission_id",
    "class",
    "seat",
    "name",
    "score",
    "passed",
    "attempts",
    "detail_json",
]


def main() -> int:
    sys.path.insert(0, str(HERMES / "hermes-agent" / "venv" / "lib"))
    # Use hermes-agent interpreter ideally; this file is invoked with that python.
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    cfg = yaml.safe_load(CFG.read_text(encoding="utf-8"))
    form_id = cfg["formId"]
    sid = cfg["spreadsheetId"]
    qids = cfg["formQuestionIds"]
    tab = cfg.get("clearsTab") or "Clears"

    creds = Credentials.from_authorized_user_file(str(HERMES / "google_token.json"))
    forms = build("forms", "v1", credentials=creds, cache_discovery=False)
    sheets = build("sheets", "v4", credentials=creds, cache_discovery=False)

    # Ensure FormSync tab
    meta = sheets.spreadsheets().get(
        spreadsheetId=sid, fields="sheets(properties(title))"
    ).execute()
    titles = {s["properties"]["title"] for s in meta.get("sheets") or []}
    if "FormSync" not in titles:
        sheets.spreadsheets().batchUpdate(
            spreadsheetId=sid,
            body={"requests": [{"addSheet": {"properties": {"title": "FormSync"}}}]},
        ).execute()

    sync_vals = (
        sheets.spreadsheets()
        .values()
        .get(spreadsheetId=sid, range="FormSync!A:A")
        .execute()
        .get("values")
        or []
    )
    seen = {r[0] for r in sync_vals if r}

    resp = forms.forms().responses().list(formId=form_id).execute()
    new_rows: list[list[str]] = []
    new_ids: list[list[str]] = []
    for item in resp.get("responses") or []:
        rid = item["responseId"]
        if rid in seen:
            continue
        answers = item.get("answers") or {}

        def text(qid: str) -> str:
            a = answers.get(qid) or {}
            texts = ((a.get("textAnswers") or {}).get("answers") or [])
            return texts[0].get("value") if texts else ""

        row = [text(qids[f]) for f in FIELDS]
        if not row[0]:
            row[0] = item.get("lastSubmittedTime") or item.get("createTime") or ""
        detail = row[8] or "{}"
        try:
            detail_obj = json.loads(detail) if detail else {}
        except json.JSONDecodeError:
            detail_obj = {"_raw": detail}
        if not isinstance(detail_obj, dict):
            detail_obj = {"_raw": detail}
        detail_obj["_formResponseId"] = rid
        row[8] = json.dumps(detail_obj, ensure_ascii=False)
        new_rows.append(row)
        new_ids.append([rid])

    if new_rows:
        sheets.spreadsheets().values().append(
            spreadsheetId=sid,
            range=f"{tab}!A:I",
            valueInputOption="RAW",
            insertDataOption="INSERT_ROWS",
            body={"values": new_rows},
        ).execute()
        sheets.spreadsheets().values().append(
            spreadsheetId=sid,
            range="FormSync!A:A",
            valueInputOption="RAW",
            insertDataOption="INSERT_ROWS",
            body={"values": new_ids},
        ).execute()

    print(json.dumps({"ok": True, "synced": len(new_rows)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
