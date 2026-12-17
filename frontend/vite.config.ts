/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    // Recriar o jsdom do zero a cada arquivo (padrão) trava de vez em quando
    // nesse ambiente com "Vitest failed to find the current suite". isolate:
    // false reaproveita o mesmo ambiente entre arquivos (afterEach já limpa
    // DOM e localStorage) e resolve.
    isolate: false,
    setupFiles: './src/tests/setup.ts',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text', 'text-summary', 'lcov'],
      exclude: ['src/tests/**', '**/*.test.{ts,tsx}', 'src/main.tsx', 'src/vite-env.d.ts', 'src/types.ts'],
    },
  },
})
