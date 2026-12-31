import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// Small fonts stay separate files, because the page's security rules refuse fonts written into the CSS.
// During local work, requests for the server go through the website's own address, so phones on the same Wi-Fi can use the form.
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.replace('//localhost', '//127.0.0.1')
  return {
    build: { assetsInlineLimit: 0 },
    plugins: [tailwindcss(), reactRouter()],
    server: { proxy: target ? { '/api/v1': target, '/health': target } : undefined },
  }
})
