import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify, assess, format } from '../assets/js/lib/metrics.js';
import { parse, analyze, requestUrl, explainError } from '../assets/js/lib/psi.js';
import { normalizeUrl, parseList, runQueue } from '../assets/js/lib/urls.js';
import * as store from '../assets/js/lib/store.js';
import { recommend } from '../assets/js/lib/recommend.js';
import * as budget from '../assets/js/lib/budget.js';
import * as report from '../assets/js/lib/report.js';
import { toPDF } from '../assets/js/lib/pdf.js';
import { allChecks } from '../scripts/checks/index.mjs';

const checks = allChecks();
const sample = {
  id: 'https://example.com/', analysisUTCTimestamp: '2026-12-25T00:00:00Z',
  loadingExperience: { metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3000 }, CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 5 }, INTERACTION_TO_NEXT_PAINT: { percentile: 150 } } },
  lighthouseResult: {
    categories: { performance: { score: 0.62 } },
    audits: {
      'largest-contentful-paint': { numericValue: 4200, score: 0.4, scoreDisplayMode: 'numeric', title: 'LCP' },
      'unsized-images': { score: 0, scoreDisplayMode: 'binary', title: 'Images lack size', displayValue: '2 images' },
    },
  },
};

test('metric thresholds sit on the documented boundaries', () => {
  assert.deepEqual([2500, 2501, 4000, 4001].map((v) => classify('lcp', v)), ['good', 'needs-improvement', 'needs-improvement', 'poor']);
  assert.deepEqual([200, 201, 500, 501].map((v) => classify('inp', v)), ['good', 'needs-improvement', 'needs-improvement', 'poor']);
  assert.deepEqual([0.1, 0.11, 0.25, 0.26].map((v) => classify('cls', v)), ['good', 'needs-improvement', 'needs-improvement', 'poor']);
  assert.equal(classify('lcp', undefined), 'unknown');
  assert.equal(format('cls', 0.1234), '0.12');
});

test('assessment needs field data', () => {
  assert.equal(assess(null), 'insufficient');
  assert.equal(assess({ lcp: 2000, cls: 0.05 }), 'passed');
  assert.equal(assess({ lcp: 2000, cls: 0.05, inp: 300 }), 'failed');
});

test('PageSpeed response is parsed without inventing values', () => {
  const r = parse(sample);
  assert.equal(r.field.cls, 0.05);
  assert.equal(r.fieldScope, 'URL');
  assert.equal(r.assessment, 'failed');
  assert.equal(r.lab.inp, undefined);
  assert.equal(r.scores.performance, 62);
  assert.equal(r.findings.length, 2);
});

test('origin fallback and missing field data', () => {
  const fallback = parse({ loadingExperience: { origin_fallback: true, metrics: sample.loadingExperience.metrics } });
  assert.equal(fallback.field, null);
  assert.equal(fallback.fieldScope, 'Origin');
  assert.equal(parse({ lighthouseResult: {} }).assessment, 'insufficient');
  assert.throws(() => parse({}), /not a PageSpeed/);
});

test('API errors, quota and cancellation', async () => {
  assert.match(explainError(429), /quota/);
  assert.match(requestUrl('https://a.com', 'desktop'), /strategy=desktop/);
  assert.doesNotMatch(requestUrl('https://a.com'), /key=/);
  await assert.rejects(analyze('https://a.com', { fetcher: async () => ({ ok: false, status: 429, json: async () => ({}) }) }), /quota/);
  const stop = new AbortController();
  stop.abort();
  await assert.rejects(analyze('https://a.com', { signal: stop.signal, fetcher: async () => { throw new Error('x'); } }), /cancelled/);
});

test('URL validation and bulk list', () => {
  assert.equal(normalizeUrl('example.com'), 'https://example.com/');
  for (const bad of ['', 'javascript:alert(1)', 'http://localhost', 'http://192.168.0.1', 'file:///c', 'https://u:p@a.com', 'no spaces.com x']) assert.equal(normalizeUrl(bad), null, bad);
  const out = parseList('url\nexample.com\nhttps://example.com/\n"b.org",x\nnope', 1);
  assert.deepEqual([out.urls.length, out.dropped, out.invalid.length], [1, 1, 1]);
});

test('queue retries once and reports failures', async () => {
  let calls = 0;
  const jobs = await runQueue(['a', 'b'], async (u) => {
    if (u === 'a' && calls++ === 0) throw Object.assign(new Error('x'), { retry: true });
    if (u === 'b') throw new Error('bad');
    return 1;
  }, { delay: 0 });
  assert.deepEqual(jobs.map((j) => j.status), ['done', 'failed']);
});

test('checklist progress, filters and persistence', () => {
  const state = store.blank();
  store.setItem(state, 'mobile', 'LCP-01', { status: 'done', note: 'ok' });
  store.setItem(state, 'mobile', 'LCP-02', { status: 'na' });
  const p = store.progress(checks, state.projects.p1.items.mobile);
  assert.equal(p.total, 144);
  assert.equal(p.done, 1);
  assert.equal(p.byCategory.lcp.total, 19);
  assert.equal(store.filterChecks(checks, {}, { category: 'woo', priority: 'Critical' }).every((c) => c.category === 'woo'), true);
  assert.ok(store.filterChecks(checks, {}, { q: 'fetchpriority' }).length);
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(store.save(state, storage), '');
  assert.equal(store.load(storage).state.projects.p1.items.mobile['LCP-01'].note, 'ok');
  assert.match(store.save(state, { setItem() { throw new Error('full'); } }), /storage/);
  assert.match(store.load({ getItem: () => '{bad' }).error, /could not be read/);
});

test('import rejects foreign and newer files and drops unsafe keys', () => {
  assert.throws(() => store.sanitize([]), /not a toolkit/);
  assert.throws(() => store.sanitize({ version: 9, projects: {} }), /newer/);
  const s = store.sanitize(JSON.parse('{"version":1,"projects":{"__proto__":{"name":"x"},"ok":{"name":"y","items":{"mobile":{"LCP-01":{"status":"hax"}}}}}}'));
  assert.deepEqual(Object.keys(s.projects), ['ok']);
  assert.equal(s.projects.ok.items.mobile['LCP-01'].status, 'pending');
});

test('recommendations separate detected from manual', () => {
  const r = recommend(parse(sample), checks);
  assert.ok(r.detected.some((d) => d.checkId === 'CLS-02' && /2 images/.test(d.evidence)));
  assert.ok(r.general.length && r.general.every((g) => g.type === 'Suggested manual check'));
});

test('budget comparison and estimate', () => {
  const rows = budget.compare({ total: 100, script: 50 }, { total: 150, script: '' });
  assert.equal(rows[0].status, 'over');
  assert.equal(rows[0].difference, 50);
  assert.equal(rows[1].status, 'no data');
  assert.ok(Math.abs(budget.transferSeconds(1000, 8.192, 0) - 1) < 0.001);
});

test('exports escape content and produce a readable PDF', () => {
  const result = parse({ ...sample, id: 'https://example.com/<script>|=1' });
  const r = report.build({ result, recommendations: recommend(result, checks), previous: { ...result, date: '2026-01-01' }, brand: { name: '=Agency', note: '' } });
  assert.doesNotMatch(report.toHTML(r), /<script>/);
  assert.match(report.toCSV(r), /"'=Agency"/);
  assert.match(report.toMarkdown(r), /\\\|/);
  assert.equal(JSON.parse(report.toJSON(r)).title, 'Core Web Vitals report');
  const pdf = Buffer.from(toPDF(r)).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4') && pdf.endsWith('%%EOF'));
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(xref, xref + 4), 'xref');
});

test('every check is complete and unique', () => {
  assert.ok(checks.length >= 145);
  assert.equal(new Set(checks.map((c) => c.id)).size, checks.length);
  for (const c of checks) for (const k of ['title', 'description', 'why', 'identify', 'fix', 'verify', 'priority', 'difficulty', 'metric', 'reference']) assert.ok(c[k], `${c.id} ${k}`);
});

test('the enquiry form cannot be submitted before its script runs', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('pages/enquiry.html'), /<button type="submit" disabled>/);
  assert.match(read('assets/js/pages/enquiry.js'), /disabled = false/);
});
