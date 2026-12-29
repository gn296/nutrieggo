import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Small fonts stay separate files, because the page's security rules refuse fonts written into the CSS.
export default defineConfig({ build: { assetsInlineLimit: 0 }, plugins: [tailwindcss(), reactRouter()] })
