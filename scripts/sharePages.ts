// Vite plugin: one small page per shortcut at s/<screen>/<activity>/. A link preview reads its title,
// text and image (the site is static, so a query could not change them); a visitor is sent on to the app.
import type { Plugin } from 'vite'
import { listShortcuts, previewPath, type SharedShortcut } from './sharedShortcuts'

// Preview images need an absolute address; this one serves them for links from any deployment
const SITE_URL = process.env.SITE_URL ?? 'https://m8-shortcuts.vercel.app/'

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const sharePage = (shortcut: SharedShortcut): string => {
  const title = escapeHtml(`${shortcut.name} (${shortcut.screenName}) - M8 shortcut`)
  const description = escapeHtml(shortcut.description)
  const image = escapeHtml(new URL(previewPath(shortcut.screen, shortcut.activity), SITE_URL).href)
  const target = `?p=${shortcut.screen}/${shortcut.activity}`

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <meta name="theme-color" content="#141414">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="960">
  <meta property="og:image:height" content="640">
  <meta name="twitter:card" content="summary_large_image">
  <script>
    var key = new URLSearchParams(location.search).get('key')
    var app = location.pathname.replace(/s\\/[^/]+\\/[^/]+\\/?(index\\.html)?$/, '')
    location.replace(app + '${target}' + (key ? '&key=' + encodeURIComponent(key) : ''))
  </script>
</head>
<body><a href="../../../${target}">${title}</a></body>
</html>
`
}

export const sharePages = (): Plugin => ({
  name: 'share-pages',
  generateBundle() {
    for (const shortcut of listShortcuts()) {
      this.emitFile({ type: 'asset', fileName: `s/${shortcut.screen}/${shortcut.activity}/index.html`, source: sharePage(shortcut) })
    }
  },
  // The dev server has no bundle: answer with the same pages
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const [, screen, activity] = request.url?.match(/^\/s\/([\w-]+)\/([\w-]+)\/?(?:\?.*)?$/) ?? []
      const shortcut = screen ? listShortcuts().find((entry) => entry.screen === screen && entry.activity === activity) : undefined
      if (!shortcut) return next()
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.end(sharePage(shortcut))
    })
  },
})
