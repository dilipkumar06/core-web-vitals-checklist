import test from 'node:test';
import assert from 'node:assert/strict';
import * as report from '../assets/js/lib/report.js';
import { toPDF } from '../assets/js/lib/pdf.js';
import { AUTHOR, CREDIT, TOOLS } from '../assets/js/lib/author.js';

test('author details are consistent', () => {
  assert.equal(AUTHOR.linkedin, 'https://www.linkedin.com/in/dilipkumar06/');
  assert.equal(TOOLS.length, 3);
});

test('report attribution is optional', () => {
  const plain = report.build({ result: null, checklist: null, brand: { name: '', note: '' } });
  const credited = { ...plain, credit: { text: CREDIT, url: 'https://example.com/services' } };
  const render = (r) => [report.toHTML(r), report.toMarkdown(r), report.toCSV(r), report.toJSON(r), new TextDecoder().decode(toPDF(r))];
  for (const out of render(credited)) assert.ok(out.includes('open-source SEO Toolkit'));
  for (const out of render(plain)) assert.ok(!out.includes('open-source SEO Toolkit'));
});
