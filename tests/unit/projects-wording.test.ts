import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

const DIR = 'src/content/projects/';
const files = readdirSync(DIR).filter((f) => f.endsWith('.yaml'));

// 사용자 결정(2026.12.23): 캡션, 대체 글, 본문 어디에도 적지 않는다.
test.each(files)("%s에 '개선 시안'이라는 말이 없다", (file) => {
  expect(readFileSync(DIR + file, 'utf8')).not.toMatch(/개선\s*시안/);
});
