#!/usr/bin/env python3
"""Import Table G1 from Duke Han RPPR docx → demo-roster.json + metrics CSV."""

from __future__ import annotations

import json
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCX_DEFAULT = Path.home() / "Downloads" / "G1_REC-rppr_HY-DH-MA_12042026.docx"
DEMO_ROSTER = ROOT / "src" / "data" / "demo-roster.json"
METRICS_CSV = (
    ROOT.parent
    / "CORES"
    / "ClinicalCore_Aim1"
    / "data"
    / "reference"
    / "rec"
    / "scholars-trainees.csv"
)

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def cell_text(tc: ET.Element) -> str:
    parts = []
    for t in tc.iter(f"{W}t"):
        if t.text:
            parts.append(t.text)
    return re.sub(r"\s+", " ", "".join(parts)).strip()


def parse_g1_docx(path: Path) -> list[dict[str, str]]:
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
    tbl = next(root.iter(f"{W}tbl"))
    rows: list[list[str]] = []
    for tr in tbl.findall(f"{W}tr"):
        row = [cell_text(tc) for tc in tr.findall(f"{W}tc")]
        if any(row):
            rows.append(row)
    if not rows or len(rows[0]) < 8:
        raise ValueError("Unexpected G1 table shape")
    data = []
    for row in rows[1:]:
        if len(row) < 8:
            row = row + [""] * (8 - len(row))
        last_first = row[0]
        if "," not in last_first:
            continue
        last_name, first_name = [p.strip() for p in last_first.split(",", 1)]
        scholar_label = row[2].strip()
        sor = "Scholar; Trainee" if ";" in scholar_label else (
            "Trainee" if scholar_label.lower().startswith("ore") else "Scholar"
        )
        adrc_raw = row[6].strip()
        if adrc_raw.lower() in ("yes", "y"):
            adrc_affiliated = 1
            department = None
        elif adrc_raw.lower() == "no":
            adrc_affiliated = 0
            department = None
        else:
            adrc_affiliated = 1
            department = adrc_raw
        adrd = 1 if row[7].strip().lower().startswith("y") else 0
        data.append(
            {
                "last_name": last_name,
                "first_name": first_name,
                "current_or_past": row[1].strip(),
                "scholar_or_trainee": sor,
                "training_level": row[3].strip(),
                "research_area": row[4].strip(),
                "progress": row[5].strip(),
                "adrc_affiliated": adrc_affiliated,
                "adrd_field": adrd,
                "department": department,
            }
        )
    return data


def norm_key(last: str, first: str) -> tuple[str, str]:
    return (last.lower().strip(), first.lower().strip())


def blank_scholar(sid: int, row: dict) -> dict:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    return {
        "id": sid,
        "last_name": row["last_name"],
        "first_name": row["first_name"],
        "email": None,
        "department": row.get("department"),
        "cohort_year": None,
        "current_or_past": row["current_or_past"],
        "scholar_or_trainee": row["scholar_or_trainee"],
        "training_level": row["training_level"],
        "research_area": row["research_area"],
        "progress": row["progress"],
        "adrc_affiliated": row["adrc_affiliated"],
        "adrd_field": row["adrd_field"],
        "mentors": None,
        "primary_preceptor": None,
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
        "notes": "Table G1 · Duke Han RPPR 2026-12-04",
        "form_status": "submitted",
        "created_at": now,
        "updated_at": now,
    }


def merge_roster(existing: list[dict], g1_rows: list[dict]) -> list[dict]:
    by_key = {norm_key(s["last_name"], s["first_name"]): s for s in existing}
    max_id = max((s["id"] for s in existing), default=0)
    out: list[dict] = []
    for row in g1_rows:
        key = norm_key(row["last_name"], row["first_name"])
        if key in by_key:
            s = dict(by_key[key])
        else:
            max_id += 1
            s = blank_scholar(max_id, row)
        s["last_name"] = row["last_name"]
        s["first_name"] = row["first_name"]
        s["current_or_past"] = row["current_or_past"]
        s["scholar_or_trainee"] = row["scholar_or_trainee"]
        s["training_level"] = row["training_level"]
        s["research_area"] = row["research_area"]
        s["progress"] = row["progress"]
        s["adrc_affiliated"] = row["adrc_affiliated"]
        s["adrd_field"] = row["adrd_field"]
        # ADRC site labels (USC ADRC, UCI ADRC, …) live in department for Table G1.
        if row.get("department"):
            s["department"] = row["department"]
        else:
            existing_dept = (s.get("department") or "").strip()
            if not existing_dept or existing_dept.upper().endswith("ADRC"):
                s["department"] = None
        s["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        out.append(s)
    return out


def write_metrics_csv(path: Path, scholars: list[dict]) -> None:
    lines = [
        "id,last_name,first_name,current_or_past,scholar_or_trainee,training_level,research_area,progress,adrc_affiliated,adrd_field,notes"
    ]
    for i, s in enumerate(scholars, start=1):
        adrc = "yes" if s["adrc_affiliated"] == 1 else "no"
        adrd = "yes" if s["adrd_field"] == 1 else "no"
        notes = ""
        if s.get("department"):
            notes = s["department"]
        def esc(v: str | None) -> str:
            v = (v or "").replace('"', '""')
            if "," in v or '"' in v or "\n" in v:
                return f'"{v}"'
            return v

        lines.append(
            ",".join(
                [
                    str(i),
                    esc(s["last_name"]),
                    esc(s["first_name"]),
                    esc(s["current_or_past"]),
                    esc(s["scholar_or_trainee"]),
                    esc(s["training_level"]),
                    esc(s["research_area"]),
                    esc(s["progress"]),
                    adrc,
                    adrd,
                    esc(notes),
                ]
            )
        )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    import sys

    docx = Path(sys.argv[1]) if len(sys.argv) > 1 else DOCX_DEFAULT
    g1 = parse_g1_docx(docx)
    if len(g1) != 34:
        raise SystemExit(f"Expected 34 G1 rows, got {len(g1)}")

    roster = json.loads(DEMO_ROSTER.read_text(encoding="utf-8"))
    roster["scholars"] = merge_roster(roster.get("scholars", []), g1)
    roster["exportedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    roster["g1Source"] = {
        "file": docx.name,
        "updated": "2026-12-04",
        "note": "Year 7 Table G1 · Duke Han scholar corrections (Dec 3, 2026)",
    }
    DEMO_ROSTER.write_text(json.dumps(roster, indent=2) + "\n", encoding="utf-8")
    write_metrics_csv(METRICS_CSV, roster["scholars"])
    print(f"Updated {len(roster['scholars'])} scholars → {DEMO_ROSTER.name}")
    print(f"Wrote {METRICS_CSV}")


if __name__ == "__main__":
    main()