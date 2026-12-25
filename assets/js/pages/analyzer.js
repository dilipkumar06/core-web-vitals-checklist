import { $, $$, el, table, metricCards, state, persist, download, readFile, announce } from '../common.js';
import { analyze, parse } from '../lib/psi.js';
import { normalizeUrl, parseList, runQueue } from '../lib/urls.js';
import { recommend } from '../lib/recommend.js';
import { addHistory } from '../lib/store.js';
import { ASSESSMENT, classify, format, METRICS } from '../lib/metrics.js';
import { csv } from '../lib/report.js';

const checks = await (await fetch('../data/checklists/all.json')).json();
const KEY = 'cwv-psi-key';
const keyInput = $('#key'), remember = $('#remember');
try { keyInput.value = localStorage.getItem(KEY) ?? ''; remember.checked = Boolean(keyInput.value); } catch { /* no storage */ }
function storeKey() {
  try { if (remember.checked && keyInput.value) localStorage.setItem(KEY, keyInput.value.trim()); else localStorage.removeItem(KEY); } catch { /* no storage */ }
}
keyInput.addEventListener('change', storeKey);
remember.addEventListener('change', storeKey);

let controller;
const busy = (on) => {
  $('#loading').hidden = !on;
  $('#cancel').hidden = !on;
  $$('#single button[type=submit], #bulk button[type=submit]').forEach((b) => { b.disabled = on; });
};
$('#cancel').addEventListener('click', () => controller?.abort());

function keep(result) { addHistory(state(), result); persist(); }

function recTable(list, caption) {
  if (!list.length) return el('p', { className: 'muted' }, `${caption}: none.`);
  return table(['Priority', 'Finding and evidence', 'Metric', 'Difficulty', 'Action and verification', 'Check'], list.map((r) => [
    r.priority, el('div', {}, r.issue, el('small', {}, r.evidence)), r.metric, r.difficulty,
    el('div', {}, r.action, el('small', {}, `Verify: ${r.verify}`)), el('a', { href: `checklist.html#${r.checkId}` }, r.checkId)]), caption);
}

function show(result) {
  const box = $('#results');
  const rec = recommend(result, checks);
  const section = (title, values, empty) => [el('h3', {}, title), values && Object.keys(values).length ? metricCards(values) : el('p', { className: 'muted' }, empty)];
  box.replaceChildren(
    el('h2', {}, 'Results'),
    el('p', {}, el('strong', {}, result.url), ` | ${result.strategy} | ${new Date(result.date).toLocaleString()} | ${result.source}`),
    el('p', { className: `assessment ${result.assessment}` }, `Core Web Vitals assessment: ${ASSESSMENT[result.assessment]}`),
    ...section('Field data for this URL (real users, 75th percentile, 28 days)', result.field, 'Not enough real-user data for this URL.'),
    ...section('Field data for the whole origin', result.originField, 'No origin-level data.'),
    ...section('Lab data (one simulated run)', result.lab, 'No lab data in this response.'),
    Object.keys(result.scores).length ? table(['Category', 'Score / 100'], Object.entries(result.scores), 'Lighthouse scores. These are not the Core Web Vitals assessment.') : '',
    el('h3', {}, 'Recommendations'),
    recTable(rec.detected, 'Detected by the audit'),
    recTable(rec.general, 'Suggested manual checks for metrics above the good threshold'),
    el('p', {}, el('a', { href: 'reports.html' }, 'Create a report from this result'), ' | ', el('a', { href: 'compare.html' }, 'Compare with earlier results'), ' | ', el('a', { href: 'budget.html' }, 'Check against a budget')),
  );
  box.focus();
}

$('#single').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = normalizeUrl($('#url').value);
  if (!url) return announce('Enter a public http or https address, such as https://example.com.', true);
  controller = new AbortController();
  busy(true); announce('Testing with PageSpeed Insights. This can take up to a minute.');
  try {
    const result = await analyze(url, { strategy: $('#strategy').value, key: keyInput.value.trim(), signal: controller.signal });
    keep(result); show(result); announce('Done. The result was saved to your history.');
  } catch (err) { announce(err.message, true); }
  busy(false);
});

$('#import-psi').addEventListener('change', async (e) => {
  try {
    const raw = await readFile(e.target, 15_000_000);
    if (!raw) return;
    const data = JSON.parse(raw);
    const strategy = data.lighthouseResult?.configSettings?.formFactor ?? $('#strategy').value;
    const result = parse(data, { strategy });
    keep(result); show(result); announce('Imported and saved to your history.');
  } catch (err) { announce(err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message, true); }
});

$('#manual').addEventListener('input', () => {
  const values = {};
  if ($('#m-lcp').value !== '') values.lcp = Number($('#m-lcp').value) * 1000;
  if ($('#m-inp').value !== '') values.inp = Number($('#m-inp').value);
  if ($('#m-cls').value !== '') values.cls = Number($('#m-cls').value);
  $('#manual-result').replaceChildren(metricCards(values));
});

let jobs = [], sortBy = 'url', sortDown = false;
const value = (job, k) => job.result?.field?.[k] ?? job.result?.lab?.[k];
function drawBulk() {
  const only = $('#bulk-filter').value;
  const rows = jobs.filter((j) => !only || (only === 'failed-cwv' ? j.result?.assessment === 'failed' : j.status === only || (only !== 'failed' && j.result?.assessment === only)));
  const sorted = [...rows].sort((a, b) => {
    const pick = (j) => (sortBy === 'url' ? j.url : sortBy === 'score' ? j.result?.scores.performance ?? -1 : value(j, sortBy) ?? Infinity);
    const x = pick(a), y = pick(b);
    return (x < y ? -1 : x > y ? 1 : 0) * (sortDown ? -1 : 1);
  });
  const header = (k, label) => el('button', { type: 'button', className: 'link', onclick: () => { sortDown = sortBy === k && !sortDown; sortBy = k; drawBulk(); } }, label);
  const cell = (j, k) => {
    const v = value(j, k);
    if (v == null) return '-';
    return el('span', { className: `badge ${classify(k, v)}` }, `${format(k, v)} ${j.result.field?.[k] != null ? 'field' : 'lab'}`);
  };
  $('#bulk-table').replaceChildren(jobs.length ? table(
    [header('url', 'URL'), 'State', header('score', 'Performance'), header('lcp', 'LCP'), header('inp', 'INP'), header('cls', 'CLS'), 'Assessment'],
    sorted.map((j) => [j.url, j.error || j.status, j.result?.scores.performance ?? '-', cell(j, 'lcp'), cell(j, 'inp'), cell(j, 'cls'), j.result ? ASSESSMENT[j.result.assessment] : '-']),
    `${jobs.filter((j) => j.status === 'done').length} of ${jobs.length} finished`) : el('p', { className: 'muted' }, 'No bulk run yet.'));
  $('#bulk-export').disabled = !jobs.some((j) => j.result);
  $('#bulk-retry').disabled = !jobs.some((j) => j.status === 'failed' || j.status === 'cancelled');
}

async function bulk(urls) {
  controller = new AbortController();
  busy(true); announce(`Testing ${urls.length} URLs one at a time.`);
  const previous = jobs.filter((j) => j.status === 'done' && !urls.includes(j.url));
  const run = await runQueue(urls, (url) => analyze(url, { strategy: $('#bulk-strategy').value, key: keyInput.value.trim(), signal: controller.signal }),
    { signal: controller.signal, onUpdate: (current) => { jobs = [...previous, ...current]; drawBulk(); } });
  run.filter((j) => j.result).forEach((j) => keep(j.result));
  busy(false); drawBulk();
  announce(`Finished: ${run.filter((j) => j.status === 'done').length} tested, ${run.filter((j) => j.status !== 'done').length} not completed.`);
}

$('#bulk').addEventListener('submit', (e) => {
  e.preventDefault();
  const { urls, invalid, dropped } = parseList($('#list').value);
  if (!urls.length) return announce('No valid public URLs in the list.', true);
  $('#bulk-note').textContent = `${urls.length} unique URLs.${invalid.length ? ` Skipped invalid: ${invalid.slice(0, 5).join(', ')}.` : ''}${dropped ? ` ${dropped} over the limit of 25 were left out.` : ''}`;
  jobs = [];
  bulk(urls);
});
$('#csv-file').addEventListener('change', async (e) => {
  try { const raw = await readFile(e.target, 500_000); if (raw != null) $('#list').value = raw; } catch (err) { announce(err.message, true); }
});
$('#bulk-retry').addEventListener('click', () => bulk(jobs.filter((j) => j.status === 'failed' || j.status === 'cancelled').map((j) => j.url)));
$('#bulk-filter').addEventListener('change', drawBulk);
$('#bulk-export').addEventListener('click', () => {
  const head = ['url', 'state', 'date', 'device', 'field_scope', 'assessment', 'performance', ...['lcp', 'inp', 'cls'].flatMap((k) => [`field_${METRICS[k].label}`, `lab_${METRICS[k].label}`])];
  const rows = jobs.map((j) => [j.url, j.status, j.result?.date, j.result?.strategy, j.result?.fieldScope, j.result?.assessment, j.result?.scores.performance,
    ...['lcp', 'inp', 'cls'].flatMap((k) => [j.result?.field?.[k], j.result?.lab?.[k]])]);
  download('cwv-bulk-results.csv', csv([head, ...rows]), 'text/csv');
});
drawBulk();
const prefill = new URLSearchParams(location.search).get('url');
if (prefill && normalizeUrl(prefill)) $('#url').value = normalizeUrl(prefill);
