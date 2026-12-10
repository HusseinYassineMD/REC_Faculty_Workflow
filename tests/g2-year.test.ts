import { describe, expect, it } from "vitest";
import { TABLE_G2_ROWS, g2RowsForYear, g2RowsInReportRange } from "@/lib/rppr-standards";

describe("g2RowsForYear (Jan 1 – Nov 1, 2026)", () => {
  it("keeps exactly the 32 sessions dated Jan 1 – Nov 1, 2026", () => {
    const rows = g2RowsForYear(TABLE_G2_ROWS, 2026);
    expect(rows.length).toBe(32);
    expect(g2RowsInReportRange(TABLE_G2_ROWS).length).toBe(32);
    for (const row of rows) {
      const date = row[0].match(/\b(2026-\d\d-\d\d)\b/)?.[1] ?? "";
      expect(date >= "2026-01-01" && date <= "2026-11-01").toBe(true);
    }
    expect(rows[0][0]).toContain("2026-01-09");
    expect(rows[rows.length - 1][0]).toContain("2026-10-30");
  });

  it("keeps undated intake-form events", () => {
    const manual = ["Workshop", "desc", "10", "Zoom", "—"];
    expect(g2RowsForYear([manual], 2026)).toEqual([manual]);
  });

  it("drops other years, including 2025-2026 sponsor text", () => {
    const row = ["Talk — 2025-05-02. Sponsored by the ADRC REC 2025-2026.", "", "", "", ""];
    expect(g2RowsForYear([row], 2026)).toEqual([]);
  });

  it("drops sessions after Nov 1, 2026 and keeps the Nov 1 boundary", () => {
    const inOct = ["Talk — 2026-10-31. Presented by X.", "", "", "", ""];
    const onNov1 = ["Talk — 2026-11-01. Presented by X.", "", "", "", ""];
    const inNov = ["Talk — 2026-11-06. Presented by X.", "", "", "", ""];
    const inDec = ["Talk — 2026-12-18. Presented by X.", "", "", "", ""];
    const onJan1 = ["Talk — 2026-01-01. Presented by X.", "", "", "", ""];
    const in2027 = ["Talk — 2027-01-15. Presented by X.", "", "", "", ""];
    expect(g2RowsForYear([inOct, onNov1, onJan1], 2026).length).toBe(3);
    expect(g2RowsForYear([inNov, inDec, in2027], 2026)).toEqual([]);
  });
});
