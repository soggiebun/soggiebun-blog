import { expect, test } from 'vitest';
import { projectsDir } from '../../src/lib/project-source';

const argv = (...args: string[]) => ['node', 'astro.mjs', ...args];
const ON = { PORTFOLIO_FIXTURES: '1' };

test('예시를 켜지 않으면 어떤 명령이든 실제 프로젝트를 읽는다', () => {
  for (const env of [{}, { PORTFOLIO_FIXTURES: '' }, { PORTFOLIO_FIXTURES: '0' }, { WORKERS_CI: '1' }]) {
    for (const command of ['dev', 'build']) expect(projectsDir(env, argv(command))).toBe('./src/content/projects');
  }
});

test('예시는 개발 서버에서만 읽는다', () => {
  expect(projectsDir(ON, argv('dev', '--port', '4410'))).toBe('./tests/fixtures/projects');
});

test.each([[['build']], [['build', '--mode', 'dev']], [['sync']], [[]]])('개발 서버가 아니면 Cloudflare가 아니어도 멈춘다: %j', (args) => {
  expect(() => projectsDir(ON, argv(...args))).toThrow('PORTFOLIO_FIXTURES');
});

test('Cloudflare 빌드 환경에서는 개발 서버여도 멈춘다', () => {
  expect(() => projectsDir({ ...ON, WORKERS_CI: '1' }, argv('dev'))).toThrow('PORTFOLIO_FIXTURES');
});
