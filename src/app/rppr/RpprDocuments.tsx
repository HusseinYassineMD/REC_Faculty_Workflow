"use client";

import { useMemo, useState } from "react";
import { useDemoToast } from "@/components/DemoToast";
import { downloadRpprPdf } from "@/lib/download-table";
import {
  G2_REPORT_END_DATE,
  G2_REPORT_START_DATE,
  filterG1Rows,
  filterG2Rows,
  isInvalidDateRange,
  type DatePeriod,
} from "@/lib/rppr-standards";

function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "Jan 1, 2026 – Oct 31, 2026", "From Jan 1, 2026", "Through Oct 31, 2026" or "All dates". */
function describeRange(from: string, to: string): string {
  if (from && to) return `${formatDay(from)} – ${formatDay(to)}`;
  if (from) return `From ${formatDay(from)}`;
  if (to) return `Through ${formatDay(to)}`;
  return "All dates";
}

export default function RpprDocuments({
  g1Headers,
  g1Rows,
  g1Periods,
  g2Headers,
  g2Rows,
}: {
  g1Headers: string[];
  g1Rows: string[][];
  /** Parallel to g1Rows: the period each scholar is on record. */
  g1Periods: DatePeriod[];
  g2Headers: string[];
  g2Rows: string[][];
}) {
  const { show, Toast } = useDemoToast();
  const [busy, setBusy] = useState(false);

  // Table G1: everyone by default. Table G2: Jan 1 – Oct 31, 2026 by default.
  const [g1From, setG1From] = useState("");
  const [g1To, setG1To] = useState("");
  const [g1Undated, setG1Undated] = useState(true);
  const [g2From, setG2From] = useState(G2_REPORT_START_DATE);
  const [g2To, setG2To] = useState(G2_REPORT_END_DATE);
  const [g2Undated, setG2Undated] = useState(true);

  const g1Invalid = isInvalidDateRange(g1From, g1To);
  const g2Invalid = isInvalidDateRange(g2From, g2To);

  const reportG1Rows = useMemo(
    () => (g1Invalid ? [] : filterG1Rows(g1Rows, g1Periods, { from: g1From || null, to: g1To || null, includeUndated: g1Undated })),
    [g1Rows, g1Periods, g1From, g1To, g1Undated, g1Invalid]
  );
  const reportG2Rows = useMemo(
    () => (g2Invalid ? [] : filterG2Rows(g2Rows, { from: g2From || null, to: g2To || null, includeUndated: g2Undated })),
    [g2Rows, g2From, g2To, g2Undated, g2Invalid]
  );

  const g1UndatedCount = g1Periods.filter((p) => !p.start && !p.end).length;
  const nothingSelected = reportG1Rows.length === 0 && reportG2Rows.length === 0;
  const canDownload = !busy && !g1Invalid && !g2Invalid && !nothingSelected;

  const resetFilters = () => {
    setG1From("");
    setG1To("");
    setG1Undated(true);
    setG2From(G2_REPORT_START_DATE);
    setG2To(G2_REPORT_END_DATE);
    setG2Undated(true);
  };

  return (
    <section className="panel-3d mb-8 p-5 print:hidden sm:p-6">
      {Toast}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-cpbh-navy">Download report</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Choose the dates you want for each table, then download one PDF. Leave a date empty for no limit.
          </p>
        </div>
        <button type="button" className="btn-ghost text-sm" onClick={resetFilters}>
          Reset filters
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <fieldset className="rounded-2xl border border-slate-200/90 bg-white/70 p-4">
          <legend className="px-2 text-sm font-bold text-cpbh-navy">Table G1 — scholars</legend>
          <p className="text-xs text-slate-500">
            Scholars on record at any time between these dates (from mentorship, project and grant dates).
          </p>
          <div className="field mt-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="g1_from">Start date</label>
              <input id="g1_from" type="date" value={g1From} max={g1To || undefined} onChange={(e) => setG1From(e.target.value)} />
            </div>
            <div>
              <label htmlFor="g1_to">End date</label>
              <input id="g1_to" type="date" value={g1To} min={g1From || undefined} onChange={(e) => setG1To(e.target.value)} />
            </div>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={g1Undated}
              onChange={(e) => setG1Undated(e.target.checked)}
            />
            <span>
              Include scholars with no dates on record ({g1UndatedCount} of {g1Rows.length})
            </span>
          </label>
          {g1Invalid ? (
            <p className="mt-2 text-sm font-semibold text-cpbh-cardinal">The G1 start date must be on or before the end date.</p>
          ) : (
            <p className="mt-3 text-sm font-semibold text-cpbh-navy">
              {describeRange(g1From, g1To)} · {reportG1Rows.length} of {g1Rows.length} scholars
            </p>
          )}
        </fieldset>

        <fieldset className="rounded-2xl border border-slate-200/90 bg-white/70 p-4">
          <legend className="px-2 text-sm font-bold text-cpbh-navy">Table G2 — REC events</legend>
          <p className="text-xs text-slate-500">Sessions held between these dates.</p>
          <div className="field mt-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="g2_from">Start date</label>
              <input id="g2_from" type="date" value={g2From} max={g2To || undefined} onChange={(e) => setG2From(e.target.value)} />
            </div>
            <div>
              <label htmlFor="g2_to">End date</label>
              <input id="g2_to" type="date" value={g2To} min={g2From || undefined} onChange={(e) => setG2To(e.target.value)} />
            </div>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={g2Undated}
              onChange={(e) => setG2Undated(e.target.checked)}
            />
            <span>Include events added from the intake form (no session date)</span>
          </label>
          {g2Invalid ? (
            <p className="mt-2 text-sm font-semibold text-cpbh-cardinal">The G2 start date must be on or before the end date.</p>
          ) : (
            <p className="mt-3 text-sm font-semibold text-cpbh-navy">
              {describeRange(g2From, g2To)} · {reportG2Rows.length} of {g2Rows.length} sessions
            </p>
          )}
        </fieldset>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {nothingSelected && !g1Invalid && !g2Invalid
            ? "No rows match these dates. Widen a date range to download."
            : `The PDF will have ${reportG1Rows.length} G1 ${reportG1Rows.length === 1 ? "row" : "rows"} and ${reportG2Rows.length} G2 ${reportG2Rows.length === 1 ? "row" : "rows"}.`}
        </p>
        <button
          type="button"
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!canDownload}
          onClick={() => {
            setBusy(true);
            void downloadRpprPdf({
              filename: "rec-rppr.pdf",
              title: "REC RPPR",
              g1Headers,
              g1Rows: reportG1Rows,
              g1Label: describeRange(g1From, g1To),
              g2Headers,
              g2Rows: reportG2Rows,
              g2Label: describeRange(g2From, g2To),
            })
              .then(() => show("Downloaded rec-rppr.pdf"))
              .catch(() => show("The PDF could not be created. Try again."))
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Preparing PDF…" : "Download report"}
        </button>
      </div>
    </section>
  );
}
