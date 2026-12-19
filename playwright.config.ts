import { defineConfig, devices } from '@playwright/test';

// e2e-check 는 서버를 직접 띄우고 E2E_BASE_URL 을 주므로 그때는 webServer 를 끈다
const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  ...(process.env.E2E_BASE_URL
    ? {}
    : { webServer: { command: 'npm run dev', url: `http://localhost:${PORT}`, reuseExistingServer: true } }),
});
