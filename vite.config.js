import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: ['index.html', 'collection.html', 'terms.html', 'shipping.html'],
    },
  },
  server: {
    host: true,
    port: 3000,
    open: true,
  },
});