export const METRICS = {
  lcp: { label: 'LCP', name: 'Largest Contentful Paint', unit: 'ms', good: 2500, poor: 4000, core: true },
  inp: { label: 'INP', name: 'Interaction to Next Paint', unit: 'ms', good: 200, poor: 500, core: true },
  cls: { label: 'CLS', name: 'Cumulative Layout Shift', unit: '', good: 0.1, poor: 0.25, core: true },
  fcp: { label: 'FCP', name: 'First Contentful Paint', unit: 'ms', good: 1800, poor: 3000 },
  ttfb: { label: 'TTFB', name: 'Time to First Byte', unit: 'ms', good: 800, poor: 1800 },
  si: { label: 'Speed Index', name: 'Speed Index', unit: 'ms', good: 3400, poor: 5800 },
  tbt: { label: 'TBT', name: 'Total Blocking Time', unit: 'ms', good: 200, poor: 600 },
};

export function classify(metric, value) {
  const m = METRICS[metric];
  if (!m || typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 'unknown';
  if (value <= m.good) return 'good';
  return value <= m.poor ? 'needs-improvement' : 'poor';
}

export const RATING = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor', unknown: 'No data' };

export function format(metric, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-';
  if (metric === 'cls') return value.toFixed(2);
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`;
}

// Core Web Vitals pass needs LCP and CLS, plus INP when it is available, all good at the 75th percentile.
export function assess(field) {
  if (!field || field.lcp == null || field.cls == null) return 'insufficient';
  const parts = ['lcp', 'cls', 'inp'].filter((k) => field[k] != null).map((k) => classify(k, field[k]));
  return parts.every((r) => r === 'good') ? 'passed' : 'failed';
}

export const ASSESSMENT = { passed: 'Passed', failed: 'Failed', insufficient: 'Not enough field data' };
