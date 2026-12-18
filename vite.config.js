import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'icons-vendor': ['lucide-react'],
          'charts-vendor': ['recharts'],
          'export-vendor': ['xlsx', 'jspdf', 'jspdf-autotable'],
        },
      },
    },
  },
});
