import { $, $$, el, table, state, persist, download, announce } from '../common.js';
import { METRICS, ASSESSMENT, format, classify } from '../lib/metrics.js';
import { csv } from '../lib/report.js';

const history = () => state().history;
const chosen = new Set();
const day = (d) => new Date(d).toLocaleString();

function list() {
  const rows = history().map((h, i) => [
    el('input', { type: 'checkbox', checked: chosen.has(i), 'aria-label': `Select ${h.url} ${day(h.date)}`, onchange: (e) => { e.target.checked ? chosen.add(i) : chosen.delete(i); compare(); } }),
    h.url, h.strategy, day(h.date), h.scores.performance ?? '-', ASSESSMENT[h.assessment],
    el('button', { type: 'button', className: 'link', onclick: () => { if (confirm('Delete this saved result?')) { history().splice(i, 1); chosen.clear(); persist(); all(); } } }, 'Delete')]).reverse();
  $('#history').replaceChildren(history().length
    ? table(['Select', 'URL', 'Device', 'Date', 'Performance', 'Assessment', ''], rows, `${history().length} saved results`)
    : el('p', { className: 'muted' }, 'Nothing saved yet. Run a test in the analyzer and it appears here.'));
}

function compare() {
  const picked = [...chosen].sort((a, b) => history()[a].date.localeCompare(history()[b].date)).map((i) => history()[i]);
  const box = $('#comparison');
  if (picked.length !== 2) return box.replaceChildren(el('p', { className: 'muted' }, 'Select two results to compare them. Older is treated as "before".'));
  const [a, b] = picked;
  const blocks = [['Field data for the URL', 'field'], ['Field data for the origin', 'originField'], ['Lab data', 'lab']].map(([title, key]) => {
    const metrics = Object.keys(METRICS).filter((m) => a[key]?.[m] != null && b[key]?.[m] != null);
    if (!metrics.length) return el('p', { className: 'muted' }, `${title}: not available in both results.`);
    return table(['Metric', 'Before', 'After', 'Change'], metrics.map((m) => {
      const diff = b[key][m] - a[key][m];
      return [METRICS[m].label, format(m, a[key][m]), format(m, b[key][m]),
        diff === 0 ? 'No change' : el('span', { className: `badge ${diff < 0 ? 'good' : 'poor'}` }, `${diff < 0 ? 'Improved by' : 'Worse by'} ${format(m, Math.abs(diff))}`)];
    }), title);
  });
  const notes = [];
  if (a.strategy !== b.strategy) notes.push('These results use different devices, so the difference is a device comparison, not progress.');
  if (a.url !== b.url) notes.push('These are two different URLs.');
  box.replaceChildren(el('p', {}, `Before: ${a.url} (${a.strategy}, ${day(a.date)}). After: ${b.url} (${b.strategy}, ${day(b.date)}).`),
    ...notes.map((n) => el('p', { className: 'notice' }, n)), ...blocks);
}

const svg = (tag, attrs, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
};

function trend() {
  const form = $('#trend-form');
  const [series, metric, source] = ['series', 'metric', 'source'].map((n) => form.elements[n].value);
  const points = history().filter((h) => `${h.url} | ${h.strategy}` === series && h[source]?.[metric] != null)
    .sort((x, y) => x.date.localeCompare(y.date)).map((h) => ({ date: h.date, v: h[source][metric] }));
  const box = $('#chart');
  if (points.length < 2) return box.replaceChildren(el('p', { className: 'muted' }, 'A trend needs at least two saved results of the same URL, device and data source.'));
  const max = Math.max(...points.map((p) => p.v), METRICS[metric].good) * 1.1;
  const x = (i) => 50 + (i * 530) / (points.length - 1), y = (v) => 200 - (v / max) * 180;
  const chart = svg('svg', { viewBox: '0 0 600 220', role: 'img', 'aria-label': `${METRICS[metric].label} over ${points.length} results. Values are in the table below.` });
  chart.append(
    svg('line', { x1: 50, x2: 580, y1: y(METRICS[metric].good), y2: y(METRICS[metric].good), class: 'goal' }),
    svg('text', { x: 52, y: y(METRICS[metric].good) - 4 }, `Good: ${format(metric, METRICS[metric].good)}`),
    svg('polyline', { points: points.map((p, i) => `${x(i)},${y(p.v)}`).join(' '), class: 'series' }),
    ...points.map((p, i) => svg('circle', { cx: x(i), cy: y(p.v), r: 4, class: classify(metric, p.v) })));
  box.replaceChildren(chart, table(['Date', METRICS[metric].label], points.map((p) => [day(p.date), format(metric, p.v)]), 'Trend values'));
}

function options() {
  const series = [...new Set(history().map((h) => `${h.url} | ${h.strategy}`))];
  $('#trend-form').elements.series.replaceChildren(...series.map((s) => el('option', { value: s }, s)));
}
function all() { list(); compare(); options(); trend(); }

$('#trend-form').addEventListener('change', trend);
$('#export-json').addEventListener('click', () => download('cwv-history.json', JSON.stringify(history(), null, 2), 'application/json'));
$('#export-csv').addEventListener('click', () => {
  if (!history().length) return announce('There is nothing to export yet.', true);
  download('cwv-history.csv', csv([['url', 'device', 'date', 'source', 'metric', 'value'], ...history().flatMap((h) =>
    [['field_url', h.field], ['field_origin', h.originField], ['lab', h.lab]].flatMap(([src, values]) => Object.entries(values ?? {}).map(([m, v]) => [h.url, h.strategy, h.date, src, METRICS[m].label, v])))]), 'text/csv');
});
$('#clear').addEventListener('click', () => { if (confirm('Delete all saved results?')) { state().history = []; chosen.clear(); persist(); all(); } });
all();
