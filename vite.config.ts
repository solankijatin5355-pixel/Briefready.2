import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/Briefready.2/',

  plugins: [react()],

  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
});