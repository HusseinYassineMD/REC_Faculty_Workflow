import { describe, expect, it } from "vitest";
import { TABLE_G2_ROWS, filterG2Rows, isInvalidDateRange } from "@/lib/rppr-standards";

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

describe("isInvalidDateRange", () => {
  it("flags start after end only", () => {
    expect(isInvalidDateRange("2026-11-01", "2026-10-01")).toBe(true);
    expect(isInvalidDateRange("2026-10-01", "2026-10-01")).toBe(false);
    expect(isInvalidDateRange("", "2026-10-01")).toBe(false);
  });
});
