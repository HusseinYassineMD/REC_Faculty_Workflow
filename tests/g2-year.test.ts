import { describe, expect, it } from "vitest";
import { TABLE_G2_ROWS, g2RowsForYear } from "@/lib/rppr-standards";

describe("g2RowsForYear", () => {
  it("keeps only sessions dated in 2026", () => {
    const rows = g2RowsForYear(TABLE_G2_ROWS, 2026);
    expect(rows.length).toBe(38);
    for (const row of rows) expect(row[0]).toMatch(/— 2026-\d\d-\d\d\./);
  });

  it("keeps undated intake-form events", () => {
    const manual = ["Workshop", "desc", "10", "Zoom", "—"];
    expect(g2RowsForYear([manual], 2026)).toEqual([manual]);
  });

  it("drops other years, including 2025-2026 sponsor text", () => {
    const row = ["Talk — 2025-05-02. Sponsored by the ADRC REC 2025-2026.", "", "", "", ""];
    expect(g2RowsForYear([row], 2026)).toEqual([]);
  });
});
