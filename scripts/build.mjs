// Generates the HTML pages, data files and sitemap. Run: npm run build
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { allChecks, CATEGORIES } from './checks/index.mjs';
import PLATFORMS from './content/platforms.mjs';
import { FAQ, changelogHTML } from './content/text.mjs';
import { METRICS, format } from '../assets/js/lib/metrics.js';
import { BUDGET_FIELDS, CONNECTIONS } from '../assets/js/lib/budget.js';
import { esc } from '../assets/js/lib/report.js';
import * as brand from './content/branding.mjs';
import { STATUSES, STATUS_LABEL } from '../assets/js/lib/store.js';

// Change SITE_URL when you use a custom domain.
const SITE_URL = (process.env.SITE_URL || 'https://dilipkumar06.github.io/core-web-vitals-checklist/').replace(/\/?$/, '/');
const REPO = 'https://github.com/dilipkumar06/core-web-vitals-checklist';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = allChecks();
const out = (path, body) => { mkdirSync(dirname(join(ROOT, path)), { recursive: true }); writeFileSync(join(ROOT, path), body); };
const pages = [];

const NAV = [['pages/analyzer.html', 'Analyzer'], ['pages/checklist.html', 'Checklist'], ['pages/platforms.html', 'Platforms'],
  ['pages/compare.html', 'Compare'], ['pages/budget.html', 'Budget'], ['pages/reports.html', 'Reports'], ['pages/docs.html', 'Docs']];
const FOOT = [['pages/faq.html', 'FAQ'], ['pages/changelog.html', 'Changelog'], ['pages/about.html', 'About'], ['pages/contribute.html', 'Contribute']];

function page(path, { title, description, body, script, jsonld, noindex }) {
  const depth = path.split('/').length - 1;
  const notFound = path === '404.html';
  const up = '../'.repeat(depth);
  const url = SITE_URL + (path === 'index.html' ? '' : path);
  const links = (list) => list.map(([href, label]) => `<li><a href="${up}${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  if (!noindex) pages.push(url);
  out(path, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://www.googleapis.com; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
${notFound ? `<base href="${new URL(SITE_URL).pathname}">\n` : ''}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}assets/images/social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Core Web Vitals Toolkit, by Dilip Kumar">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}assets/icons/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}assets/css/app.css">
<script src="${up}assets/js/theme.js"></script>
${script ? `<script type="module" src="${up}assets/js/${script}"></script>` : `<script type="module" src="${up}assets/js/common.js"></script>`}
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="${notFound ? '404.html' : ''}#main">Skip to content</a>
<header>
<a class="logo" href="${up || './'}"><img src="${up}assets/icons/favicon.svg" alt="" width="20" height="20"> Core Web Vitals Toolkit</a>
<button id="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main"><ul>${links(NAV)}${brand.headerItem(up, path)}</ul></nav>
<button id="theme" type="button">Theme</button>
</header>
<main id="main">
<div id="status" role="status" aria-live="polite"></div>
<noscript><p class="notice">The interactive tools need JavaScript. The reference content is readable without it.</p></noscript>
${body}
</main>
<footer>
${brand.footer({ up, app: 'Core Web Vitals Toolkit', about: 'Free checklist and tools for website performance.', repo: REPO, docs: 'pages/docs.html' })}
<nav aria-label="Footer"><ul>${links(FOOT)}</ul></nav>
<p>Free and open source under the MIT licence. Not affiliated with Google.</p>
</footer>
</body>
</html>
`);
}

const opts = (list) => list.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
const field = (label, control) => `<label>${label}${control}</label>`;
const code = (text) => `<pre tabindex="0"><code>${esc(text)}</code></pre>`;
const ul = (list) => `<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const grid = (head, rows, caption) => `<div class="scroll" tabindex="0"><table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const thresholds = () => grid(['Metric', 'Measures', 'Good', 'Needs improvement', 'Poor'],
  [['lcp', 'Loading'], ['inp', 'Responsiveness'], ['cls', 'Visual stability']].map(([k, what]) => {
    const m = METRICS[k];
    const f = (v) => (k === 'cls' ? String(v) : k === 'lcp' ? `${v / 1000} s` : `${v} ms`);
    return [`<abbr title="${m.name}">${m.label}</abbr>`, what, `${f(m.good)} or less`, `over ${f(m.good)} up to ${f(m.poor)}`, `over ${f(m.poor)}`];
  }), 'Core Web Vitals thresholds, judged at the 75th percentile of page visits').replace('class="scroll"', 'class="scroll fit"');

// Data files
out('data/checklists/all.json', JSON.stringify(checks, null, 1));
for (const [id] of CATEGORIES) out(`data/checklists/${id}.json`, JSON.stringify(checks.filter((c) => c.category === id), null, 1));
out('data/metrics/thresholds.json', JSON.stringify(METRICS, null, 2));
out('data/platforms/platforms.json', JSON.stringify(PLATFORMS.map(([id, name, summary, methods, limitations, example, docs]) => ({ id, name, summary, methods, limitations, example, docs })), null, 2));
const auditMap = {};
for (const c of checks) for (const a of c.audits) (auditMap[a] ??= []).push(c.id);
out('data/recommendations/audit-map.json', JSON.stringify(auditMap, null, 2));

page('index.html', {
  title: 'Core Web Vitals Toolkit: free checklist and performance tools',
  description: 'Free, open-source Core Web Vitals checklist and website performance optimization toolkit for SEO professionals and web developers.',
  jsonld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Core Web Vitals Toolkit', url: SITE_URL, applicationCategory: 'DeveloperApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: brand.person },
  body: `<h1>Find and fix Core Web Vitals problems</h1>
<p class="lead">Test a page with PageSpeed Insights, work through ${checks.length} checks and keep a record of what changed. No account, no tracking; your data stays in this browser.</p>
<form class="row" action="pages/analyzer.html" method="get">
${field('Page address', '<input name="url" type="text" inputmode="url" placeholder="https://example.com" required>')}
<button type="submit">Open in analyzer</button>
</form>
${thresholds()}
<p>Google assesses these from real visits, collected over 28 days. A lab test helps you debug but is not the assessment. <a href="pages/docs.html#data">How field and lab data differ</a>.</p>
<h2>Tools</h2>
<dl class="tools">
<dt><a href="pages/analyzer.html">Analyzer and bulk testing</a></dt><dd>Field data, lab data and findings for one URL or a list of up to 25.</dd>
<dt><a href="pages/checklist.html">Interactive checklist</a></dt><dd>Separate mobile and desktop progress for each website, with notes and export.</dd>
<dt><a href="pages/platforms.html">Platform guides</a></dt><dd>${PLATFORMS.length} platforms, including WordPress, WooCommerce, Shopify and Next.js.</dd>
<dt><a href="pages/compare.html">Compare results</a></dt><dd>Before and after values and trends for results you saved.</dd>
<dt><a href="pages/budget.html">Performance budget</a></dt><dd>Set limits for weight and requests and compare them with measurements.</dd>
<dt><a href="pages/reports.html">Reports</a></dt><dd>PDF, CSV, JSON, Markdown, HTML or print.</dd>
</dl>
${brand.assistance(REPO, 'Slow pages or failing Core Web Vitals are a good place to start.')}
${brand.explore('cwv')}`,
});

const catOpts = opts(CATEGORIES.map(([id, name]) => [id, name]));
page('pages/checklist.html', {
  title: 'Core Web Vitals checklist with 145 checks', script: 'pages/checklist.js',
  description: 'Interactive Core Web Vitals checklist covering LCP, INP, CLS, server response, images, CSS, JavaScript, fonts, caching, WordPress and WooCommerce.',
  body: `<h1>Checklist</h1>
<p>${checks.length} checks. Progress is saved in this browser. Completion is a record of work done, not a performance score.</p>
<section class="panel" aria-labelledby="proj-h"><h2 id="proj-h">Project</h2>
<div class="row">${field('Website', '<select id="project"></select>')}${field('New website name', '<input id="project-name" maxlength="80">')}
<button type="button" id="new-project">Add</button><button type="button" id="delete-project">Delete</button></div>
<p><progress id="overall" max="100" value="0" aria-label="Checklist completion"></progress> <span id="overall-text">0 completed</span></p>
<details><summary>Critical checks still open (<span id="critical-count">0</span>)</summary><ul id="critical"></ul></details>
<div class="row"><button type="button" id="copy">Copy shown</button><button type="button" id="export">Export data</button>
${field('Import data', '<input type="file" id="import" accept=".json,application/json">')}
<button type="button" data-reset="all">Reset all</button></div></section>
<form id="filters" class="row filters" aria-label="Filter checks">
${field('Checklist for', `<select name="device">${opts([['mobile', 'Mobile'], ['desktop', 'Desktop']])}</select>`)}
${field('Search', '<input type="search" name="q">')}
${field('Category', `<select name="category"><option value="">All</option>${catOpts}</select>`)}
${field('Priority', `<select name="priority"><option value="">All</option>${opts(['Critical', 'High', 'Medium', 'Low'].map((x) => [x, x]))}</select>`)}
${field('Platform', `<select name="platform"><option value="">All</option>${opts(PLATFORMS.map(([id, name]) => [id, name]))}</select>`)}
${field('Difficulty', `<select name="difficulty"><option value="">All</option>${opts(['Easy', 'Moderate', 'Hard'].map((x) => [x, x]))}</select>`)}
${field('Status', `<select name="status"><option value="">All</option>${opts(STATUSES.map((s) => [s, STATUS_LABEL[s]]))}</select>`)}
<button type="reset">Clear filters</button></form>
<p id="count" role="status"></p>
<p id="empty" class="notice" hidden>No checks match these filters.</p>
${CATEGORIES.map(([id, name]) => `<section class="category" aria-labelledby="cat-${id}">
<div class="cat-head"><h2 id="cat-${id}">${name}</h2><span data-progress="${id}"></span><button type="button" data-reset="${id}">Reset category</button></div>
${checks.filter((c) => c.category === id).map((c) => `<article class="check" id="${c.id}">
<div class="check-head"><h3>${c.id} ${esc(c.title)}</h3><span class="tag p-${c.priority.toLowerCase()}">${c.priority}</span><span class="tag">${c.difficulty}</span></div>
<p>${esc(c.description)}</p>
<details><summary>How to check and fix<span class="sr"> ${c.id}</span></summary><dl>
<dt>Why it matters</dt><dd>${esc(c.why)}</dd><dt>Affects</dt><dd>${c.metric}</dd>
<dt>Platforms</dt><dd>${c.platforms.map((p) => PLATFORMS.find((x) => x[0] === p)?.[1] ?? 'All').join(', ')}</dd>
<dt>Identify</dt><dd>${esc(c.identify)}</dd><dt>Fix</dt><dd>${esc(c.fix)}${c.code ? code(c.code) : ''}</dd>
<dt>Verify</dt><dd>${esc(c.verify)}</dd><dt>Verification</dt><dd>${c.verification}</dd>
<dt>Documentation</dt><dd><a href="${c.reference}" rel="noopener">${c.reference.replace('https://', '')}</a></dd></dl></details>
</article>`).join('\n')}
</section>`).join('\n')}`,
});

const strategy = (id) => field('Device', `<select id="${id}">${opts([['mobile', 'Mobile'], ['desktop', 'Desktop']])}</select>`);
page('pages/analyzer.html', {
  title: 'Website performance analyzer (PageSpeed Insights)', script: 'pages/analyzer.js',
  description: 'Test one page or a list of URLs with the official PageSpeed Insights API and see field data, lab data and matching checklist actions.',
  body: `<h1>Analyzer</h1>
<p>Sends the address you enter to Google's PageSpeed Insights API, directly from your browser.</p>
<details class="panel"><summary>API key (optional)</summary>
<p>Without a key, Google's shared quota is often used up. A free key is described in the <a href="docs.html#api">setup guide</a>. Restrict it to this site's address and to the PageSpeed Insights API.</p>
<div class="row">${field('API key', '<input id="key" type="password" autocomplete="off" spellcheck="false">')}<label class="inline"><input type="checkbox" id="remember"> Keep it in this browser</label></div></details>
<form id="single" class="row">${field('Page address', '<input id="url" type="text" inputmode="url" placeholder="https://example.com" required>')}${strategy('strategy')}<button type="submit">Analyze</button></form>
<p><span id="loading" class="spinner" hidden>Working</span> <button type="button" id="cancel" hidden>Cancel</button></p>
<section id="results" tabindex="-1" aria-live="polite"><p class="muted">No result yet.</p></section>
<h2>Without the API</h2>
<p>Import a saved PageSpeed Insights API response, or type values you measured to see their ratings.</p>
${field('Import PageSpeed JSON', '<input type="file" id="import-psi" accept=".json,application/json">')}
<form id="manual" class="row">${field('LCP (seconds)', '<input id="m-lcp" type="number" min="0" step="0.1">')}${field('INP (ms)', '<input id="m-inp" type="number" min="0" step="1">')}${field('CLS', '<input id="m-cls" type="number" min="0" step="0.01">')}</form>
<div id="manual-result" aria-live="polite"></div>
<h2 id="bulk-h">Bulk testing</h2>
<p>Up to 25 URLs, one request at a time with a pause between them. Keep the tab open.</p>
<form id="bulk">${field('URLs, one per line', '<textarea id="list" rows="6" required></textarea>')}
<div class="row">${field('Or load a CSV (first column)', '<input type="file" id="csv-file" accept=".csv,.txt,text/csv">')}${strategy('bulk-strategy')}<button type="submit">Run</button></div></form>
<p id="bulk-note"></p>
<div class="row">${field('Show', `<select id="bulk-filter">${opts([['', 'All'], ['done', 'Done'], ['failed', 'Request failed'], ['cancelled', 'Cancelled'], ['passed', 'Passed assessment'], ['failed-cwv', 'Failed assessment'], ['insufficient', 'No field data']])}</select>`)}<button type="button" id="bulk-retry" disabled>Retry unfinished</button><button type="button" id="bulk-export" disabled>Export CSV</button></div>
<div id="bulk-table" aria-live="polite"></div>
${brand.contextual('#results', 'Need help improving your website performance?', 'Get professional assistance with Core Web Vitals and website speed optimization')}
${brand.contextual('#manual-result', 'Need help improving your website performance?', 'Get professional assistance with Core Web Vitals and website speed optimization')}
${brand.contextual('#bulk-table', 'Need help improving your website performance?', 'Get professional assistance with Core Web Vitals and website speed optimization')}`,
});

page('pages/compare.html', {
  title: 'Compare performance results', script: 'pages/compare.js',
  description: 'Compare saved PageSpeed results, view improvements and regressions and export your history.',
  body: `<h1>Compare results</h1>
<p>Results saved by the analyzer in this browser. Field and lab values are always compared separately.</p>
<div class="row"><button type="button" id="export-json">Export JSON</button><button type="button" id="export-csv">Export CSV</button><button type="button" id="clear">Delete all</button></div>
<div id="history"></div>
<h2>Before and after</h2><div id="comparison"></div>
<h2>Trend</h2>
<form id="trend-form" class="row">${field('Page and device', '<select name="series"></select>')}
${field('Metric', `<select name="metric">${opts(['lcp', 'inp', 'cls', 'fcp', 'ttfb', 'tbt', 'si'].map((k) => [k, METRICS[k].label]))}</select>`)}
${field('Data', `<select name="source">${opts([['lab', 'Lab'], ['field', 'Field (URL)'], ['originField', 'Field (origin)']])}</select>`)}</form>
<div id="chart"></div>
${brand.contextual('#comparison', 'Need help improving your website performance?', 'Get professional assistance with Core Web Vitals and website speed optimization')}`,
});

page('pages/budget.html', {
  title: 'Performance budget calculator', script: 'pages/budget.js',
  description: 'Set page weight, JavaScript, CSS, image, font and request budgets and compare them with measured values.',
  body: `<h1>Performance budget</h1>
<p>Budgets are your own targets; the starting values are examples, not a Google rule.</p>
<form id="budget-form">
<div class="scroll" tabindex="0"><table><caption>Budgets and measured values</caption><thead><tr><th scope="col">Resource</th><th scope="col">Budget</th><th scope="col">Measured</th></tr></thead><tbody>
${BUDGET_FIELDS.map(([id, label, unit, value]) => `<tr><th scope="row">${label}${unit ? ` (${unit})` : ''}</th><td><input type="number" min="0" name="budget-${id}" value="${value}" aria-label="${label} budget"></td><td><input type="number" min="0" name="actual-${id}" aria-label="${label} measured"></td></tr>`).join('\n')}
</tbody></table></div>
<div class="row">${field('Connection', `<select name="connection">${opts(CONNECTIONS.map((c, i) => [i, c[0]]))}</select>`)}<button type="button" id="prefill">Fill from latest result</button></div>
</form>
<div id="budget-result" aria-live="polite"></div>`,
});

page('pages/reports.html', {
  title: 'Core Web Vitals report generator', script: 'pages/reports.js',
  description: 'Create PDF, CSV, JSON, Markdown or printable HTML reports from saved results and checklist progress.',
  body: `<h1>Reports</h1>
<form id="report-form">
<div class="row">${field('Saved result', '<select name="result"><option value="">None (checklist only)</option></select>')}
${field('Include checklist', `<select name="device">${opts([['mobile', 'Mobile'], ['desktop', 'Desktop'], ['', 'No']])}</select>`)}
${field('Prepared by (optional)', '<input name="brand" maxlength="80">')}${field('Contact or note (optional)', '<input name="note" maxlength="300">')}</div>
<label class="inline"><input type="checkbox" id="credit" name="credit" checked> Add toolkit attribution and a help link</label>
<div class="row">${[['pdf', 'PDF'], ['csv', 'CSV'], ['json', 'JSON'], ['md', 'Markdown'], ['html', 'HTML'], ['print', 'Print']].map(([f, l]) => `<button type="button" data-format="${f}">${l}</button>`).join('')}</div>
</form>
<h2>Preview</h2><div id="preview" class="report"></div>
${brand.contextual('#preview', 'Need help improving your website performance?', 'Get professional assistance with Core Web Vitals and website speed optimization')}`,
});

page('pages/platforms.html', {
  title: 'Platform performance guides', description: 'Core Web Vitals guides for WordPress, WooCommerce, Shopify, Magento, Next.js, React, Vue, Angular, Webflow, Wix, Squarespace and PHP.',
  body: `<h1>Platform guides</h1><dl class="tools">${PLATFORMS.map(([id, name, summary]) => `<dt><a href="platforms/${id}.html">${name}</a></dt><dd>${esc(summary)}</dd>`).join('')}</dl>`,
});
for (const [id, name, summary, methods, limitations, example, docs] of PLATFORMS) {
  const specific = checks.filter((c) => c.platforms.includes(id) && c.platforms.length < 4);
  page(`pages/platforms/${id}.html`, {
    title: `${name}: Core Web Vitals guide`, description: `${name} performance optimisation: methods, limitations and a filtered Core Web Vitals checklist.`,
    body: `<p><a href="../platforms.html">Platform guides</a></p><h1>${name}</h1><p class="lead">${esc(summary)}</p>
<h2>What to do</h2>${ul(methods)}${example ? `<h2>Example</h2>${code(example)}` : ''}
<h2>Limitations</h2>${ul(limitations)}
${specific.length ? `<h2>Checks specific to this platform</h2><ul>${specific.map((c) => `<li><a href="../checklist.html#${c.id}">${c.id} ${esc(c.title)}</a></li>`).join('')}</ul>` : ''}
<p><a class="button" href="../checklist.html?platform=${id}">Open the checklist filtered for ${name}</a></p>
<p>Documentation: <a href="${docs}" rel="noopener">${docs.replace('https://', '')}</a></p>`,
  });
}

page('pages/docs.html', {
  title: 'Core Web Vitals reference and documentation', description: 'Thresholds, field and lab data, CrUX, API key setup, budgets, monitoring and Lighthouse CI for the toolkit.',
  body: `<h1>Documentation</h1>
<nav aria-label="On this page"><ul><li><a href="docs.html#thresholds">Thresholds</a></li><li><a href="docs.html#data">Field and lab data</a></li><li><a href="docs.html#use">Using the toolkit</a></li><li><a href="docs.html#api">API key setup</a></li><li><a href="docs.html#more">Monitoring, CI and extension</a></li></ul></nav>
<h2 id="thresholds">Thresholds</h2>${thresholds()}
<p>A page passes when LCP, INP and CLS are all good at the 75th percentile. When there is not enough INP data, LCP and CLS decide.</p>
<h2 id="data">Field and lab data</h2>
<dl>
<dt>Field data</dt><dd>Measured from real visits. Google's source is the Chrome UX Report (CrUX), from eligible Chrome users.</dd>
<dt>Lab data</dt><dd>One simulated load, for example Lighthouse. Good for debugging, not for the assessment.</dd>
<dt>75th percentile</dt><dd>Three quarters of visits were at least this good.</dd>
<dt>28-day window</dt><dd>PageSpeed Insights and the CrUX API report a rolling 28 days, so fixes show gradually.</dd>
<dt>URL or origin</dt><dd>URL data is for one page. Origin data covers the whole site and is shown when a page has too little traffic.</dd>
<dt>Mobile and desktop</dt><dd>Assessed separately.</dd>
<dt>Not enough data</dt><dd>Low-traffic pages may have no field data. That is not a pass or a fail.</dd>
<dt>Lighthouse score</dt><dd>A weighted lab score out of 100. It is not the Core Web Vitals assessment.</dd>
<dt>Total Blocking Time</dt><dd>A lab measure of main-thread blocking during load. It is related to responsiveness but it is not INP, which is measured from real interactions.</dd>
</dl>
<p>References: <a href="https://web.dev/articles/vitals">web.dev: Web Vitals</a>, <a href="https://web.dev/articles/lab-and-field-data-differences">lab and field differences</a>, <a href="https://developer.chrome.com/docs/crux">CrUX</a>, <a href="https://developers.google.com/search/docs/appearance/core-web-vitals">Google Search</a>.</p>
<h2 id="use">Using the toolkit</h2>
<ol><li>Analyze your key templates on mobile and desktop. Results are saved automatically.</li><li>Start with the findings listed under "Detected by the audit".</li><li>Track the work on the checklist, one project per website.</li><li>Test again after each change and compare.</li><li>Export a report.</li></ol>
<p>Everything is stored in this browser's local storage. Clearing site data removes it, so export now and then.</p>
<h2 id="api">API key setup</h2>
<ol><li>Create a project in Google Cloud Console.</li><li>Enable the PageSpeed Insights API.</li><li>Create an API key.</li><li>Restrict it to that API, and to HTTP referrers for this site.</li><li>Paste it in the analyzer. It is only sent to Google.</li></ol>
<p>Never commit a key to a public repository. <a href="https://developers.google.com/speed/docs/insights/v5/get-started">Official instructions</a>.</p>
<p>Budget transfer times are estimates: total bytes divided by bandwidth plus four round trips.</p>
<h2 id="more">Monitoring, CI and extension</h2>
<ul><li><a href="${REPO}/tree/main/integrations/real-user-monitoring">Real user monitoring with web-vitals</a></li><li><a href="${REPO}/tree/main/integrations/lighthouse-ci">Lighthouse CI</a></li><li><a href="${REPO}/tree/main/extension">Browser extension</a></li></ul>`,
});

page('pages/faq.html', {
  title: 'Core Web Vitals Toolkit FAQ', description: 'Common questions about field data, Lighthouse scores, INP, API keys and data storage.',
  body: `<h1>Questions</h1>${FAQ.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('')}`,
});
page('pages/changelog.html', { title: 'Changelog: Core Web Vitals Toolkit', description: 'Release history of the Core Web Vitals Toolkit.', body: `<h1>Changelog</h1>${changelogHTML}` });
page('pages/about.html', {
  title: 'About the Core Web Vitals Toolkit', description: 'Who the toolkit is for and what it does not do.',
  body: `<h1>About</h1>
<p>A free toolkit for SEO professionals, developers, agencies and site owners who need to find what slows a page, fix it and show the result. It began as a short checklist and is maintained by <a href="https://github.com/dilipkumar06">Dilip Kumar</a>.</p>
<h2>What it does not do</h2>
<ul><li>It does not promise rankings or savings.</li><li>It does not run its own tests on a server; measurements come from Google's API or your own tools.</li><li>It does not collect anything about you.</li></ul>
${brand.authorSection()}`,
  jsonld: { '@context': 'https://schema.org', ...brand.person },
});
page('pages/contribute.html', {
  title: 'Contribute to the Core Web Vitals Toolkit', description: 'Report a problem, suggest a check or send a pull request.',
  body: `<h1>Contribute</h1>
<p>Corrections to checks, new platform notes and bug reports are welcome.</p>
<ul><li><a href="${REPO}/issues">Open an issue</a></li><li><a href="${REPO}/blob/main/CONTRIBUTING.md">Read the contribution guide</a></li><li><a href="${REPO}/blob/main/SECURITY.md">Report a security problem</a></li></ul>
<p>A new check needs a way to identify it, fix it, verify it and an official reference.</p>`,
});
page('pages/privacy.html', {
  title: 'Privacy: Core Web Vitals Toolkit', description: 'What the toolkit stores and what it sends.',
  body: `<h1>Privacy</h1>
<ul><li>No accounts, cookies, analytics or third-party advertising. The pages mention the author's paid services; nothing tracks whether you click.</li><li>The project enquiry page stores and sends nothing. It writes a message for you to copy.</li><li>Projects, notes, results and an optional API key stay in your browser's local storage.</li><li>When you run a test, the URL and your optional key go to Google's PageSpeed Insights API, under Google's terms and privacy policy.</li><li>The site is hosted on GitHub Pages, which logs visitor requests as described in GitHub's privacy statement.</li></ul>
<p>To delete everything, clear this site's data in your browser.</p>`,
});
page('pages/services.html', {
  title: 'Professional SEO services by Dilip Kumar', description: 'Technical SEO, WordPress, speed, structured data, audit and migration services from the maintainer of the Core Web Vitals Toolkit.',
  body: brand.servicesBody(),
});
page('pages/enquiry.html', {
  title: 'Project enquiry: Core Web Vitals Toolkit', description: 'Prepare a project enquiry for SEO or website optimization work and send it on LinkedIn.', script: 'pages/enquiry.js',
  body: brand.enquiryBody(),
});
page('404.html', { title: 'Page not found', description: 'The page you asked for does not exist.', noindex: true, body: '<h1>Page not found</h1><p><a href="./">Go to the home page</a> or <a href="pages/checklist.html">open the checklist</a>.</p>' });

out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);
out('.nojekyll', '');
console.log(`Built ${pages.length + 1} pages and ${checks.length} checks.`);

// Extensions cannot import files outside their own folder.
copyFileSync(join(ROOT, 'assets/js/lib/metrics.js'), join(ROOT, 'extension/metrics.js'));
out('extension/critical.js', `export default ${JSON.stringify(checks.filter((c) => c.priority === 'Critical').map(({ id, title }) => ({ id, title })), null, 1)};\n`);
