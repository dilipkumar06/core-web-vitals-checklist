export function normalizeUrl(input) {
  let text = String(input ?? '').trim();
  if (!text || /\s/.test(text)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
  try {
    const u = new URL(text);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
    const host = u.hostname;
    // PageSpeed Insights can only test public addresses.
    if (!host.includes('.') || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.endsWith('.local')) return null;
    u.hash = '';
    return u.href;
  } catch { return null; }
}

export function parseList(text, max = 25) {
  const seen = new Set();
  const invalid = [];
  for (const line of String(text).split(/\r?\n/)) {
    const cell = line.split(',')[0].trim().replace(/^"|"$/g, '');
    if (!cell || /^(url|address)$/i.test(cell)) continue;
    const url = normalizeUrl(cell);
    if (url) seen.add(url); else invalid.push(cell);
  }
  const all = [...seen];
  return { urls: all.slice(0, max), invalid, dropped: Math.max(0, all.length - max) };
}

// One request at a time with a pause between them, to stay inside API limits.
export async function runQueue(urls, task, { signal, delay = 1500, retries = 1, onUpdate = () => {} } = {}) {
  const jobs = urls.map((url) => ({ url, status: 'waiting', result: null, error: '' }));
  const sleep = () => new Promise((r) => setTimeout(r, delay));
  for (const job of jobs) {
    if (signal?.aborted) { job.status = 'cancelled'; onUpdate(jobs); continue; }
    job.status = 'running'; onUpdate(jobs);
    for (let attempt = 0; ; attempt++) {
      try { job.result = await task(job.url); job.status = 'done'; break; } catch (e) {
        if (e.cancelled || signal?.aborted) { job.status = 'cancelled'; break; }
        if (!e.retry || attempt >= retries) { job.status = 'failed'; job.error = e.message; break; }
        await sleep();
      }
    }
    onUpdate(jobs);
    if (job !== jobs.at(-1) && !signal?.aborted) await sleep();
  }
  return jobs;
}
