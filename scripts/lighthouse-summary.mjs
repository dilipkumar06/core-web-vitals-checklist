import { readFileSync, appendFileSync } from 'node:fs';
const dir = process.argv[2];
const rows = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')).filter((r) => r.isRepresentativeRun).map((r) => {
  const s = r.summary;
  return `| ${new URL(r.url).pathname} | ${['performance', 'accessibility', 'best-practices', 'seo'].map((k) => Math.round(s[k] * 100)).join(' | ')} |`;
});
const text = ['| Page | Performance | Accessibility | Best practices | SEO |', '|---|---|---|---|---|', ...rows].join('\n');
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
