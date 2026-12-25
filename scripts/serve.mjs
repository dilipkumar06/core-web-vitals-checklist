// Small static server for local work. PORT and BASE mimic a GitHub Pages sub-folder.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = '/core-web-vitals-checklist/';
const PORT = Number(process.env.PORT) || 4173;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/') { res.writeHead(302, { location: BASE }); return res.end(); }
  let path = pathname.startsWith(BASE) ? decodeURIComponent(pathname.slice(BASE.length)) : null;
  if (path === '' || path?.endsWith('/')) path += 'index.html';
  const file = path === null ? null : resolve(join(ROOT, path));
  try {
    if (!file?.startsWith(ROOT + sep)) throw new Error('outside');
    const body = await readFile(file);
    // GitHub Pages compresses text too, so local speed tests stay comparable.
    const gzip = /gzip/.test(req.headers['accept-encoding']) && extname(file) !== '.png';
    res.writeHead(200, { 'content-type': `${TYPES[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, ...(gzip && { 'content-encoding': 'gzip' }) });
    res.end(gzip ? gzipSync(body) : body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(await readFile(join(ROOT, '404.html')).catch(() => 'Not found'));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}${BASE}`));
