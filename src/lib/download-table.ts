export function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escape = (cell: string) => {
    const value = String(cell ?? "").replace(/"/g, '""');
    return /[",\n]/.test(value) ? `"${value}"` : value;
  };
  const lines = [headers.map(escape).join(","), ...rows.map((row) => row.map(escape).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "application/octet-stream" });
  saveBlob(filename, blob);
}

// jsPDF's built-in fonts only cover Latin text; Greek letters (e.g. "PDGFRβ") would print garbled.
const GREEK: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", θ: "theta",
  λ: "lambda", μ: "mu", π: "pi", σ: "sigma", τ: "tau", φ: "phi", ω: "omega",
};
function pdfText(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/[α-ωΑ-Ω]/g, (c) => GREEK[c] ?? "")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/g, "");
}

export async function downloadRpprPdf(doc: {
  filename: string;
  title: string;
  g1Headers: string[];
  g1Rows: string[][];
  /** Shown in the G1 heading, e.g. "Jan 1, 2026 – Oct 31, 2026". Omitted for "All dates". */
  g1Label?: string;
  g2Headers: string[];
  g2Rows: string[][];
  g2Year?: number;
  g2Label?: string;
}) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });
  const margin = 36;
  const navy: [number, number, number] = [26, 39, 68];

  const drawTable = (heading: string, headers: string[], rows: string[][], startY: number) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...navy);
    pdf.text(pdfText(heading), margin, startY);
    const empty = rows.length === 0;
    autoTable(pdf, {
      startY: startY + 10,
      head: [headers.map(pdfText)],
      body: empty
        ? [["No rows in the selected date range.", ...headers.slice(1).map(() => "")]]
        : rows.map((row) => row.map(pdfText)),
      margin: { left: margin, right: margin },
      styles: {
        font: "helvetica",
        fontSize: 7,
        cellPadding: 3,
        overflow: "linebreak",
        textColor: navy,
        lineColor: [213, 219, 230],
        lineWidth: 0.4,
      },
      headStyles: { fillColor: navy, textColor: 255, fontStyle: "bold", fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 247, 251] },
    });
  };

  const withLabel = (base: string, label?: string) =>
    label && label !== "All dates" ? `${base} (${label})` : base;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.setTextColor(...navy);
  pdf.text(pdfText(doc.title), margin, 40);
  drawTable(
    withLabel("Table G1. Summary table of REC SCHOLARS and TRAINEES", doc.g1Label),
    doc.g1Headers,
    doc.g1Rows,
    64
  );
  pdf.addPage();
  drawTable(
    withLabel("Table G2. Summary table of REC EVENTS", doc.g2Label ?? (doc.g2Year ? String(doc.g2Year) : undefined)),
    doc.g2Headers,
    doc.g2Rows,
    40
  );
  pdf.save(doc.filename);
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}
