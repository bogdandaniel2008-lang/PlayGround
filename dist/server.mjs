import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve(process.env.STATIC_ROOT || process.cwd());
const port = Number(process.env.PORT || process.env.APP_PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  let file;
  try { file = resolve(root, `.${decodeURIComponent(pathname)}`); } catch { file = resolve(root, 'index.html'); }
  if (file !== root && !file.startsWith(`${root}${sep}`)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(content);
  } catch {
    if (!extname(pathname) || pathname.endsWith('/')) {
      response.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-store' });
      response.end(await readFile(resolve(root, 'index.html')));
    } else {
      response.writeHead(404).end('Not found');
    }
  }
}).listen(port, '0.0.0.0', () => console.log(`Sole Mate is ready at http://localhost:${port}`));
