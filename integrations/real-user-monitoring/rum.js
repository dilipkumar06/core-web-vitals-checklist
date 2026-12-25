// Real user monitoring with the official web-vitals library.
// Nothing is sent unless you set an endpoint you are allowed to use.
import { onCLS, onINP, onLCP } from 'web-vitals/attribution';

export function startRum({ endpoint = '', hasConsent = () => true } = {}) {
  const report = ({ name, value, rating, id, attribution }) => {
    if (!hasConsent()) return;
    const body = JSON.stringify({
      name, value, rating, id,
      path: location.pathname, // no query string, it can hold personal data
      element: attribution.interactionTarget ?? attribution.target ?? attribution.largestShiftTarget,
    });
    if (!endpoint) return console.log('web-vitals (local only)', body);
    if (!navigator.sendBeacon(endpoint, body)) fetch(endpoint, { method: 'POST', body, keepalive: true });
  };
  onLCP(report);
  onINP(report);
  onCLS(report);
}
