import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'path'

// Demo-app build. Lib build uses vite.config.lib.ts and writes to
// dist/ (the committed package bundle). Outputs must not collide, so this
// app build goes to dist-app/.
//
// Two HTML entries: the demo app (index.html) and the standalone embed
// page (embed.html). The embed page is the iframe target BI tools point
// at — it renders a single widget or dashboard with minimal chrome.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'mtc-maplibre-worker',
      apply: (config, { command }) => command === 'build' && config.build?.outDir === 'dist-app',
      generateBundle() {
        // MapLibre resolves this exact filename relative to its lazy chunk.
        const worker = 'maplibre-gl-worker.mjs'
        this.emitFile({
          type: 'asset',
          fileName: `assets/${worker}`,
          source: readFileSync(resolve(import.meta.dirname, 'node_modules/maplibre-gl/dist', worker)),
        })
      },
    },
  ],
  // MapLibre 6 ships its worker as a separate ESM entry. Let the browser load
  // that entry directly instead of having Vite's dependency optimizer create
  // a transient worker bundle that Storybook's browser tests cannot retain.
  optimizeDeps: {
    exclude: ['maplibre-gl'],
  },
  build: {
    outDir: 'dist-app',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        embed: resolve(import.meta.dirname, 'embed.html'),
      },
    },
  },
})
