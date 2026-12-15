import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'

/**
 * Standalone build of the game for GitHub Pages (or any static host).
 * Output: dist-pages/. Built by .github/workflows/github-pages.yml.
 * No server and no Netlify features: saves stay in the browser and move between computers as save files.
 */
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  root: r('./standalone'),
  publicDir: r('./public'),
  base: './',
  resolve: { alias: { '@': r('./src') } },
  define: { 'import.meta.env.VITE_STANDALONE': JSON.stringify('1') },
  plugins: [viteReact()],
  build: { outDir: r('./dist-pages'), emptyOutDir: true },
})
