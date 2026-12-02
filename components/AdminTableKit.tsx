'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { FileSpreadsheet, FileText, X } from 'lucide-react';

export type ExportColumn<T> = { label: string; value: (row: T) => string | number | null | undefined };

/* ── real .xlsx writer (one sheet, inline strings, stored zip — no library needed) ── */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

function zip(files: { name: string; data: string }[]) {
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true); local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true); cen.setUint32(24, data.length, true); cen.setUint16(28, name.length, true); cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const colName = (i: number) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

export function downloadExcel<T>(rows: T[], cols: ExportColumn<T>[], filename: string, sheet = 'Sheet1') {
  const cell = (v: unknown, r: number, c: number, head = false) => {
    const ref = `${colName(c)}${r}`;
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${head ? ' s="1"' : ''}><is><t xml:space="preserve">${esc(String(v ?? ''))}</t></is></c>`;
  };
  const sheetRows = [`<row r="1">${cols.map((c, i) => cell(c.label, 1, i, true)).join('')}</row>`,
    ...rows.map((row, ri) => `<row r="${ri + 2}">${cols.map((c, i) => cell(c.value(row), ri + 2, i)).join('')}</row>`)];
  const widths = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(48, Math.max(12, c.label.length + 4))}" customWidth="1"/>`).join('');
  const blob = zip([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheet.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>' },
    { name: 'xl/worksheets/sheet1.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${sheetRows.join('')}</sheetData></worksheet>` },
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Opens a print-ready table; the browser's print dialog saves it as PDF. */
export function downloadPdf<T>(rows: T[], cols: ExportColumn<T>[], title: string) {
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow pop-ups for this site to download the PDF.'); return; }
  const date = new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font: 10px/1.35 -apple-system, 'Segoe UI', Arial, sans-serif; color: #111; margin: 0; }
    h1 { font-size: 16px; margin: 0 0 2px; } p { margin: 0 0 10px; color: #555; }
    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ccc; padding: 4px 6px; text-align: left; vertical-align: top; word-break: break-word; }
    th { background: #efeafc; font-weight: 700; } tr:nth-child(even) td { background: #faf9fe; }
  </style></head><body><h1>RAKVIH Digital · ${esc(title)}</h1><p>${rows.length} records · exported ${esc(date)}</p>
  <table><thead><tr>${cols.map(c => `<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r => `<tr>${cols.map(c => `<td>${esc(String(c.value(r) ?? ''))}</td>`).join('')}</tr>`).join('')}
  </tbody></table><script>window.onload = () => { window.focus(); window.print(); };<\/script></body></html>`);
  w.document.close();
}

export function ExportButtons<T>({ rows, cols, filename, title }: { rows: T[]; cols: ExportColumn<T>[]; filename: string; title: string }) {
  const stamp = new Date().toISOString().slice(0, 10);
  return (
    <div className="adm-export">
      <button type="button" onClick={() => downloadExcel(rows, cols, `${filename}-${stamp}`, title)} disabled={!rows.length}><FileSpreadsheet size={15} /> Excel</button>
      <button type="button" onClick={() => downloadPdf(rows, cols, title)} disabled={!rows.length}><FileText size={15} /> PDF</button>
    </div>
  );
}

/** Centred popup for the "View" details of a row. */
export function AdminModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="adm-modal" aria-label={title} onClose={onClose} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="adm-modal-in">
        <header className="adm-modal-head"><h2>{title}</h2><button type="button" aria-label="Close" onClick={() => ref.current?.close()}><X size={18} /></button></header>
        <div className="adm-modal-body">{children}</div>
      </div>
    </dialog>
  );
}
