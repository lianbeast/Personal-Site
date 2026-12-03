import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// base must match the GitHub Pages repo name (https://<user>.github.io/Personal-Site/)
const BASE = '/Personal-Site/'

/** Path segments kept above the app: "/Personal-Site/work" keeps "Personal-Site". */
const SEGMENTS_TO_KEEP = BASE.split('/').filter(Boolean).length

/**
 * GitHub Pages serves 404.html for any path that isn't a file, which is the
 * only way /work and /featured reach the app on a cold load.
 *
 * That shell has to be the *built* index.html. A hand-maintained copy pins
 * hashed asset names (`index-DfYbePhX.js`) that stop existing on the next
 * build, so the page pulls a bundle that 404s. Generating it here means the
 * shell and the bundle are always from the same build.
 *
 * The shell only encodes the path (`/Personal-Site/work` -> `?/work`); the
 * decoder inline in index.html restores it before React Router reads the URL.
 */
function spaFallbackShell(): Plugin {
  let outDir = ''
  return {
    name: 'spa-fallback-shell',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    async closeBundle() {
      const html = await readFile(join(outDir, 'index.html'), 'utf8')
      const redirect = `    <script>
      // Single Page Apps for GitHub Pages (part 1 of 2): encode the requested
      // path into the query, because Pages has no rewrite rule. index.html
      // decodes it before React Router reads the URL.
      ;(function (w) {
        var l = w.location
        var base = '/' + l.pathname.split('/')[${SEGMENTS_TO_KEEP}]
        var rest = l.pathname.slice(base.length) || '/'
        if (rest.charAt(0) !== '/') rest = '/' + rest
        l.replace(
          l.origin + base + '/?' +
            (rest + l.search).replace(/&/g, '~and~') +
            l.hash
        )
      })(window)
    </script>
`
      await writeFile(
        join(outDir, '404.html'),
        html.replace('</head>', `${redirect}  </head>`),
        'utf8',
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), spaFallbackShell()],
  base: BASE,
})
