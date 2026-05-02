import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const explicitPort = Boolean(process.env.PORT || process.argv[2]);
const preferredPort = Number(process.env.PORT || process.argv[2] || 8080);

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(body);
}

function resolveRequestPath(url) {
  const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const requested = normalize(join(root, pathname));
  if (requested !== root && !requested.startsWith(`${root}${sep}`)) return null;
  return requested;
}

async function handleRequest(req, res) {
  if (!['GET', 'HEAD'].includes(req.method || '')) {
    send(res, 405, 'Method not allowed');
    return;
  }

  let filePath = resolveRequestPath(req.url || '/');
  if (!filePath) {
    send(res, 403, 'Forbidden');
    return;
  }

  let fileStat;
  try {
    fileStat = await stat(filePath);
    if (fileStat.isDirectory()) {
      filePath = join(filePath, 'index.html');
      fileStat = await stat(filePath);
    }
  } catch {
    send(res, 404, 'Not found');
    return;
  }

  res.writeHead(200, {
    'content-type': MIME_TYPES[extname(filePath)] || 'application/octet-stream',
    'content-length': fileStat.size
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  createReadStream(filePath).pipe(res);
}

function listen(port) {
  const server = createServer(handleRequest);
  const handleListenError = (error) => {
    if (error.code === 'EADDRINUSE' && !explicitPort && port < preferredPort + 20) {
      server.close();
      listen(port + 1);
      return;
    }
    throw error;
  };

  server.once('error', handleListenError);
  server.listen(port, () => {
    server.off('error', handleListenError);
    console.log(`ChessUp Chess Studio running at http://localhost:${port}`);
  });
}

listen(preferredPort);
