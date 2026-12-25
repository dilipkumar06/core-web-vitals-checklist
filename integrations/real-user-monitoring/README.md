# Real user monitoring

```bash
npm install web-vitals@6
```

```js
import { startRum } from './rum.js';

startRum(); // local demo: values are printed in the console
startRum({ endpoint: '/vitals', hasConsent: () => window.analyticsAllowed === true });
```

`rum.js` needs a bundler because it imports from the package.

## What is sent

Metric name, value, rating, a random id, the path without the query string and a CSS selector for the element involved. Selectors can contain ids or class names from your page, so check they hold no personal data.

## Endpoint

This project does not provide a server. Yours should accept `POST` with a text body holding one JSON object, check the origin, limit the body size and rate, and store no IP address unless you need it. Then report the 75th percentile per page type and device.

Tell visitors in your privacy notice and ask for consent where the law requires it.
