import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const appSrc = fileURLToPath(new URL('../../frontend/glc2526/src', import.meta.url))
const here = fileURLToPath(new URL('./index.js', import.meta.url))

// Uygulama kaynakları bu klasörün dışında. İçlerindeki "react", "axios" gibi importları
// tests/frontend/node_modules'tan çözüyoruz; böylece projeye hiçbir şey kurmak gerekmiyor.
const resolveAppDepsFromHere = {
  name: 'resolve-app-deps-from-tests',
  enforce: 'pre',
  resolveId(source, importer) {
    if (importer?.startsWith(appSrc) && !/^[./]/.test(source)) {
      return this.resolve(source, here, { skipSelf: true })
    }
  },
}

export default defineConfig({
  plugins: [resolveAppDepsFromHere, react()],
  resolve: { alias: { '@app': appSrc } },
  server: { fs: { strict: false } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './setup.js',
    include: ['specs/**/*.test.jsx'],
    silent: true, // uygulamadaki console.log'lar çıktıyı boğmasın
    restoreMocks: false,
  },
})
