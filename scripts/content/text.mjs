export const FAQ = [
  ['Is the checklist score a performance score?', 'No. It only counts the checks you marked as completed. Use field data to judge performance.'],
  ['Why is there no field data for my page?', 'The Chrome UX Report publishes data only when a page or origin has enough eligible traffic. The analyzer then shows origin data if it exists, and lab data.'],
  ['Why does Lighthouse give a high score while Core Web Vitals fail?', 'The score is a single simulated run. The assessment uses real visitors at the 75th percentile over 28 days, on their devices and networks.'],
  ['Why is INP missing from lab results?', 'INP needs real interactions. Total Blocking Time is shown as a lab hint only and is not the same thing.'],
  ['Do I need an API key?', 'Not to try it. Requests without a key share a small quota and often hit the limit. A free PageSpeed Insights API key from Google Cloud removes that problem for normal use.'],
  ['Where is my data stored?', 'In your browser only. There is no account and no server belonging to this project.'],
  ['How do I move data to another computer?', 'Use Export on the checklist page, then Import on the other computer.'],
  ['Can I test a local or password-protected site?', 'Not with PageSpeed Insights, which needs a public address. Run Lighthouse in DevTools and enter or import the results.'],
];

export const changelogHTML = `<h2>1.1.1</h2><ul><li>Enquiry form: the button stays off until the page is ready. Before, pressing it on a slow connection could put the details you typed in the page address.</li><li>Buttons that need page data stay off until it has loaded, instead of ignoring the first press.</li><li>New link preview images that name the tool.</li><li>More space between links in lists, so they are easier to tap.</li></ul><h2>1.1.0</h2><ul><li>Footer and cross-links name the Dilip Kumar SEO Tools family.</li><li>Result pages link to the enquiry page and LinkedIn.</li><li>Services page lists common problems and what you receive.</li></ul>
<h2>1.0.0</h2>
<p>First toolkit release. The original checklist became a set of tools:</p>
<ul>
<li>145 checks with filters, notes, several projects, import and export</li>
<li>Analyzer and bulk testing with the PageSpeed Insights API</li>
<li>Saved results, comparison, trends, performance budgets and reports</li>
<li>Platform guides, browser extension, Lighthouse CI and real user monitoring examples</li>
</ul>`;
