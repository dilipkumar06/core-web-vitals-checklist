// Small text PDF writer using the built-in Helvetica fonts. Characters outside Latin-1 become "?".
const clean = (s) => String(s ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/[\u2013\u2014]/g, '-').replace(/\r?\n/g, ' ').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
const escapePdf = (s) => s.replace(/[\\()]/g, '\\$&');

export function wrap(text, size, width) {
  const max = Math.max(8, Math.floor(width / (size * 0.52)));
  const lines = [''];
  for (let word of clean(text).split(' ')) {
    while (word.length > max) { lines.push(word.slice(0, max)); word = word.slice(max); }
    const last = lines.length - 1;
    if (!lines[last]) lines[last] = word;
    else if (lines[last].length + word.length + 1 <= max) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines.filter(Boolean);
}

export function toPDF(report) {
  const pages = [];
  let ops = [], y = 0;
  const newPage = () => { if (ops.length) pages.push(ops); ops = []; y = 800; };
  const line = (text, { size = 10, bold = false, x = 40, gap = 4 } = {}) => {
    if (y < 50) newPage();
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET`);
    y -= size + gap;
  };
  const para = (text, o = {}) => wrap(text, o.size ?? 10, 515 - ((o.x ?? 40) - 40)).forEach((l) => line(l, o));
  newPage();
  para(report.title, { size: 18, bold: true, gap: 8 });
  if (report.brand.name) para(`Prepared by ${report.brand.name}. ${report.brand.note ?? ''}`);
  y -= 6;
  report.meta.forEach(([k, v]) => para(`${k}: ${v}`));
  for (const s of report.sections) {
    y -= 10;
    if (y < 90) newPage();
    para(s.title, { size: 13, bold: true, gap: 6 });
    if (!s.rows.length) para('None.');
    for (const row of s.rows) {
      para(row.slice(0, 3).join('  |  '), { bold: true });
      if (row.length > 3) para(row.slice(3).join(' '), { x: 52 });
      y -= 3;
    }
  }
  y -= 10;
  para('Limitations', { size: 13, bold: true, gap: 6 });
  report.notes.forEach((n) => para(`- ${n}`));
  if (report.credit) { y -= 8; para(report.credit.text); para(report.credit.url); }
  pages.push(ops);

  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids = [];
  pages.forEach((p, i) => {
    const stream = [...p, `BT /F1 8 Tf 500 25 Td (Page ${i + 1} of ${pages.length}) Tj ET`].join('\n');
    const content = objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${content} 0 R >>`));
  });
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`;

  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => { const at = out.length; out += `${i + 1} 0 obj\n${body}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
