import recEvents from "@/data/rec-events.json";
import type { FacultyRow, ProgramRow, ScholarRow } from "./types";

/**
 * Open questions from the annotated G1 template.
 * Shown in red brackets in the app; omitted from the NIH PDF/CSV export.
 */
export const OPEN_QUESTIONS = {
  currentOrPast:
    "Allow for this record to be updated with a timestamp capturing date of change",
  scholarOrTrainee: "definition of a scholar is X and trainee is Y — confirm with HY",
  researchArea: "succinct description <60 characters",
  progress: "succinct recap of significant milestones",
  adrc: "mentored or funded by ADRC",
  adrd: "to be defined — what is included and what is not included in the ADRD field",
} as const;

/** NACC Table G1 column headers (RL5 REC G1/G2 template). Exact NIH labels. */
export const TABLE_G1_HEADERS = [
  "Last name, First name",
  "Current or Past Trainee",
  "Scholar or Trainee",
  "Level of Training",
  "Area of Research",
  "Progress",
  "Currently Affiliated with an ADRC?",
  "Working/ collaborating within the ADRD field?",
] as const;

/** Parallel to TABLE_G1_HEADERS. Null means no open question on that column. */
export const TABLE_G1_QUESTIONS: (string | null)[] = [
  null,
  OPEN_QUESTIONS.currentOrPast,
  OPEN_QUESTIONS.scholarOrTrainee,
  null,
  OPEN_QUESTIONS.researchArea,
  OPEN_QUESTIONS.progress,
  OPEN_QUESTIONS.adrc,
  OPEN_QUESTIONS.adrd,
];

export const TABLE_G2_HEADERS = [
  "Event, Date(s), Sponsors",
  "Brief Description, Intended Audience",
  "Attendance",
  "Platform, Advertising, Access",
  "Other Information",
] as const;

/** REC Speaker Series sessions mapped onto the NACC Table G2 columns. */
export const TABLE_G2_ROWS: string[][] = recEvents as string[][];

/** Calendar year covered by the downloadable G2 report. */
export const G2_REPORT_YEAR = 2026;

/** This year's sessions only: Jan 1 – Oct 31, 2026 (inclusive). */
export const G2_REPORT_START_DATE = "2026-01-01";
export const G2_REPORT_END_DATE = "2026-10-31";
export const G2_REPORT_LABEL = "Jan 1 – Oct 31, 2026";

/**
 * Keep only G2 sessions dated 2026-01-01–2026-10-31. The session date sits in
 * the first column ("Title — 2026-01-09. Presented by …"). Rows with no date
 * (events added from the intake form) are kept, since their date cannot be told.
 */
export function g2RowsForYear(rows: string[][], year: number = G2_REPORT_YEAR): string[][] {
  return rows.filter((row) => {
    const match = (row[0] ?? "").match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (!match) return true;
    const date = match[1];
    if (year === G2_REPORT_YEAR) return date >= G2_REPORT_START_DATE && date <= G2_REPORT_END_DATE;
    return Number(date.slice(0, 4)) === year;
  });
}

/** Primary name: sessions in the downloadable report range (Jan 1 – Oct 31, 2026). */
export function g2RowsInReportRange(rows: string[][]): string[][] {
  return g2RowsForYear(rows, G2_REPORT_YEAR);
}

/* ---------- Report date filters (chosen by the user before downloading) ---------- */

const ISO_DATE = /\b(\d{4}-\d{2}-\d{2})\b/;

/** First YYYY-MM-DD found in a value, or null. */
export function isoDateOf(value: string | null | undefined): string | null {
  return (value ?? "").match(ISO_DATE)?.[1] ?? null;
}

/** Date of a G2 session, read from the first column ("Title — 2026-01-09. Presented by …"). */
export function g2SessionDate(row: string[]): string | null {
  return isoDateOf(row[0]);
}

export type DatePeriod = { start: string | null; end: string | null };

/**
 * The period a scholar is on record, from the dates we hold: the earliest start and the
 * latest end across mentorship, project and grant dates. A start with no end is treated as
 * still ongoing. No dates at all → { start: null, end: null }.
 */
export function scholarPeriod(r: ScholarRow): DatePeriod {
  const starts = [r.mentorship_start_date, r.project_start_date, r.grant_start_date]
    .map(isoDateOf)
    .filter((d): d is string => Boolean(d));
  const ends = [r.mentorship_end_date, r.project_end_date, r.grant_end_date]
    .map(isoDateOf)
    .filter((d): d is string => Boolean(d));
  return {
    start: starts.length ? starts.reduce((a, b) => (a < b ? a : b)) : null,
    end: ends.length ? ends.reduce((a, b) => (a > b ? a : b)) : null,
  };
}

export type ReportDateFilter = {
  /** YYYY-MM-DD, inclusive. Empty/null = no lower limit. */
  from: string | null;
  /** YYYY-MM-DD, inclusive. Empty/null = no upper limit. */
  to: string | null;
  /** Keep rows we hold no date for (otherwise they are left out). */
  includeUndated: boolean;
};

/** True when the filter has a start after its end. */
export function isInvalidDateRange(from: string | null, to: string | null): boolean {
  return Boolean(from && to && from > to);
}

/** G2: keep sessions whose date falls between from and to (inclusive). */
export function filterG2Rows(rows: string[][], filter: ReportDateFilter): string[][] {
  return rows.filter((row) => {
    const date = g2SessionDate(row);
    if (!date) return filter.includeUndated;
    if (filter.from && date < filter.from) return false;
    if (filter.to && date > filter.to) return false;
    return true;
  });
}

/**
 * G1: keep scholars whose period overlaps from–to. `periods` is parallel to `rows`.
 * Scholars with no dates on record follow `includeUndated`.
 */
export function filterG1Rows(rows: string[][], periods: DatePeriod[], filter: ReportDateFilter): string[][] {
  return rows.filter((_, i) => {
    const p = periods[i] ?? { start: null, end: null };
    if (!p.start && !p.end) return filter.includeUndated;
    // Open-ended on either side when only one date is known.
    if (filter.from && p.end && p.end < filter.from) return false;
    if (filter.to && p.start && p.start > filter.to) return false;
    return true;
  });
}

export const SCHOLAR_DEFINITION =
  "REC Scholars: early career investigators selected by the ADRC for structured educational programming and comprehensive ADRD mentorship (often 3–5 years tracking).";

export const TRAINEE_DEFINITION =
  "REC Trainees: students or investigators in self-selected training with ADRC REC programming; may be in an ADRC or affiliate lab but not in a formal Scholar cohort.";

function isCurrent(r: ScholarRow): boolean {
  return r.current_or_past.toLowerCase().startsWith("current");
}

function scholarTypeRank(r: ScholarRow): number {
  const t = r.scholar_or_trainee.toLowerCase();
  if (t.includes("scholar")) return 0;
  if (t.includes("trainee")) return 1;
  return 2;
}

/** Active → Past; then Scholar → Trainee; then last name A→Z. */
export function sortScholarsForTableG1(rows: ScholarRow[]): ScholarRow[] {
  return [...rows].sort((a, b) => {
    const c = Number(isCurrent(b)) - Number(isCurrent(a));
    if (c !== 0) return c;
    const t = scholarTypeRank(a) - scholarTypeRank(b);
    if (t !== 0) return t;
    return a.last_name.localeCompare(b.last_name, undefined, { sensitivity: "base" });
  });
}

export function formatCurrentOrPastTrainee(r: ScholarRow): string {
  const status = (r.current_or_past ?? "").trim();
  if (r.cohort_year?.trim()) {
    const year = r.cohort_year.trim();
    return status ? `${status} (${year})` : year;
  }
  if (r.mentorship_start_date || r.mentorship_end_date) {
    const start = r.mentorship_start_date ?? "";
    const end = r.mentorship_end_date ?? "";
    const range = `${start}${start && end ? "–" : ""}${end}`;
    return status ? `${status} (${range})` : range;
  }
  return status;
}

export function formatScholarOrTraineeLabel(r: ScholarRow): string {
  const t = r.scholar_or_trainee.toLowerCase();
  if (t.includes("scholar")) return "REC Scholar";
  if (t.includes("trainee")) return "Trainee";
  return r.scholar_or_trainee;
}

export function truncateResearchArea(text: string | null | undefined, max = 60): string {
  const s = (text ?? "").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

export function yesNoCell(value: number | null | undefined): string {
  if (value === 1) return "Yes";
  if (value === 0) return "No";
  return "";
}

export function scholarToTableG1Row(r: ScholarRow): string[] {
  return [
    `${r.last_name}, ${r.first_name}`.replace(/^,\s*|,\s*$/g, "").trim(),
    formatCurrentOrPastTrainee(r),
    formatScholarOrTraineeLabel(r),
    r.training_level ?? "",
    truncateResearchArea(r.research_area),
    r.progress ?? "",
    yesNoCell(r.adrc_affiliated),
    yesNoCell(r.adrd_field),
  ];
}

export function facultyToExportRow(f: FacultyRow): string[] {
  return [
    f.last_name + (f.executive_committee ? "*" : ""),
    f.first_name,
    f.title ?? "",
    f.institution_department ?? "",
    f.theme ?? "",
    f.research_area ?? "",
  ];
}

export function programToExportRow(p: ProgramRow): string[] {
  return [
    p.program,
    p.trainees_per_year ?? "",
    p.minority_researchers ?? "",
    p.focus ?? "",
    p.preceptor ?? "",
    p.notes ?? "",
  ];
}

export const FACULTY_VIEW_HEADERS = [
  "Last name",
  "First name",
  "Title",
  "Institution / department",
  "Theme",
  "Research area",
  "Executive committee",
];

export const PROGRAM_VIEW_HEADERS = [
  "Program",
  "Trainees / year",
  "% minority researchers",
  "Focus",
  "Preceptor",
  "Notes",
];

/** Overview roster columns only — Table G1 stays on TABLE_G1_HEADERS. */
export const SCHOLAR_VIEW_HEADERS = [
  "Last name",
  "First name",
  "Current / past",
  "Level",
  "Research area",
  "Mentors",
  "ADRC affiliated",
  "ADRD field",
];

export function scholarToViewRow(r: ScholarRow): string[] {
  return [
    r.last_name,
    r.first_name,
    formatCurrentOrPastTrainee(r),
    r.training_level ?? "",
    r.research_area ?? "",
    (r.mentors ?? "").trim(),
    yesNoCell(r.adrc_affiliated),
    yesNoCell(r.adrd_field),
  ];
}
