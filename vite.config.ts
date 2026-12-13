import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the site at /batchlog/.
  base: '/batchlog/',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // npm run test:coverage. Unit tests cover the model and state layers; screens are
    // covered by the Playwright tests instead, so they are left out of this report.
    coverage: {
      provider: 'v8',
      include: ['src/model/**', 'src/state/**', 'src/hooks/useHashBack.ts'],
      reporter: ['text', 'html'],
    },
  },
});
