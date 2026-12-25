import { assess } from './metrics.js';

export const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

export function requestUrl(url, strategy = 'mobile', key = '') {
  const q = new URLSearchParams({ url, strategy: strategy === 'desktop' ? 'desktop' : 'mobile' });
  for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) q.append('category', c);
  if (key) q.set('key', key);
  return `${ENDPOINT}?${q}`;
}

const FIELD = {
  LARGEST_CONTENTFUL_PAINT_MS: 'lcp', INTERACTION_TO_NEXT_PAINT: 'inp', CUMULATIVE_LAYOUT_SHIFT_SCORE: 'cls',
  FIRST_CONTENTFUL_PAINT_MS: 'fcp', EXPERIMENTAL_TIME_TO_FIRST_BYTE: 'ttfb',
};

function field(experience) {
  if (!experience?.metrics) return null;
  const out = {};
  for (const [apiName, name] of Object.entries(FIELD)) {
    const p = experience.metrics[apiName]?.percentile;
    if (typeof p === 'number') out[name] = name === 'cls' ? p / 100 : p; // the API sends CLS times 100
  }
  return Object.keys(out).length ? out : null;
}

const LAB = {
  lcp: 'largest-contentful-paint', cls: 'cumulative-layout-shift', fcp: 'first-contentful-paint',
  tbt: 'total-blocking-time', si: 'speed-index', ttfb: 'server-response-time',
};

export function parse(data, { url = '', strategy = 'mobile' } = {}) {
  const lh = data?.lighthouseResult;
  if (!lh && !data?.loadingExperience) throw new Error('This is not a PageSpeed Insights response.');
  const audits = lh?.audits ?? {};
  const lab = {};
  for (const [name, id] of Object.entries(LAB)) {
    if (typeof audits[id]?.numericValue === 'number') lab[name] = audits[id].numericValue;
  }
  const scores = {};
  for (const [id, c] of Object.entries(lh?.categories ?? {})) {
    if (typeof c?.score === 'number') scores[id] = Math.round(c.score * 100);
  }
  const findings = Object.entries(audits)
    .filter(([, a]) => typeof a?.score === 'number' && a.score < 0.9 && !['manual', 'notApplicable', 'informative'].includes(a.scoreDisplayMode))
    .map(([id, a]) => ({ id, title: String(a.title ?? id), detail: String(a.displayValue ?? ''), score: a.score }));

  // When a page has too little traffic the API returns origin data in loadingExperience.
  const page = data.loadingExperience;
  const pageIsOrigin = Boolean(page?.origin_fallback);
  const urlField = pageIsOrigin ? null : field(page);
  const originField = field(data.originLoadingExperience) ?? (pageIsOrigin ? field(page) : null);

  // Page resource summary, when the response includes it.
  const resources = {};
  for (const r of audits['resource-summary']?.details?.items ?? []) {
    resources[r.resourceType] = { bytes: r.transferSize ?? 0, requests: r.requestCount ?? 0 };
  }
  const requests = audits['network-requests']?.details?.items;
  if (!Object.keys(resources).length && Array.isArray(requests)) {
    for (const r of requests) {
      const type = ({ Script: 'script', Stylesheet: 'stylesheet', Image: 'image', Font: 'font', Document: 'document' })[r.resourceType] ?? 'other';
      for (const k of [type, 'total']) {
        resources[k] ??= { bytes: 0, requests: 0 };
        resources[k].bytes += r.transferSize ?? 0;
        resources[k].requests += 1;
      }
    }
  }

  const result = {
    url: data.id ?? lh?.finalDisplayedUrl ?? url,
    strategy,
    date: data.analysisUTCTimestamp ?? lh?.fetchTime ?? new Date().toISOString(),
    field: urlField, originField, lab, scores, findings, resources,
    source: 'Google PageSpeed Insights API v5',
  };
  result.fieldScope = urlField ? 'URL' : originField ? 'Origin' : 'None';
  result.assessment = assess(urlField ?? originField);
  return result;
}

export function explainError(status, body) {
  const message = body?.error?.message ?? '';
  if (status === 429 || /quota|rate/i.test(message)) return 'Google API quota reached. Wait, or add your own API key in the analyzer settings.';
  if (status === 400) return message || 'Google could not analyse that URL. Check that it is public and correct.';
  if (status === 403) return 'The API key was rejected. Check the key and its restrictions.';
  if (status >= 500) return 'PageSpeed Insights could not finish the test. Try again later.';
  return message || `Request failed with status ${status}.`;
}

export async function analyze(url, { strategy = 'mobile', key = '', signal, timeout = 90000, fetcher = fetch } = {}) {
  const limit = AbortSignal.timeout(timeout);
  let res;
  try {
    res = await fetcher(requestUrl(url, strategy, key), { signal: signal ? AbortSignal.any([signal, limit]) : limit });
  } catch (e) {
    if (signal?.aborted) throw Object.assign(new Error('Analysis cancelled.'), { cancelled: true });
    if (limit.aborted) throw Object.assign(new Error('The test took too long and was stopped.'), { retry: true });
    throw Object.assign(new Error('Could not reach Google. Check your connection.'), { retry: true });
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(explainError(res.status, body)), { status: res.status, retry: res.status >= 500 });
  return parse(body, { url, strategy });
}
