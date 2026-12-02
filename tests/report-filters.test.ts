import { describe, expect, it } from "vitest";
import {
  TABLE_G2_ROWS,
  filterG1Rows,
  filterG2Rows,
  isInvalidDateRange,
  scholarPeriod,
} from "@/lib/rppr-standards";
import type { ScholarRow } from "@/lib/types";

const none = { from: null, to: null };

describe("filterG2Rows", () => {
  it("Jan 1 – Oct 31, 2026 gives the 32 sessions", () => {
    const rows = filterG2Rows(TABLE_G2_ROWS, { from: "2026-01-01", to: "2026-10-31", includeUndated: true });
    expect(rows.length).toBe(32);
  });

  it("no dates returns every session", () => {
    expect(filterG2Rows(TABLE_G2_ROWS, { ...none, includeUndated: true }).length).toBe(TABLE_G2_ROWS.length);
  });

  it("start only / end only work, and bounds are inclusive", () => {
    const rows = [
      ["A — 2026-03-01. x", "", "", "", ""],
      ["B — 2026-03-15. x", "", "", "", ""],
      ["C — 2026-04-01. x", "", "", "", ""],
    ];
    expect(filterG2Rows(rows, { from: "2026-03-15", to: null, includeUndated: true }).map((r) => r[0][0])).toEqual(["B", "C"]);
    expect(filterG2Rows(rows, { from: null, to: "2026-03-15", includeUndated: true }).map((r) => r[0][0])).toEqual(["A", "B"]);
    expect(filterG2Rows(rows, { from: "2026-03-15", to: "2026-03-15", includeUndated: true }).length).toBe(1);
  });

  it("undated events follow includeUndated", () => {
    const manual = ["Workshop", "d", "1", "Zoom", "—"];
    expect(filterG2Rows([manual], { from: "2026-01-01", to: "2026-12-31", includeUndated: true })).toEqual([manual]);
    expect(filterG2Rows([manual], { from: "2026-01-01", to: "2026-12-31", includeUndated: false })).toEqual([]);
  });
});

function scholar(p: Partial<ScholarRow>): ScholarRow {
  return { mentorship_start_date: null, mentorship_end_date: null, project_start_date: null, project_end_date: null, grant_start_date: null, grant_end_date: null, ...p } as ScholarRow;
}

describe("scholarPeriod + filterG1Rows", () => {
  it("takes the earliest start and latest end across mentorship, project and grant", () => {
    expect(
      scholarPeriod(scholar({ grant_start_date: "2023-05-16", grant_end_date: "2025-05-15", mentorship_start_date: "2022-01-01" }))
    ).toEqual({ start: "2022-01-01", end: "2025-05-15" });
    expect(scholarPeriod(scholar({}))).toEqual({ start: null, end: null });
  });

  const rows = [["Early"], ["Overlap"], ["Late"], ["OpenEnded"], ["Undated"]];
  const periods = [
    { start: "2019-01-01", end: "2020-12-31" },
    { start: "2025-01-01", end: "2026-12-31" },
    { start: "2028-01-01", end: "2029-12-31" },
    { start: "2021-01-01", end: null },
    { start: null, end: null },
  ];

  it("keeps scholars whose period overlaps the range", () => {
    const out = filterG1Rows(rows, periods, { from: "2026-01-01", to: "2026-10-31", includeUndated: false }).map((r) => r[0]);
    expect(out).toEqual(["Overlap", "OpenEnded"]);
  });

  it("includes undated scholars only when asked", () => {
    const f = { from: "2026-01-01", to: "2026-10-31" };
    expect(filterG1Rows(rows, periods, { ...f, includeUndated: true }).map((r) => r[0])).toEqual(["Overlap", "OpenEnded", "Undated"]);
  });

  it("no dates returns everyone", () => {
    expect(filterG1Rows(rows, periods, { ...none, includeUndated: true }).length).toBe(5);
  });
});

describe("isInvalidDateRange", () => {
  it("flags start after end only", () => {
    expect(isInvalidDateRange("2026-11-01", "2026-10-01")).toBe(true);
    expect(isInvalidDateRange("2026-10-01", "2026-10-01")).toBe(false);
    expect(isInvalidDateRange("", "2026-10-01")).toBe(false);
  });
});
