import { defineConfig } from '@playwright/test';

// Must-level E2E tests only (A-4). They run against the server in fixture mode once WP5 serves the
// client (plan §14, tier 5.G); until then e2e/ holds no specs and the gate skips this layer.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
});
