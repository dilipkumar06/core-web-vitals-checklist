import { $, el, table, state, announce } from '../common.js';
import { BUDGET_FIELDS, CONNECTIONS, compare, fromResources, transferSeconds } from '../lib/budget.js';

const form = $('#budget-form');
const KEY = 'cwv-budgets';
try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(KEY) ?? '{}'))) if (form.elements[k]) form.elements[k].value = v; } catch { /* defaults stay */ }

function render() {
  const data = Object.fromEntries(new FormData(form));
  const budgets = Object.fromEntries(BUDGET_FIELDS.map(([id]) => [id, data[`budget-${id}`]]));
  const actual = Object.fromEntries(BUDGET_FIELDS.map(([id]) => [id, data[`actual-${id}`]]));
  const rows = compare(budgets, actual);
  const [, mbps, rtt] = CONNECTIONS[Number(data.connection)];
  const estimate = (kb) => (kb > 0 ? `${transferSeconds(kb, mbps, rtt).toFixed(2)} s` : '-');
  $('#budget-result').replaceChildren(
    table(['Resource', 'Budget', 'Actual', 'Status'], rows.map((r) => [r.label, `${r.limit || '-'} ${r.unit}`, r.value == null ? '-' : `${r.value} ${r.unit}`,
      el('span', { className: `badge ${r.status === 'within' ? 'good' : r.status === 'over' ? 'poor' : 'unknown'}` }, r.status === 'over' ? `Over by ${r.difference} ${r.unit}` : r.status === 'within' ? 'Within budget' : 'No data')]), 'Budget comparison'),
    el('p', {}, `Estimated transfer time of the total budget: ${estimate(Number(budgets.total))}. Of the actual total: ${estimate(Number(actual.total))}.`),
    el('p', { className: 'muted' }, 'Estimate only: bytes divided by bandwidth plus four round trips. It is not a measured load time and ignores rendering, parallel requests and caching.'));
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(data).filter(([k]) => k.startsWith('budget-'))))); } catch { /* not saved */ }
}

$('#prefill').addEventListener('click', () => {
  const last = [...state().history].reverse().find((h) => Object.keys(h.resources ?? {}).length);
  if (!last) return announce('No saved result includes resource sizes. Enter them by hand from DevTools.', true);
  for (const [id, v] of Object.entries(fromResources(last.resources))) form.elements[`actual-${id}`].value = v;
  announce(`Filled from ${last.url} (${last.strategy}, ${new Date(last.date).toLocaleDateString()}).`);
  render();
});
form.addEventListener('input', render);
form.addEventListener('submit', (e) => e.preventDefault());
render();
