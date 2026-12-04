import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const root = new URL('../' + (process.argv.includes('--dist') ? 'dist/' : ''), import.meta.url);
const port = Number(process.env.PORT || 4173);
const types = { html: 'text/html', mjs: 'text/javascript', css: 'text/css', js: 'text/javascript' };
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (!/^\/(?:index\.html|workbench\.css|offline\.js|src\/(?:[a-z-]+\/)*[a-z-]+\.mjs)?$/.test(path)) {
    response.writeHead(404).end();
    return;
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  try {
    const bytes = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': types[file.split('.').pop()] + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Study CAS at http://127.0.0.1:' + port));
