export const KEY = 'cwv-toolkit';
export const VERSION = 1;
export const STATUSES = ['pending', 'progress', 'done', 'na'];
export const STATUS_LABEL = { pending: 'Pending', progress: 'In progress', done: 'Completed', na: 'Not applicable' };

const blankProject = (name) => ({ name, items: { mobile: {}, desktop: {} } });
export const blank = () => ({ version: VERSION, current: 'p1', projects: { p1: blankProject('My website') }, history: [], brand: {} });

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => String(v ?? '').slice(0, max);
const safeId = (k) => /^[\w-]{1,40}$/.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k);

function cleanItems(items) {
  const out = {};
  for (const [id, v] of Object.entries(isObject(items) ? items : {})) {
    if (!safeId(id) || !isObject(v)) continue;
    out[id] = { status: STATUSES.includes(v.status) ? v.status : 'pending', note: text(v.note, 2000) };
  }
  return out;
}

// Accept only the fields we know, so an imported file cannot add anything else.
const numbers = (v) => (isObject(v) ? Object.fromEntries(['lcp', 'inp', 'cls', 'fcp', 'ttfb', 'si', 'tbt'].filter((k) => Number.isFinite(v[k])).map((k) => [k, v[k]])) : null);

export function cleanResult(r) {
  const scores = Object.fromEntries(Object.entries(isObject(r.scores) ? r.scores : {}).filter(([k, v]) => safeId(k) && Number.isFinite(v)));
  const resources = Object.fromEntries(Object.entries(isObject(r.resources) ? r.resources : {}).filter(([k, v]) => safeId(k) && Number.isFinite(v?.bytes))
    .map(([k, v]) => [k, { bytes: v.bytes, requests: Number(v.requests) || 0 }]));
  const findings = (Array.isArray(r.findings) ? r.findings : []).filter(isObject).slice(0, 80)
    .map((f) => ({ id: text(f.id, 80), title: text(f.title, 200), detail: text(f.detail, 200), score: Number(f.score) || 0 }));
  return {
    url: text(r.url, 2000), strategy: r.strategy === 'desktop' ? 'desktop' : 'mobile', date: text(r.date, 40),
    field: numbers(r.field), originField: numbers(r.originField), lab: numbers(r.lab) ?? {}, scores, findings, resources,
    assessment: ['passed', 'failed'].includes(r.assessment) ? r.assessment : 'insufficient',
    fieldScope: ['URL', 'Origin'].includes(r.fieldScope) ? r.fieldScope : 'None', source: text(r.source, 120),
  };
}

export function sanitize(data) {
  if (!isObject(data) || !isObject(data.projects)) throw new Error('This file is not a toolkit export.');
  if (data.version > VERSION) throw new Error('This file was made by a newer version of the toolkit.');
  const state = blank();
  state.projects = {};
  for (const [id, p] of Object.entries(data.projects).slice(0, 50)) {
    if (!safeId(id) || !isObject(p)) continue;
    state.projects[id] = { name: text(p.name, 80) || 'Website', items: { mobile: cleanItems(p.items?.mobile), desktop: cleanItems(p.items?.desktop) } };
  }
  if (!Object.keys(state.projects).length) state.projects = blank().projects;
  state.current = Object.hasOwn(state.projects, data.current) ? data.current : Object.keys(state.projects)[0];
  state.history = (Array.isArray(data.history) ? data.history : []).filter((h) => isObject(h) && typeof h.url === 'string').slice(-200).map(cleanResult);
  state.brand = { name: text(data.brand?.name, 80), note: text(data.brand?.note, 300), credit: data.brand?.credit !== false };
  return state;
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(KEY);
    return { state: raw ? sanitize(JSON.parse(raw)) : blank(), error: '' };
  } catch {
    return { state: blank(), error: 'Saved data could not be read. Changes may not be kept.' };
  }
}

export function save(state, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(state)); return ''; }
  catch { return 'This browser blocked or ran out of storage. Export your data to keep it.'; }
}

export function addProject(state, name) {
  let n = 1;
  while (state.projects[`p${n}`]) n++;
  state.projects[`p${n}`] = blankProject(text(name, 80) || `Website ${n}`);
  state.current = `p${n}`;
  return state.current;
}

export function setItem(state, device, id, patch) {
  const items = state.projects[state.current].items[device];
  items[id] = { status: 'pending', note: '', ...items[id], ...patch };
}

export function progress(checks, items) {
  const count = (list) => {
    const applicable = list.filter((c) => items[c.id]?.status !== 'na');
    const done = applicable.filter((c) => items[c.id]?.status === 'done').length;
    return { done, total: applicable.length, percent: applicable.length ? Math.round((done / applicable.length) * 100) : 0 };
  };
  const byCategory = {};
  for (const c of new Set(checks.map((x) => x.category))) byCategory[c] = count(checks.filter((x) => x.category === c));
  const critical = checks.filter((c) => c.priority === 'Critical' && !['done', 'na'].includes(items[c.id]?.status));
  return { ...count(checks), byCategory, critical };
}

export function filterChecks(checks, items, { q = '', category = '', priority = '', platform = '', difficulty = '', status = '' } = {}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return checks.filter((c) =>
    (!category || c.category === category) && (!priority || c.priority === priority) &&
    (!difficulty || c.difficulty === difficulty) &&
    (!platform || c.platforms.includes(platform) || c.platforms.includes('all')) &&
    (!status || (items[c.id]?.status ?? 'pending') === status) &&
    words.every((w) => `${c.id} ${c.title} ${c.description} ${c.fix}`.toLowerCase().includes(w)));
}

export function addHistory(state, result) {
  state.history = [...state.history, cleanResult(result)].slice(-200);
}
