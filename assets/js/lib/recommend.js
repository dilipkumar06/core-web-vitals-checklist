import { classify, format } from './metrics.js';

const ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3 };

// Only audits present in the result create "detected" entries. Nothing is estimated here.
export function recommend(result, checks) {
  const failed = new Map(result.findings.map((f) => [f.id, f]));
  const detected = [];
  for (const check of checks) {
    const hits = check.audits.filter((a) => failed.has(a)).map((a) => failed.get(a));
    if (!hits.length) continue;
    detected.push({
      issue: hits[0].title, evidence: [hits[0].id, hits[0].detail].filter(Boolean).join(': '),
      metric: check.metric, priority: check.priority, difficulty: check.difficulty,
      action: check.fix, checkId: check.id, checkTitle: check.title, verify: check.verify, type: 'Detected by audit',
    });
  }
  const general = [];
  const values = { ...result.lab, ...(result.originField ?? {}), ...(result.field ?? {}) };
  for (const metric of ['lcp', 'inp', 'cls', 'ttfb']) {
    const rating = classify(metric, values[metric]);
    if (rating !== 'needs-improvement' && rating !== 'poor') continue;
    const category = metric === 'ttfb' ? 'ttfb' : metric;
    for (const check of checks.filter((c) => c.category === category && (c.priority === 'Critical' || c.priority === 'High'))) {
      if (detected.some((d) => d.checkId === check.id)) continue;
      general.push({
        issue: `${metric.toUpperCase()} is above the good threshold`, evidence: format(metric, values[metric]),
        metric: check.metric, priority: check.priority, difficulty: check.difficulty,
        action: check.fix, checkId: check.id, checkTitle: check.title, verify: check.verify, type: 'Suggested manual check',
      });
    }
  }
  const sort = (a, b) => ORDER[a.priority] - ORDER[b.priority];
  return { detected: detected.sort(sort), general: general.sort(sort) };
}
