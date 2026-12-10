#!/usr/bin/env python3
"""Apply the Lucy final Table G1 PDF roster to demo-roster.json."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LUCY = ROOT / "data" / "reference" / "lucy-g1-final-2026-12-08.json"
DEMO = ROOT / "src" / "data" / "demo-roster.json"


def norm(last: str, first: str) -> tuple[str, str]:
    return last.lower().strip(), first.lower().strip()


def blank(sid: int, row: dict) -> dict:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    return {
        "id": sid,
        "last_name": row["last_name"],
        "first_name": row["first_name"],
        "email": None,
        "department": None,
        "cohort_year": None,
        "current_or_past": row["current_or_past"],
        "scholar_or_trainee": row["scholar_or_trainee"],
        "training_level": row["training_level"],
        "research_area": row["research_area"],
        "progress": row["progress"],
        "adrc_affiliated": row["adrc_affiliated"],
        "adrd_field": row["adrd_field"],
        "mentors": None,
        "primary_preceptor": row.get("primary_preceptor"),
        "project_title": None,
        "project_description": None,
        "project_start_date": None,
        "project_end_date": None,
        "mentorship_start_date": None,
        "mentorship_end_date": None,
        "grant_name": None,
        "grant_number": None,
        "grant_mechanism": None,
        "grant_start_date": None,
        "grant_end_date": None,
        "budget_total": None,
        "budget_annual": None,
        "budget_fiscal_year": None,
        "notes": "Table G1 · Lucy final PDF 2026-12-08",
        "form_status": "submitted",
        "created_at": now,
        "updated_at": now,
    }


def main() -> None:
    lucy = json.loads(LUCY.read_text(encoding="utf-8"))
    if len(lucy) != 42:
        raise SystemExit(f"Expected 42 Lucy G1 rows, got {len(lucy)}")

    roster = json.loads(DEMO.read_text(encoding="utf-8"))
    existing = {norm(s["last_name"], s["first_name"]): s for s in roster.get("scholars", [])}
    max_id = max((s["id"] for s in existing.values()), default=0)
    out: list[dict] = []
    for row in lucy:
        key = norm(row["last_name"], row["first_name"])
        if key in existing:
            s = dict(existing[key])
        else:
            max_id += 1
            s = blank(max_id, row)
        for field in [
            "last_name",
            "first_name",
            "current_or_past",
            "scholar_or_trainee",
            "training_level",
            "research_area",
            "progress",
            "adrc_affiliated",
            "adrd_field",
        ]:
            s[field] = row[field]
        # Lucy final uses Yes/No only — clear ADRC site labels from department.
        dept = (s.get("department") or "").strip()
        if not dept or dept.upper().endswith("ADRC"):
            s["department"] = None
        if row.get("primary_preceptor"):
            s["primary_preceptor"] = row["primary_preceptor"]
        s["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        if "Lucy final" not in (s.get("notes") or ""):
            note = (s.get("notes") or "").strip()
            s["notes"] = (note + " · " if note else "") + "Table G1 · Lucy final PDF 2026-12-08"
        out.append(s)

    roster["scholars"] = out
    roster["exportedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    roster["g1Source"] = {
        "file": "REC_RPPR_Table_G1_12082026_FINAL.pdf",
        "updated": "2026-12-08",
        "note": "Lucy final Table G1 (REC, ORE, RCAD) · NACC RL5 G1/G2 headers",
        "count": len(out),
    }
    DEMO.write_text(json.dumps(roster, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(out)} scholars → {DEMO.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
