
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

/* Windows 11 loading ring: private, development only. */
function privateBootFont(): Plugin {
  return {
    name: 'wcos-private-boot-font',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__wcos-reference/boot/segoe_slboot.ttf', async (_req, res) => {
        try {
          const font = await readFile(fileURLToPath(new URL(
            '../wcos-private-reference-assets/boot/segoe_slboot.ttf', import.meta.url,
          )))
          res.setHeader('Content-Type', 'font/ttf')
          res.end(font)
        } catch {
          res.statusCode = 404
          res.end()
        }
      })
    },
  }
}

export default defineConfig({
  // Relative, so that the build works in any folder, as GitHub Pages needs.
  base: './',

  plugins: [
    react(),
    tailwindcss(),
    privateBootFont(),
  ],

  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        // Portal of the Kiosk device, in its own page.
        portal: fileURLToPath(new URL('device-portal.html', import.meta.url)),
      },
    },
  },

  server: {
    host: 'localhost',
  },
})
