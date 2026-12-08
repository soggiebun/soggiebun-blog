import { defineConfig, devices } from '@playwright/test';

// 4321이 다른 프로세스에 점유돼 있으면 E2E_PORT=4400 처럼 바꿔 실행한다.
// E2E_PORT를 지정했을 때만 --ignore-lock을 붙인다: 이미 떠 있는 다른 astro preview를
// 종료하지 않고 나란히 띄우는 경우용이다. 기본 실행에서는 붙이지 않아 충돌이 그대로 드러난다.
const PORT = Number(process.env.E2E_PORT || 4321);
const IGNORE_LOCK = process.env.E2E_PORT ? ' --ignore-lock' : '';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT}${IGNORE_LOCK}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
