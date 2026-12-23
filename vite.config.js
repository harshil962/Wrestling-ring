import { defineConfig } from 'vite';
import bridgePlugin from '@playgama/bridge/vite';

export default defineConfig({
  base: './',
  plugins: [
    bridgePlugin({ mode: 'local' })
  ],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2020'
  }
});
