import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5174',
    viewport: { width: 360, height: 640 },
    hasTouch: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
      testIgnore: 'full-playthrough.spec.ts',
    },
    {
      name: 'playthrough',
      use: { browserName: 'chromium' },
      testMatch: 'full-playthrough.spec.ts',
      timeout: 900_000,
    },
  ],
  webServer: {
    command: 'npx vite dev --port 5174',
    port: 5174,
    reuseExistingServer: true,
  },
});
