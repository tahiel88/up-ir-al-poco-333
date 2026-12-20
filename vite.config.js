import { defineConfig } from 'vite';

// base './' = rutas relativas: funciona en GitHub Pages (usuario.github.io/repo/) y en Netlify.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 1200 },
  server: { host: true },
});
