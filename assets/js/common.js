import './lib/cta.js';
import * as store from './lib/store.js';
import { METRICS, RATING, classify, format } from './lib/metrics.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// Buttons have nothing to act on until the page data is here, so they stay off while it loads.
let pending = 0, held = [];
export async function whileLoading(load) {
  if (!pending++) { held = $$('main :is(button, select, input[type="file"]):not(:disabled)'); for (const n of held) n.disabled = true; }
  try { return await load; } finally { if (!--pending) for (const n of held) n.disabled = false; }
}
export const loadChecks = () => whileLoading(fetch(new URL('../../data/checklists/all.json', import.meta.url)).then((r) => r.json()));

// Text is always set as text nodes, never parsed as HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}

export function table(head, rows, caption) {
  return el('div', { className: 'scroll', tabIndex: 0 }, el('table', {},
    el('caption', { textContent: caption }),
    el('thead', {}, el('tr', {}, head.map((h) => el('th', { scope: 'col' }, h)))),
    el('tbody', {}, rows.map((r) => el('tr', {}, r.map((c) => el('td', {}, c)))))));
}

export const badge = (rating) => el('span', { className: `badge ${rating}` }, RATING[rating]);

export function metricCards(values) {
  return el('div', { className: 'kpis' }, Object.entries(values ?? {}).map(([k, v]) =>
    el('div', { className: 'kpi' }, el('abbr', { title: METRICS[k].name }, METRICS[k].label), el('strong', {}, format(k, v)), badge(classify(k, v)))));
}

export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readFile(input, maxBytes = 5_000_000) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return null;
  if (file.size > maxBytes) throw new Error('That file is too large.');
  return file.text();
}

export function announce(message, isError = false) {
  const box = $('#status');
  box.textContent = message;
  box.className = message ? (isError ? 'notice error' : 'notice') : '';
}

let loaded;
export function state() {
  if (!loaded) {
    loaded = store.load();
    if (loaded.error) announce(loaded.error, true);
  }
  return loaded.state;
}
export function replaceState(next) { loaded = { state: next, error: '' }; persist(); }
export function persist() { const e = store.save(state()); if (e) announce(e, true); }

$('#theme')?.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('cwv-theme', root.dataset.theme); } catch { /* not saved */ }
});
$('#menu')?.addEventListener('click', (e) => {
  const open = $('#nav').classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', open);
});
