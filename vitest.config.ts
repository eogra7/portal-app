import { defineConfig, mergeConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        viewport: { width: 1024, height: 768 },
        instances: [{ browser: 'chromium' }],
      },
      reporters: ['default', './scripts/screenshot-reporter.mjs'],
    },
  }),
);
