
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

function privateOOBEReferenceAssets(): Plugin {
  const allowedFiles = new Set([
  'regionLottie.json',
  'keyboardLottie.json',
  'secondaryKeyboardLottie.json',
  'wifiLottie.json',
  'zdpLottie.json',
  'deviceNamingLottie.json',
  'chooseSignInLottie.json',
  'msaBenefitsLottie.json',
  'expeditedUpdateLottie.json',
  'aadSigninLottie.json',
  'localaccountLottie.json',
  'lockandpinLottie.json',
  'privacysettingsLottie.json',
  'userIntentLottie.json',
  'phonePairingLottie.json',
  'oneDriveLottie.json',
  'gamepassLottie.json',
  'cloudBackupRestoreLottie.json',
  'cloudRestoreReconfirmationLottie.json',
  'edgeSyncConsentLottie.json',
  'microsoft365Lottie.json',
])

  const referenceDirectory = new URL(
    '../wcos-private-reference-assets/oobe/',
    import.meta.url,
  )

  return {
    name: 'wcos-private-oobe-reference-assets',

    apply: 'serve',

    configureServer(server) {
      server.middlewares.use(
        '/__wcos-reference/oobe',
        async (req, res) => {
          if (req.method !== 'GET') {
            res.statusCode = 405
            res.end()
            return
          }

          const fileName = (req.url ?? '')
            .split('?')[0]
            .replace(/^\//, '')

          if (!allowedFiles.has(fileName)) {
            res.statusCode = 404
            res.end()
            return
          }

          try {
            const filePath = fileURLToPath(
              new URL(fileName, referenceDirectory),
            )

            const content = await readFile(filePath)

            res.statusCode = 200

            res.setHeader(
              'Content-Type',
              'application/json; charset=utf-8',
            )

            res.setHeader(
              'Cache-Control',
              'no-store',
            )

            res.end(content)
          } catch {
            res.statusCode = 404
            res.end()
          }
        },
      )
    },
  }
}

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
    privateOOBEReferenceAssets(),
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
