import { createServer } from 'node:http';
import { access, readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { routeName } from './routes.mjs';

const dist = new URL('../dist/', import.meta.url);
const shell = new URL('index.html', dist);
const port = Number(process.env.PORT ?? 8000);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

await access(shell);
createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const { pathname } = new URL(request.url, 'http://localhost');
  const name = routeName(pathname);
  const asset = /^\/(?:favicon\.ico|assets\/[a-z.-]+|lessons\/[a-z0-9-]+\.json)$/.test(pathname);

  try {
    if (!name && !asset) {
      response.writeHead(404).end();
      return;
    }
    if (name) await access(new URL('lessons/' + name + '.json', dist));
    const file = name ? shell : new URL(pathname.slice(1), dist);
    const content = await readFile(file);
    response.setHeader('Content-Type', types[extname(file.pathname)] ?? 'application/octet-stream');
    response.setHeader('Cache-Control', 'no-cache');
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Course running at http://localhost:' + port));
