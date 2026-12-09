import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    globals: true,
    // node:test suites live in tests/*.test.cjs and run with `yarn test`.
    include: ['tests/unit/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '~/': path.resolve(__dirname, './'),
      '~': path.resolve(__dirname, './'),
    },
  },
})
