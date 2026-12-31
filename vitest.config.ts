import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**'],
    // 컴퓨터가 바쁠 때 시간이 넘쳐 헛되이 실패하지 않게 한다
    testTimeout: 30_000,
  },
});
