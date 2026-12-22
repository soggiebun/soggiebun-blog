// tools/mockup을 브라우저에 보여 주는 작은 서버
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { ROOT } from './project.mjs';

const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm' };

/** 4560이 쓰이고 있으면 빈 포트를 고른다. */
export async function serve(port = 4560) {
  const server = http.createServer((q, r) => {
    let name;
    try {
      name = decodeURIComponent(q.url.split('?')[0]);
    } catch {
      return r.writeHead(404).end();
    }
    const f = path.join(ROOT, name);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(r);
  });
  const listen = (p) =>
    new Promise((ok, no) => {
      server.once('error', no);
      server.listen(p, '127.0.0.1', () => {
        server.off('error', no);
        ok();
      });
    });
  await listen(port).catch((e) => {
    if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e;
    return listen(0);
  });
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
