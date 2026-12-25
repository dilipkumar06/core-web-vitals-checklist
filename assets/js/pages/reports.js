import { CREDIT } from '../lib/author.js';
import { $, el, state, persist, download, announce } from '../common.js';
import * as report from '../lib/report.js';
import { toPDF } from '../lib/pdf.js';
import { recommend } from '../lib/recommend.js';
import { progress } from '../lib/store.js';

const checks = await (await fetch('../data/checklists/all.json')).json();
const form = $('#report-form');
const history = state().history;
form.elements.result.append(...history.map((h, i) => el('option', { value: i }, `${h.url} | ${h.strategy} | ${new Date(h.date).toLocaleString()}`)).reverse());
if (history.length) form.elements.result.value = history.length - 1;
form.elements.brand.value = state().brand.name ?? '';
form.elements.credit.checked = state().brand.credit !== false;
form.elements.note.value = state().brand.note ?? '';

function current() {
  const i = form.elements.result.value;
  const result = i === '' ? null : history[Number(i)];
  const previous = result && history.filter((h) => h.url === result.url && h.strategy === result.strategy && h.date < result.date).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const device = form.elements.device.value;
  const project = state().projects[state().current];
  const built = report.build({
    result, previous,
    recommendations: result && recommend(result, checks),
    checklist: device ? { ...progress(checks, project.items[device]), device: `${device} (${project.name})` } : null,
    brand: { name: form.elements.brand.value.trim(), note: form.elements.note.value.trim() },
  });
  return { ...built, credit: form.elements.credit.checked ? { text: CREDIT, url: 'https://dilipkumar06.github.io/core-web-vitals-checklist/pages/services.html' } : null };
}

function preview() {
  // bodyHTML escapes every value it receives.
  $('#preview').innerHTML = report.bodyHTML(current()).replace('<h1>', '<h2>').replace('</h1>', '</h2>');
  state().brand = { name: form.elements.brand.value, note: form.elements.note.value, credit: form.elements.credit.checked };
  persist();
}

const FORMATS = {
  pdf: [toPDF, 'application/pdf'], csv: [report.toCSV, 'text/csv'], json: [report.toJSON, 'application/json'],
  md: [report.toMarkdown, 'text/markdown'], html: [report.toHTML, 'text/html'],
};
form.addEventListener('input', preview);
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('click', (e) => {
  const format = e.target.dataset.format;
  if (!format) return;
  if (format === 'print') return print();
  const [make, type] = FORMATS[format];
  download(`core-web-vitals-report.${format}`, make(current()), type);
  announce(`${format.toUpperCase()} report created.`);
});
preview();
