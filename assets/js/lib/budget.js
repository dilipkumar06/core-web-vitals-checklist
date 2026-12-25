export const BUDGET_FIELDS = [
  ['total', 'Total page weight', 'KB', 1600], ['script', 'JavaScript', 'KB', 300], ['stylesheet', 'CSS', 'KB', 100],
  ['image', 'Images', 'KB', 900], ['font', 'Fonts', 'KB', 150], ['third-party', 'Third-party resources', 'KB', 300],
  ['requests', 'Requests', '', 60],
];

export const CONNECTIONS = [
  ['Slow 4G (1.6 Mbps, 150 ms)', 1.6, 150], ['Fast 4G (9 Mbps, 85 ms)', 9, 85],
  ['Cable (20 Mbps, 30 ms)', 20, 30], ['Fibre (100 Mbps, 10 ms)', 100, 10],
];

// Rough figure: bytes over bandwidth plus a few round trips. It ignores rendering and parallel loading.
export function transferSeconds(kb, mbps, rtt, roundTrips = 4) {
  if (!(kb >= 0) || !(mbps > 0)) return 0;
  return (kb * 1024 * 8) / (mbps * 1_000_000) + (roundTrips * rtt) / 1000;
}

export function compare(budgets, actual) {
  return BUDGET_FIELDS.map(([id, label, unit]) => {
    const limit = Number(budgets[id]);
    const value = actual[id] === '' || actual[id] == null ? null : Number(actual[id]);
    const status = value == null || !(limit > 0) ? 'no data' : value <= limit ? 'within' : 'over';
    return { id, label, unit, limit, value, status, difference: status === 'no data' ? null : value - limit };
  });
}

export function fromResources(resources = {}) {
  const kb = (k) => (resources[k] ? Math.round(resources[k].bytes / 1024) : '');
  return { total: kb('total'), script: kb('script'), stylesheet: kb('stylesheet'), image: kb('image'), font: kb('font'), 'third-party': kb('third-party'), requests: resources.total?.requests ?? '' };
}
