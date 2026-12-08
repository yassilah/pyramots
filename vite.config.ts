import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
   base: '/pyramots/',
   plugins: [vue(), tailwindcss()],
   build: {
      rollupOptions: {
         input: {
            main: fileURLToPath(new URL('index.html', import.meta.url)),
            sw: fileURLToPath(new URL('src/sw.ts', import.meta.url)),
         },
         output: {
            entryFileNames: chunk => chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js',
         },
      },
   },
})
