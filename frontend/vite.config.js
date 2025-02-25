//frontend/vite.config.js
// migrating from react-scripts to Vite for better React performance

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: '.', // Ensure Vite looks in the correct directory
  build: {
    outDir: 'dist', // Ensure output is in 'dist'
    rollupOptions: {
      input: 'public/index.html', // Ensure Vite finds the correct entry file
    },
  },
});
