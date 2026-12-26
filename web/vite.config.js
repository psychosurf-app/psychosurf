import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const SITE = process.env.VITE_SITE === '1'

// The site psychosurf.ru: no Telegram script (the site must open where Telegram
// is blocked), plus what a phone needs to put it on the home screen (I-61).
const sitePage = {
  name: 'site-page',
  transformIndexHtml: (html) => ({
    html: html
      .replace(/\s*<!-- Telegram Mini App SDK[\s\S]*?<\/script>/, '')
      .replace('<title>Психосерф</title>', '<title>Психосёрф</title>'),
    tags: [
      { tag: 'link', attrs: { rel: 'manifest', href: '/site/manifest.webmanifest' } },
      { tag: 'link', attrs: { rel: 'icon', href: '/site/icon-192.png' } },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/site/icon-180.png' } },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Психосёрф' } },
      { tag: 'meta', attrs: { name: 'theme-color', content: '#c4c7ca' } },
      { tag: 'meta', attrs: { name: 'description', content: 'Дневник эмоций и мотивации в спорте' } },
    ].map((tag) => ({ ...tag, injectTo: 'head' })),
  }),
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: SITE ? [react(), sitePage] : [react()],
  // Icons and manifest are only for the site.
  publicDir: SITE ? 'public-site' : false,
  // GitHub Pages serves the app at https://psychosurf-app.github.io/psychosurf/,
  // so the built files must point to /psychosurf/. Local dev stays at /.
  // The test build with advice (R-39) lives at the root of its own address: BASE_PATH=/.
  base: command === 'build' ? (process.env.BASE_PATH ?? '/psychosurf/') : '/',
  // For checking the site on a computer: the server runs next to it on port 3000.
  server: { proxy: { '/api': 'http://localhost:3000' } },
  preview: { proxy: { '/api': 'http://localhost:3000' } },
}))
