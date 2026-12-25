import { measurePage } from './measure.js';
import { METRICS, RATING, classify, format } from './metrics.js';
import critical from './critical.js';

const TOOLKIT = 'https://dilipkumar06.github.io/core-web-vitals-checklist/';
const $ = (s) => document.querySelector(s);
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const web = /^https?:/.test(tab?.url ?? '');
let results = null;

$('#page').textContent = web ? tab.url : 'Open a web page to measure it.';
$('#measure').disabled = !web;
if (web) {
  $('#psi').href = `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(tab.url)}`;
  $('#analyzer').href = `${TOOLKIT}pages/analyzer.html?url=${encodeURIComponent(tab.url)}`;
}

$('#measure').addEventListener('click', async () => {
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: measurePage });
    results = result;
    $('#results tbody').replaceChildren(...Object.entries(result).map(([k, v]) => {
      const row = document.createElement('tr');
      for (const text of [METRICS[k].label, format(k, v), RATING[classify(k, v)]]) row.insertCell().textContent = text;
      return row;
    }));
    $('#results').hidden = false;
    $('#message').textContent = '';
  } catch {
    $('#message').textContent = 'This page does not allow extensions to read it.';
  }
});

const origin = web ? new URL(tab.url).origin : 'none';
const saved = (await chrome.storage.local.get(origin))[origin] ?? {};
$('#checks').replaceChildren(...critical.map((c) => {
  const item = document.createElement('li');
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = Boolean(saved[c.id]);
  box.disabled = !web;
  box.addEventListener('change', () => { saved[c.id] = box.checked; chrome.storage.local.set({ [origin]: saved }); });
  label.append(box, `${c.id} ${c.title}`);
  item.append(label);
  return item;
}));

$('#export').addEventListener('click', () => {
  const data = { url: web ? tab.url : null, date: new Date().toISOString(), measurements: results, note: 'Single visit, not field data.', checks: critical.map((c) => ({ ...c, done: Boolean(saved[c.id]) })) };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'cwv-findings.json';
  a.click();
});
