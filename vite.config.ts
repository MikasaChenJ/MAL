import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      // The root index is the published Pages build. Vite always starts from source.
      name: 'mal-entry',
      transformIndexHtml: {
        order: 'pre',
        handler: (_, ctx) => ctx.path === '/index.html' ? readFile('scripts/index.html', 'utf8') : undefined,
      },
    },
  ],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/lunar-javascript/')) return 'lunar'
          if (id.includes('/src/components/liquid-glass/')) return 'glass'
          if (id.includes('/node_modules/react') || id.includes('/node_modules/scheduler/'))
            return 'react'
          if (id.includes('/node_modules/')) return 'vendor'
        },
      },
    },
  },
})
