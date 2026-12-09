#!/usr/bin/env python3
"""Run five cross-checks: Word G1 vs demo-roster vs metrics CSV."""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from import_g1_rppr_docx import parse_g1_docx, norm_key  # noqa: E402

DOCX = Path.home() / "Downloads" / "G1_REC-rppr_HY-DH-MA_12042026.docx"
DEMO = ROOT / "src" / "data" / "demo-roster.json"
CSV = ROOT.parent / "CORES" / "ClinicalCore_Aim1" / "data" / "reference" / "rec" / "scholars-trainees.csv"

EXPECTED = {
    "total_rows": 34,
    "current": 29,
    "past": 5,
    "current_scholars": 19,
    "current_trainees": 12,
    "past_scholars": 5,
    "ore_only_trainees": 10,
}


def main() -> None:
    doc_rows = parse_g1_docx(DOCX)
    demo = json.loads(DEMO.read_text(encoding="utf-8"))["scholars"]
    with CSV.open(encoding="utf-8") as f:
        csv_rows = list(csv.DictReader(f))

    errors: list[str] = []

    # Check 1 — row counts
    if len(doc_rows) != EXPECTED["total_rows"]:
        errors.append(f"Check1 doc row count {len(doc_rows)} != {EXPECTED['total_rows']}")
    if len(demo) != EXPECTED["total_rows"]:
        errors.append(f"Check1 demo count {len(demo)} != {EXPECTED['total_rows']}")
    if len(csv_rows) != EXPECTED["total_rows"]:
        errors.append(f"Check1 csv count {len(csv_rows)} != {EXPECTED['total_rows']}")

    cur = [r for r in doc_rows if r["current_or_past"].lower() == "current"]
    past = [r for r in doc_rows if r["current_or_past"].lower() == "past"]
    if len(cur) != EXPECTED["current"]:
        errors.append(f"Check1 current {len(cur)} != {EXPECTED['current']}")
    if len(past) != EXPECTED["past"]:
        errors.append(f"Check1 past {len(past)} != {EXPECTED['past']}")

    # Check 2 — name keys match doc ↔ demo
    doc_keys = {norm_key(r["last_name"], r["first_name"]) for r in doc_rows}
    demo_keys = {norm_key(s["last_name"], s["first_name"]) for s in demo}
    if doc_keys != demo_keys:
        errors.append(f"Check2 key mismatch missing={doc_keys - demo_keys} extra={demo_keys - doc_keys}")

    # Check 3 — field parity doc ↔ demo (core RPPR fields)
    demo_by_key = {norm_key(s["last_name"], s["first_name"]): s for s in demo}
    for row in doc_rows:
        key = norm_key(row["last_name"], row["first_name"])
        s = demo_by_key[key]
        for field in (
            "current_or_past",
            "scholar_or_trainee",
            "training_level",
            "research_area",
            "progress",
        ):
            if (row[field] or "").strip() != (s[field] or "").strip():
                errors.append(f"Check3 {key} {field}: doc≠demo")
        if row["adrc_affiliated"] != s["adrc_affiliated"]:
            errors.append(f"Check3 {key} adrc flag")
        if row["adrd_field"] != s["adrd_field"]:
            errors.append(f"Check3 {key} adrd flag")

    # Check 4 — CSV ↔ demo last/first and status
    csv_by_key = {(r["last_name"].lower(), r["first_name"].lower()): r for r in csv_rows}
    for s in demo:
        key = (s["last_name"].lower(), s["first_name"].lower())
        c = csv_by_key.get(key)
        if not c:
            errors.append(f"Check4 missing csv {key}")
            continue
        if c["current_or_past"] != s["current_or_past"]:
            errors.append(f"Check4 status {key}")
        if c["scholar_or_trainee"] != s["scholar_or_trainee"]:
            errors.append(f"Check4 role {key}")

    # Check 5 — summary tiles / Lim+Fenton past
    past_names = {(r["last_name"], r["first_name"]) for r in past}
    for ln, fn in [("Lim", "Aaron"), ("Fenton", "Laura")]:
        if (ln, fn) not in past_names:
            errors.append(f"Check5 {ln} should be Past")
    cs = len(
        [
            r
            for r in doc_rows
            if r["current_or_past"].lower() == "current"
            and "scholar" in r["scholar_or_trainee"].lower()
        ]
    )
    ct = len(
        [
            r
            for r in doc_rows
            if r["current_or_past"].lower() == "current"
            and "trainee" in r["scholar_or_trainee"].lower()
        ]
    )
    if cs != EXPECTED["current_scholars"]:
        errors.append(f"Check5 current_scholars {cs}")
    if ct != EXPECTED["current_trainees"]:
        errors.append(f"Check5 current_trainees {ct}")

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)
    print("All 5 validation passes OK.")
    print(
        f"G1 totals: {EXPECTED['total_rows']} rows | "
        f"{EXPECTED['current']} current | {EXPECTED['past']} past | "
        f"tiles {EXPECTED['current_scholars']} scholars / {EXPECTED['current_trainees']} trainees"
    )


if __name__ == "__main__":
    main()