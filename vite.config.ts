import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: '/promotions/game/',
  build: { rollupOptions: { input: ['index.html', 'intro.html'] } },
  esbuild: { pure: ['console.log', 'console.debug'] },
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
