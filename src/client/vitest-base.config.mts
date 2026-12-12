import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    server: {
      deps: {
        // Ships ESM with extensionless relative imports, which Node cannot resolve on its own.
        inline: ['@ngneers/easy-ngrx-distinct-selector'],
      },
    },
  },
});
