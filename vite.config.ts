import { defineConfig } from 'vitest/config';

// 결정 0003: Vite로 빌드한다. 진입점은 저장소 루트의 index.html.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['test/**/*.test.ts'],
  },
});
