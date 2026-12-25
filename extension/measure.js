// Runs inside the inspected page, only after the user presses the button. Must be self-contained.
export function measurePage() {
  return new Promise((resolve) => {
    const values = {};
    const shifts = [];
    const interactions = new Map();
    const watch = (type, handle, extra = {}) => {
      try { new PerformanceObserver((list) => list.getEntries().forEach(handle)).observe({ type, buffered: true, ...extra }); } catch { /* not supported */ }
    };
    watch('largest-contentful-paint', (e) => { values.lcp = e.startTime; });
    watch('layout-shift', (e) => { if (!e.hadRecentInput) shifts.push(e); });
    watch('paint', (e) => { if (e.name === 'first-contentful-paint') values.fcp = e.startTime; });
    watch('event', (e) => { if (e.interactionId) interactions.set(e.interactionId, Math.max(e.duration, interactions.get(e.interactionId) ?? 0)); }, { durationThreshold: 16 });
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) values.ttfb = nav.responseStart;
    setTimeout(() => {
      // CLS is the largest session window: gaps under 1 s, at most 5 s long.
      let worst = 0, sum = 0, start = 0, last = 0;
      for (const s of shifts) {
        if (sum && s.startTime - last < 1000 && s.startTime - start < 5000) sum += s.value;
        else { sum = s.value; start = s.startTime; }
        last = s.startTime;
        worst = Math.max(worst, sum);
      }
      if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) values.cls = worst;
      const durations = [...interactions.values()].sort((a, b) => b - a);
      if (durations.length) values.inp = durations[Math.min(durations.length - 1, Math.floor(durations.length / 50))];
      resolve(values);
    }, 500);
  });
}
