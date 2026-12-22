import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { lock } from '../../tools/mockup/lib/lock.mjs';
import { serve } from '../../tools/mockup/lib/server.mjs';

test('잘못된 주소는 404로 돌려주고 서버는 계속 돈다', async () => {
  const server = await serve(0);
  try {
    expect((await fetch(`${server.url}/%E0%A4%A`)).status).toBe(404);
    expect((await fetch(`${server.url}/stage/index.html`)).status).toBe(200);
  } finally {
    server.close();
  }
});

test('다른 폴더에서 찍고 있으면 막고, 끝나거나 죽은 잠금은 넘겨받는다', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'mockup-')), 'test.lock');
  const release = lock(file);
  expect(() => lock(file)).toThrow(String(process.pid));
  release();
  expect(existsSync(file)).toBe(false);
  writeFileSync(file, JSON.stringify({ pid: 2 ** 30, dir: 'gone' }));
  const again = lock(file);
  again();
  expect(existsSync(file)).toBe(false);
});
