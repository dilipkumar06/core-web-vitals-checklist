import { $, $$, el, state, persist, replaceState, download, readFile, announce } from '../common.js';
import * as store from '../lib/store.js';

const checks = await (await fetch('../data/checklists/all.json')).json();
const cards = new Map($$('.check').map((n) => [n.id, n]));
const filters = $('#filters');
const device = () => filters.elements.device.value;
const items = () => state().projects[state().current].items[device()];

for (const [id, card] of cards) {
  const select = el('select', { 'aria-label': `Status of ${id}` }, store.STATUSES.map((s) => el('option', { value: s }, store.STATUS_LABEL[s])));
  select.addEventListener('change', () => { store.setItem(state(), device(), id, { status: select.value }); persist(); render(); });
  const box = el('input', { type: 'checkbox', 'aria-label': `Mark ${id} completed` });
  box.addEventListener('change', () => { select.value = box.checked ? 'done' : 'pending'; select.dispatchEvent(new Event('change')); });
  $('.check-head', card).prepend(box);
  $('.check-head', card).append(select);
  const note = el('textarea', { rows: 2, maxLength: 2000 });
  note.addEventListener('input', () => { store.setItem(state(), device(), id, { note: note.value }); persist(); });
  $('details', card).append(el('label', { className: 'note' }, 'Your notes', note));
  Object.assign(card, { box, select, note });
}

function visible() {
  const f = Object.fromEntries(new FormData(filters));
  return store.filterChecks(checks, items(), f);
}

function render() {
  const show = new Set(visible().map((c) => c.id));
  for (const [id, card] of cards) {
    const item = items()[id];
    card.hidden = !show.has(id);
    card.select.value = item?.status ?? 'pending';
    card.box.checked = item?.status === 'done';
    if (document.activeElement !== card.note) card.note.value = item?.note ?? '';
    card.dataset.status = card.select.value;
  }
  for (const section of $$('.category')) section.hidden = !$$('.check', section).some((c) => !c.hidden);
  const p = store.progress(checks, items());
  $('#count').textContent = `${show.size} of ${checks.length} checks shown`;
  $('#empty').hidden = show.size > 0;
  $('#overall').value = p.percent;
  $('#overall-text').textContent = `${p.done} of ${p.total} completed (${p.percent}%)`;
  for (const [cat, c] of Object.entries(p.byCategory)) $(`[data-progress="${cat}"]`).textContent = `${c.done}/${c.total} (${c.percent}%)`;
  $('#critical-count').textContent = p.critical.length;
  $('#critical').replaceChildren(...p.critical.map((c) => el('li', {}, el('a', { href: `#${c.id}` }, `${c.id} ${c.title}`))));
}

function projects() {
  const s = state();
  $('#project').replaceChildren(...Object.entries(s.projects).map(([id, p]) => el('option', { value: id, selected: id === s.current }, p.name)));
}

filters.addEventListener('input', render);
filters.addEventListener('reset', () => setTimeout(render));
filters.addEventListener('submit', (e) => e.preventDefault());
$('#project').addEventListener('change', (e) => { state().current = e.target.value; persist(); render(); });
$('#new-project').addEventListener('click', () => {
  const name = $('#project-name').value.trim();
  if (!name) return announce('Type a website name first.', true);
  store.addProject(state(), name); $('#project-name').value = ''; persist(); projects(); render();
});
$('#delete-project').addEventListener('click', () => {
  const s = state();
  if (Object.keys(s.projects).length < 2) return announce('Keep at least one project.', true);
  if (!confirm(`Delete "${s.projects[s.current].name}" and its progress?`)) return;
  delete s.projects[s.current];
  s.current = Object.keys(s.projects)[0];
  persist(); projects(); render();
});
document.addEventListener('click', (e) => {
  const cat = e.target.dataset?.reset;
  if (!cat) return;
  if (!confirm(cat === 'all' ? `Reset the whole ${device()} checklist, including notes?` : 'Reset this category, including notes?')) return;
  for (const c of checks) if (cat === 'all' || c.category === cat) delete items()[c.id];
  persist(); render();
});
const asText = () => visible().map((c) => `[${items()[c.id]?.status === 'done' ? 'x' : ' '}] ${c.id} ${c.title} (${c.priority})`).join('\n');
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(asText()); announce('Shown checks copied.'); }
  catch { announce('Copy was blocked by the browser.', true); }
});
$('#export').addEventListener('click', () => download('cwv-toolkit-data.json', JSON.stringify(state(), null, 2), 'application/json'));
$('#import').addEventListener('change', async (e) => {
  try {
    const raw = await readFile(e.target);
    if (!raw) return;
    const next = store.sanitize(JSON.parse(raw));
    if (!confirm('Replace all saved projects and history with this file?')) return;
    replaceState(next); projects(); render(); announce('Data imported.');
  } catch (err) { announce(err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message, true); }
});

function openHash() {
  const card = cards.get(location.hash.slice(1));
  if (!card) return;
  card.hidden = false; card.closest('.category').hidden = false;
  $('details', card).open = true; card.scrollIntoView();
}
addEventListener('hashchange', openHash);

const params = new URLSearchParams(location.search);
for (const name of ['platform', 'category']) if (params.get(name)) filters.elements[name].value = params.get(name);
document.documentElement.classList.add('js-ready');
projects(); render(); openHash();
