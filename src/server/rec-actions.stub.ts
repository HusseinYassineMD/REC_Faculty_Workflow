/** No-op stubs for static export. Prefer redirecting github.io to the live Vercel app. */

const LIVE = "https://rec-faculty-workflow.vercel.app/";
const SAVE_HINT = `Please use the live app to save changes: ${LIVE}`;

type Saved = { error: string } | { ok: true };
type IntakeResult = { error: string } | { href: string };

export async function updateScholarRecord(_id: number, _formData: FormData): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function deleteScholarRecord(_id: number): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function updateFacultyRecord(_id: number, _formData: FormData): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function deleteFacultyRecord(_id: number): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function updateProgramRecord(_id: number, _formData: FormData): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function deleteProgramRecord(_id: number): Promise<Saved> {
  return { error: SAVE_HINT };
}

export async function saveIntake(_formData: FormData): Promise<IntakeResult> {
  return { error: SAVE_HINT };
}

export async function importExcelRoster(_sheets: unknown): Promise<IntakeResult> {
  return { error: SAVE_HINT };
}

export async function saveScholar(_formData: FormData) {
  throw new Error("Not available on static demo site");
}

export async function saveFaculty(_formData: FormData) {
  throw new Error("Not available on static demo site");
}

export async function saveProgram(_formData: FormData) {
  throw new Error("Not available on static demo site");
}

export async function exportCsvAction() {
  throw new Error("Not available on static demo site");
}

export async function syncDashboardAction() {
  throw new Error("Not available on static demo site");
}

export async function saveReportSnapshot(_formData: FormData) {
  throw new Error("Not available on static demo site");
}
