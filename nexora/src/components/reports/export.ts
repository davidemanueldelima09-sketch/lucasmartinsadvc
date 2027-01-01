/** Geração de arquivos XLSX (exceljs) e PDF (jsPDF + autotable) com cabeçalho NEXORA. */
import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { formatCell, type ReportTable } from "./table";

export type ExportMeta = { orgName: string; from: string; to: string; generatedAt?: Date };

const period = (m: ExportMeta) => `${formatCell(m.from, "date")} a ${formatCell(m.to, "date")}`;

export async function buildXlsx(table: ReportTable, meta: ExportMeta): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "NEXORA";
  wb.created = meta.generatedAt ?? new Date();
  const ws = wb.addWorksheet(table.title.slice(0, 31));
  const span = Math.max(table.columns.length, 2);

  ws.addRow(["NEXORA"]).font = { bold: true, size: 16, color: { argb: "FFFF168D" } };
  ws.addRow([table.title]).font = { bold: true, size: 13 };
  ws.addRow([`${meta.orgName} · Período: ${period(meta)}`]).font = { size: 10, color: { argb: "FF6B6B70" } };
  ws.addRow([`Gerado em ${(meta.generatedAt ?? new Date()).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`]).font = { size: 9, color: { argb: "FF9A9A9F" } };
  for (let r = 1; r <= 4; r++) ws.mergeCells(r, 1, r, span);
  ws.addRow([]);

  const header = ws.addRow(table.columns.map((c) => c.label));
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B0B0D" } };
    cell.alignment = { vertical: "middle" };
  });

  const write = (row: Record<string, string | number | null>, bold = false) => {
    const r = ws.addRow(table.columns.map((c) => {
      const v = row[c.key];
      if (v === null || v === undefined) return null;
      if (c.format === "date" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(`${v.slice(0, 10)}T12:00:00`);
      return v;
    }));
    table.columns.forEach((c, i) => {
      const cell = r.getCell(i + 1);
      if (c.format === "money") cell.numFmt = '"R$" #,##0.00;[Red]-"R$" #,##0.00';
      if (c.format === "number") cell.numFmt = "#,##0.###";
      if (c.format === "date") cell.numFmt = "dd/mm/yyyy";
      if (bold) cell.font = { bold: true };
    });
  };
  table.rows.forEach((row) => write(row));
  if (table.totals) write(table.totals, true);

  ws.columns.forEach((col, i) => {
    const c = table.columns[i];
    const longest = Math.max(c?.label.length ?? 10, ...table.rows.slice(0, 500).map((r) => formatCell(r[c?.key ?? ""], c?.format).length));
    col.width = Math.min(48, Math.max(12, longest + 2));
  });
  ws.views = [{ state: "frozen", ySplit: 6 }];

  const ab = await wb.xlsx.writeBuffer();
  return Buffer.from(ab as ArrayBuffer);
}

export function buildPdf(table: ReportTable, meta: ExportMeta): Buffer {
  const doc = new jsPDF({ orientation: table.columns.length > 4 ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(11, 11, 13);
  doc.rect(0, 0, w, 64, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("NEXORA", 40, 38);
  doc.setFillColor(255, 22, 141);
  doc.circle(112, 30, 3.5, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(meta.orgName, w - 40, 30, { align: "right" });
  doc.text(`Período: ${period(meta)}`, w - 40, 44, { align: "right" });

  doc.setTextColor(11, 11, 13);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(table.title, 40, 96);

  const body = table.rows.map((r) => table.columns.map((c) => formatCell(r[c.key], c.format)));
  autoTable(doc, {
    startY: 112,
    head: [table.columns.map((c) => c.label)],
    body,
    foot: table.totals ? [table.columns.map((c) => (table.totals![c.key] === undefined ? "" : formatCell(table.totals![c.key], c.format)))] : undefined,
    styles: { font: "helvetica", fontSize: 9, cellPadding: 6, textColor: [11, 11, 13], lineColor: [231, 231, 229], lineWidth: 0.5 },
    headStyles: { fillColor: [11, 11, 13], textColor: [255, 255, 255], fontStyle: "bold" },
    footStyles: { fillColor: [247, 247, 246], textColor: [11, 11, 13], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 250, 249] },
    columnStyles: Object.fromEntries(table.columns.map((c, i) => [i, c.format && c.format !== "text" && c.format !== "date" ? { halign: "right" as const } : {}])),
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      const h = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(154, 154, 159);
      doc.text(`Gerado pelo NEXORA em ${(meta.generatedAt ?? new Date()).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`, 40, h - 20);
      doc.text(`Página ${doc.getNumberOfPages()}`, w - 40, h - 20, { align: "right" });
    },
  });
  if (!table.rows.length) {
    doc.setFontSize(10);
    doc.setTextColor(107, 107, 112);
    doc.text("Sem dados no período selecionado.", 40, 160);
  }
  return Buffer.from(doc.output("arraybuffer"));
}
