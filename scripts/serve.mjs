import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

// Serve only the preview outputs on loopback. Never map user input to disk paths.
const assets = new Map([
  ['/', ['text/html; charset=utf-8', readFileSync('dist-preview/index.html')]],
  ['/app.js', ['text/javascript; charset=utf-8', readFileSync('dist-preview/app.js')]],
  ['/style.css', ['text/css; charset=utf-8', readFileSync('dist-preview/style.css')]],
  ['/landscape.png', ['image/png', readFileSync('dist-preview/landscape.png')]],
  ['/vazirmatn.woff2', ['font/woff2', readFileSync('dist-preview/vazirmatn.woff2')]],
  ['/LICENSE.txt', ['text/plain; charset=utf-8', readFileSync('dist-preview/LICENSE.txt')]],
]);
const host = '127.0.0.1';
export async function serve(port) {
  const server = createServer((request, response) => {
    const entry = assets.get(request.url);
    const headers = {
      'Content-Security-Policy':
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
      'Permissions-Policy': 'geolocation=()',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    };
    if (
      !entry ||
      !['GET', 'HEAD'].includes(request.method) ||
      request.headers.host !== host + ':' + port
    ) {
      response.writeHead(request.url === '/favicon.ico' ? 204 : 404, headers).end();
      return;
    }
    const [type, body] = entry;
    response.writeHead(200, { ...headers, 'Content-Type': type }).end(body);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, host, resolve));
  return () => server[Symbol.asyncDispose]();
}

if (import.meta.main) {
  const port = Number(process.argv[2] ?? 4173);
  await serve(port);
  console.log('Offline preview at http://' + host + ':' + port + '/');
}
