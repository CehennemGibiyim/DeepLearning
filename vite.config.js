import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const base = process.env.GITHUB_PAGES === 'true' ? '/DeepLearning/' : '/';

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    include: ['test/*.test.jsx'],
    exclude: ['node_modules', 'dist', 'test/e2e'],
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.e2b.app'],
    proxy: {
      '/api': 'http://127.0.0.1:8765',
    },
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: ['.e2b.app'],
    proxy: {
      '/api': 'http://127.0.0.1:8765',
    },
  },
});
