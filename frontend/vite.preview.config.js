import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'preview', base: './', mode: 'preview', publicDir: '../public',
  plugins: [tailwindcss(), react()],
  build: { outDir: '../build/preview', emptyOutDir: true, assetsInlineLimit: 0 },
})
