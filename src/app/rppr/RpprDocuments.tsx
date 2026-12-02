"use client";

import { useMemo, useState } from "react";
import { useDemoToast } from "@/components/DemoToast";
import { downloadRpprPdf } from "@/lib/download-table";
import {
  G2_REPORT_END_DATE,
  G2_REPORT_START_DATE,
  filterG2Rows,
  isInvalidDateRange,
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
  g2Headers,
  g2Rows,
}: {
  g1Headers: string[];
  g1Rows: string[][];
  g2Headers: string[];
  g2Rows: string[][];
}) {
  const { show, Toast } = useDemoToast();
  const [busy, setBusy] = useState(false);

  // Table G1 always includes every scholar. Table G2 can be limited by date (optional).
  const [g2From, setG2From] = useState(G2_REPORT_START_DATE);
  const [g2To, setG2To] = useState(G2_REPORT_END_DATE);
  const [g2Undated, setG2Undated] = useState(true);

  const g2Invalid = isInvalidDateRange(g2From, g2To);
  const reportG2Rows = useMemo(
    () => (g2Invalid ? [] : filterG2Rows(g2Rows, { from: g2From || null, to: g2To || null, includeUndated: g2Undated })),
    [g2Rows, g2From, g2To, g2Undated, g2Invalid]
  );
  const canDownload = !busy && !g2Invalid;

  return (
    <section className="panel-3d mb-8 p-5 print:hidden sm:p-6">
      {Toast}
      <div>
        <h2 className="font-display text-xl font-bold text-cpbh-navy">Download report</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          One PDF with every row in Table G1 and the Table G2 sessions in the dates you choose.
        </p>
      </div>

      <fieldset className="mt-5 max-w-2xl rounded-2xl border border-slate-200/90 bg-white/70 p-4">
        <legend className="px-2 text-sm font-bold text-cpbh-navy">Table G2 — REC events (optional dates)</legend>
        <p className="text-xs text-slate-500">
          Only sessions held between these dates. Leave a date empty for no limit.
        </p>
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
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => {
              setG2From(G2_REPORT_START_DATE);
              setG2To(G2_REPORT_END_DATE);
            }}
          >
            Jan 1 – Oct 31, 2026
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => {
              setG2From("");
              setG2To("");
            }}
          >
            All sessions
          </button>
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-0.5" checked={g2Undated} onChange={(e) => setG2Undated(e.target.checked)} />
          <span>Include events added from the intake form (no session date)</span>
        </label>
        {g2Invalid ? (
          <p className="mt-2 text-sm font-semibold text-cpbh-cardinal">The start date must be on or before the end date.</p>
        ) : (
          <p className="mt-3 text-sm font-semibold text-cpbh-navy">
            {describeRange(g2From, g2To)} · {reportG2Rows.length} of {g2Rows.length} sessions
          </p>
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {g2Invalid
            ? "Fix the dates above to download."
            : `The PDF will have ${g1Rows.length} G1 ${g1Rows.length === 1 ? "row" : "rows"} and ${reportG2Rows.length} G2 ${reportG2Rows.length === 1 ? "row" : "rows"}.`}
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
              g1Rows,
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
