import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const SPA_PREFIXES = ['/kurs/', '/szkolenie/'];
const SPA_EXACT = new Set(['/', '/login', '/dolacz', '/panel', '/profil', '/admin', '/szkolenia']);

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);
    const ext = path.extname(pathname).toLowerCase();

    if (!ext && (SPA_EXACT.has(pathname) || SPA_PREFIXES.some((p) => pathname.startsWith(p)))) {
      const html = await fs.readFile(path.join(__dirname, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'] });
      res.end(html);
      return;
    }

    // Resolve relative asset paths when loaded from nested routes like /kurs/slug
    let normalizedRel = pathname;
    if (ext) {
      for (const prefix of SPA_PREFIXES) {
        if (pathname.startsWith(prefix)) {
          normalizedRel = pathname.slice(prefix.length);
          break;
        }
      }
    }

    const safePath = path.normalize(normalizedRel).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(__dirname, safePath);

    try {
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      const html = await fs.readFile(path.join(__dirname, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'] });
      res.end(html);
    }
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal server error');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Euronet Group E-Learning Platform running at http://127.0.0.1:${PORT}`);
});
