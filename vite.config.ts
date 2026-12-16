import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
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
