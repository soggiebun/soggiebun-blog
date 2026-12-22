import { defineConfig, devices } from '@playwright/test';

// 포트폴리오 화면을 예시 자료(tests/fixtures/projects)로 확인한다: npm run test:e2e:portfolio
// 예시는 빌드에 넣지 않으므로 개발 서버로 띄운다. --ignore-lock은 이미 떠 있는 다른 서버를 건드리지 않게 한다.
const PORT = 4410;

export default defineConfig({
  testDir: 'tests/e2e-portfolio',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
    env: { PORTFOLIO_FIXTURES: '1' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
