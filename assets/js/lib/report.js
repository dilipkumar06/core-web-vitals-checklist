import { METRICS, RATING, ASSESSMENT, classify, format } from './metrics.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function csv(rows) {
  return rows.map((row) => row.map((v) => {
    let s = String(v ?? '');
    if (s !== '-' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // spreadsheets would run this as a formula
    return `"${s.replace(/"/g, '""')}"`;
  }).join(',')).join('\r\n');
}

export const LIMITATIONS = [
  'Field data comes from the Chrome UX Report: 75th percentile over a rolling 28 days.',
  'Lab data is a single simulated run and varies between tests.',
  'Total Blocking Time is a lab measure and is not INP.',
  'Checklist completion is not a performance score.',
];

// One neutral structure feeds every export format.
export function build({ result, recommendations, checklist, previous, brand = {}, date = new Date().toISOString() }) {
  const sections = [];
  const meta = [['Website', result?.url ?? 'Not analysed'], ['Device', result?.strategy ?? '-'],
    ['Analysis date', result?.date ?? '-'], ['Report date', date], ['Data source', result?.source ?? 'Manual checklist']];
  if (result) {
    meta.push(['Core Web Vitals assessment', `${ASSESSMENT[result.assessment]} (${result.fieldScope} field data)`]);
    const rows = [];
    for (const [group, values] of [['Field (URL)', result.field], ['Field (origin)', result.originField], ['Lab', result.lab]]) {
      for (const [k, v] of Object.entries(values ?? {})) rows.push([group, METRICS[k].label, format(k, v), RATING[classify(k, v)]]);
    }
    sections.push({ title: 'Measurements', head: ['Source', 'Metric', 'Value', 'Rating'], rows });
    const scores = Object.entries(result.scores);
    if (scores.length) sections.push({ title: 'Lighthouse scores (lab)', head: ['Category', 'Score out of 100'], rows: scores });
  }
  if (result && previous) {
    const rows = Object.keys(result.lab).filter((k) => previous.lab?.[k] != null)
      .map((k) => [METRICS[k].label, format(k, previous.lab[k]), format(k, result.lab[k])]);
    sections.push({ title: `Before and after (lab, ${previous.date.slice(0, 10)})`, head: ['Metric', 'Before', 'After'], rows });
  }
  if (recommendations) {
    const rows = (list) => list.map((r) => [r.priority, r.checkId, r.issue, r.action]);
    sections.push({ title: 'Issues detected by audit', head: ['Priority', 'Check', 'Finding', 'Action'], rows: rows(recommendations.detected) });
    sections.push({ title: 'Suggested manual checks', head: ['Priority', 'Check', 'Reason', 'Action'], rows: rows(recommendations.general) });
  }
  if (checklist) {
    meta.push(['Checklist completion', `${checklist.done} of ${checklist.total} (${checklist.percent}%) on ${checklist.device}`]);
    sections.push({ title: 'Critical checks still open', head: ['Check', 'Title'], rows: checklist.critical.map((c) => [c.id, c.title]) });
  }
  return { title: 'Core Web Vitals report', brand, meta, sections, notes: LIMITATIONS };
}

export const toJSON = (r) => JSON.stringify(r, null, 2);

export const toCSV = (r) => csv([
  ...(r.brand.name ? [['Prepared by', r.brand.name]] : []), ...r.meta, [],
  ...r.sections.flatMap((s) => [[s.title], s.head, ...s.rows, []]),
  ['Limitations'], ...r.notes.map((n) => [n]), ...(r.credit ? [[], [r.credit.text, r.credit.url]] : []),
]);

const md = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').replace(/</g, '&lt;');
export const toMarkdown = (r) => [
  `# ${r.title}`, ...(r.brand.name ? ['', `Prepared by ${md(r.brand.name)}`] : []), '',
  ...r.meta.map(([k, v]) => `- ${k}: ${md(v)}`), '',
  ...r.sections.flatMap((s) => [`## ${s.title}`, '', ...(s.rows.length
    ? [`| ${s.head.join(' | ')} |`, `|${s.head.map(() => '---').join('|')}|`, ...s.rows.map((row) => `| ${row.map(md).join(' | ')} |`)]
    : ['None.']), '']),
  '## Limitations', '', ...r.notes.map((n) => `- ${n}`), '', ...(r.credit ? [`${r.credit.text} [Professional assistance](${r.credit.url})`, ''] : []),
].join('\n');

export const bodyHTML = (r) => `<h1>${esc(r.title)}</h1>${r.brand.name ? `<p><strong>Prepared by ${esc(r.brand.name)}</strong> ${esc(r.brand.note)}</p>` : ''}
<dl>${r.meta.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
${r.sections.map((s) => `<h2>${esc(s.title)}</h2>${s.rows.length ? `<table><thead><tr>${s.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>None.</p>'}`).join('')}
<h2>Limitations</h2><ul>${r.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
${r.credit ? `<p class="credit">${esc(r.credit.text)} <a href="${esc(r.credit.url)}">Professional assistance</a></p>` : ''}`;

export const toHTML = (r) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.title)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:32px auto;padding:0 16px;color:#111}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}dt{font-weight:600}dd{margin:0 0 6px}</style></head><body>${bodyHTML(r)}</body></html>`;
