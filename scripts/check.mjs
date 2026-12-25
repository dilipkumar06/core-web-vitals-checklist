// Checks every built page for broken local links, duplicate ids and missing metadata.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const pages = [join(ROOT, 'index.html'), join(ROOT, '404.html'), ...walk(join(ROOT, 'pages'))];
const html = new Map(pages.map((p) => [p, readFileSync(p, 'utf8')]));
const problems = [];
const titles = new Map(), descriptions = new Map();

for (const [file, source] of html) {
  const name = relative(ROOT, file).replace(/\\/g, '/');
  const bad = (m) => problems.push(`${name}: ${m}`);
  const text = source.replace(/<pre[\s\S]*?<\/pre>/g, '');
  const title = text.match(/<title>(.*?)<\/title>/)?.[1];
  const description = text.match(/name="description" content="(.*?)"/)?.[1];
  if (!title) bad('no title'); else if (titles.has(title)) bad(`title repeats ${titles.get(title)}`); else titles.set(title, name);
  if (!description) bad('no description'); else if (descriptions.has(description)) bad(`description repeats ${descriptions.get(description)}`); else descriptions.set(description, name);
  if ((text.match(/<h1[\s>]/g) ?? []).length !== 1) bad('needs exactly one h1');
  if (name !== '404.html' && !text.includes('rel="canonical"')) bad('no canonical');
  if (/<img(?![^>]*\salt=)/.test(text)) bad('image without alt');
  const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) bad('duplicate id');
  for (const [, target] of text.matchAll(/\s(?:href|src|action)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(target)) continue;
    const [path, hash] = target.split('#');
    const clean = path.split('?')[0];
    if (name === '404.html') { if (clean && !clean.startsWith('/') && !existsSync(join(ROOT, clean))) bad(`broken link ${target}`); continue; }
    let dest = clean ? join(dirname(file), clean) : file;
    if (existsSync(dest) && statSync(dest).isDirectory()) dest = join(dest, 'index.html');
    if (!existsSync(dest)) { bad(`broken link ${target}`); continue; }
    if (hash && html.has(dest) && !html.get(dest).includes(`id="${hash}"`)) bad(`missing anchor ${target}`);
  }
}
console.log(problems.length ? problems.join('\n') : `${pages.length} pages checked, no problems.`);
process.exitCode = problems.length ? 1 : 0;
