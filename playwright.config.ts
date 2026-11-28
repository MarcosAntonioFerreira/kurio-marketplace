import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/e2e',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium-desktop',
      testIgnore: 'safari-layout.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
    {
      name: 'webkit-layout',
      testMatch: 'safari-layout.spec.ts',
      use: { ...devices['iPhone 15'] },
    },
  ],
  webServer: {
    command:
      'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
    url: baseURL,
  },
});
