import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function exportReportToExcel({ sheetName, columns, rows, filename }) {
  const aoa = [columns, ...rows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportReportToPDF({
  title,
  subtitle,
  columns,
  rows,
  summaryLines = [],
  filename,
}) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 18);

  if (subtitle) {
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, 14, 25);
  }

  autoTable(doc, {
    startY: subtitle ? 31 : 24,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [22, 104, 227],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  if (summaryLines.length > 0) {
    const finalY = (doc.lastAutoTable?.finalY || 40) + 8;
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    summaryLines.forEach((line, idx) => {
      doc.text(line, 14, finalY + idx * 6);
    });
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
