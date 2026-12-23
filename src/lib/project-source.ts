/**
 * 프로젝트를 읽을 폴더. PORTFOLIO_FIXTURES=1이면 화면 확인·E2E용 예시를 읽는다.
 * 예시가 배포물에 섞이지 않게, 개발 서버(`astro dev`)가 아니면 멈춘다.
 */
export function projectsDir(env: Record<string, string | undefined>, argv: string[]): string {
  if (env.PORTFOLIO_FIXTURES !== '1') return './src/content/projects';
  if (argv[2] !== 'dev' || env.WORKERS_CI) {
    throw new Error('PORTFOLIO_FIXTURES=1은 개발 서버(astro dev)에서만 쓸 수 있어요. 빌드하려면 이 환경 변수를 지워 주세요');
  }
  return './tests/fixtures/projects';
}
