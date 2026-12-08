import { defineConfig, devices } from '@playwright/test';

// 4321이 다른 프로세스에 점유돼 있으면 E2E_PORT=4400 처럼 바꿔 실행한다.
// --ignore-lock: 이미 떠 있는 다른 astro preview가 있어도 종료하지 않고 나란히 띄운다.
const PORT = Number(process.env.E2E_PORT ?? 4321);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
