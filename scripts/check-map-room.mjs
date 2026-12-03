// Validates the curated GeoLibre project that the Map Room embeds and probes
// every URL it points at. Runs as part of `npm run build`, because a bad layer
// URL surfaces in the browser as an empty map, not an error.
//
//   node scripts/check-map-room.mjs [path] [--offline] [--strict-network]
//
// --offline         validates structure only (no network), for working offline.
// --strict-network  treats transient network failures as fatal too.
//
// Failure policy: structure errors and answered-but-wrong URLs (404, HTML error
// page, invalid or empty GeoJSON) always fail. Transient conditions — DNS, TLS,
// timeouts, 429, 5xx — are retried, then reported as warnings so one flaky CDN
// does not block a deploy that would have shipped fine.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

const args = process.argv.slice(2)
const offline = args.includes('--offline')
const strictNetwork = args.includes('--strict-network')
const path = args.find((a) => !a.startsWith('--')) ?? join(PROJECT_ROOT, 'public/map-room.geolibre.json')

/** Layer types GeoLibre restores from a project file. */
const LAYER_TYPES = new Set(['geojson', 'geoparquet', 'cog', 'wmts', 'vector'])

/** GeoJSON top-level types a layer can draw. */
const GEOJSON_TYPES = new Set([
  'FeatureCollection',
  'Feature',
  'Point',
  'MultiPoint',
  'LineString',
  'MultiLineString',
  'Polygon',
  'MultiPolygon',
  'GeometryCollection',
])

const problems = []
const fail = (msg) => problems.push(msg)
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)

function checkUrl(value, where) {
  if (typeof value !== 'string' || !value) return fail(`${where} must be a non-empty URL string`)
  if (!/^https?:\/\//.test(value)) return fail(`${where} must be http(s), got "${value}"`)
  try {
    new URL(value)
  } catch {
    return fail(`${where} is not a valid URL: "${value}"`)
  }
}

function checkOpacity(value, where) {
  if (value === undefined) return
  if (!isNum(value) || value < 0 || value > 1) fail(`${where} must be a number between 0 and 1`)
}

function checkProject(project) {
  if (!isObj(project)) return fail('project must be a JSON object')

  if (typeof project.version !== 'string' || !project.version) fail('version must be a non-empty string')
  if (typeof project.name !== 'string' || !project.name) fail('name must be a non-empty string')

  const view = project.mapView
  if (!isObj(view)) {
    fail('mapView is missing — the saved view is what keeps wide layers legible')
  } else {
    const [lon, lat] = Array.isArray(view.center) ? view.center : []
    if (!isNum(lon) || lon < -180 || lon > 180) fail('mapView.center[0] must be a longitude between -180 and 180')
    if (!isNum(lat) || lat < -90 || lat > 90) fail('mapView.center[1] must be a latitude between -90 and 90')
    if (!isNum(view.zoom) || view.zoom < 0 || view.zoom > 24) fail('mapView.zoom must be a number between 0 and 24')
    for (const key of ['bearing', 'pitch']) {
      if (view[key] !== undefined && !isNum(view[key])) fail(`mapView.${key} must be a number`)
    }
  }

  if (project.basemapStyleUrl !== undefined) checkUrl(project.basemapStyleUrl, 'basemapStyleUrl')
  if (project.basemapVisible !== undefined && typeof project.basemapVisible !== 'boolean') {
    fail('basemapVisible must be a boolean')
  }
  checkOpacity(project.basemapOpacity, 'basemapOpacity')

  if (!Array.isArray(project.layers) || project.layers.length === 0) {
    return fail('layers must be a non-empty array')
  }

  const ids = new Set()
  project.layers.forEach((layer, i) => {
    const where = `layers[${i}]`
    if (!isObj(layer)) return fail(`${where} must be an object`)

    const label = typeof layer.name === 'string' && layer.name ? `"${layer.name}"` : where
    if (typeof layer.id !== 'string' || !layer.id) fail(`${where}.id must be a non-empty string`)
    else if (ids.has(layer.id)) fail(`${where}.id "${layer.id}" is a duplicate`)
    else ids.add(layer.id)

    if (typeof layer.name !== 'string' || !layer.name) fail(`${where}.name must be a non-empty string`)
    if (!LAYER_TYPES.has(layer.type)) {
      fail(`${where} (${label}) type must be one of ${[...LAYER_TYPES].join(', ')}, got "${layer.type}"`)
    }
    if (layer.visible !== undefined && typeof layer.visible !== 'boolean') {
      fail(`${where} (${label}) visible must be a boolean`)
    }
    checkOpacity(layer.opacity, `${where} (${label}) opacity`)

    const source = layer.source
    if (!isObj(source)) return fail(`${where} (${label}) source must be an object`)

    const sourceWhere = `${where} (${label}) source`
    if (layer.type === 'wmts') {
      // Raster layers are tile templates; a missing placeholder means every
      // request hits the same tile and the map shows one square everywhere.
      const tiles = source.tiles
      if (!Array.isArray(tiles) || tiles.length === 0) return fail(`${sourceWhere}.tiles must be a non-empty array`)
      tiles.forEach((tile, t) => {
        const at = `${sourceWhere}.tiles[${t}]`
        checkUrl(tile, at)
        for (const placeholder of ['{z}', '{x}', '{y}']) {
          if (typeof tile === 'string' && !tile.includes(placeholder)) fail(`${at} is missing ${placeholder}`)
        }
      })
    } else {
      checkUrl(source.url, `${sourceWhere}.url`)
    }
  })

  return project.layers.length
}

/** Zoom-0 probe of a tile template: the one tile that exists for every layer. */
function tileProbe(template) {
  return template
    .replace('{z}', '0')
    .replace('{x}', '0')
    .replace('{y}', '0')
    .replace('{s}', 'a')
}

function collectUrls(project) {
  // [label, url, kind] — kind decides whether the body gets parsed as GeoJSON.
  const urls = []
  if (project.basemapStyleUrl) urls.push(['basemap', project.basemapStyleUrl, 'binary'])

  for (const layer of project.layers ?? []) {
    const label = layer?.name ?? layer?.id ?? 'layer'
    if (!layer?.source) continue
    if (layer.type === 'wmts') {
      for (const tile of layer.source.tiles ?? []) {
        if (typeof tile === 'string') urls.push([`${label} (tile z0)`, tileProbe(tile), 'binary'])
      }
    } else if (typeof layer.source.url === 'string') {
      urls.push([label, layer.source.url, layer.type === 'geojson' ? 'geojson' : 'binary'])
    }
  }

  // Same URL used by several layers only needs one request. GeoJSON wins if the
  // same URL is also used as something else: the stricter check covers it.
  const seen = new Map()
  for (const entry of urls) {
    const [, url, kind] = entry
    if (!seen.has(url)) seen.set(url, entry)
    else if (kind === 'geojson') seen.set(url, entry)
  }
  return [...seen.values()]
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Errors that mean "try again later", not "this URL is wrong". */
const isTransientStatus = (status) => status === 408 || status === 425 || status === 429 || status >= 500

/** Node's fetch reports network failures as "fetch failed"; the useful code
 *  (ENOTFOUND, ECONNREFUSED, CERT_...) hangs off `cause`. */
function describe(error) {
  if (!(error instanceof Error)) return String(error)
  const cause = error.cause instanceof Error ? error.cause : undefined
  const code = cause && typeof cause.code === 'string' ? cause.code : undefined
  if (code) return `${error.message} (${code})`
  return cause?.message ? `${error.message} (${cause.message})` : error.message
}

/** Features a GeoJSON document would render, or null if it isn't GeoJSON. */
function geojsonFeatureCount(data) {
  if (!data || typeof data !== 'object' || !GEOJSON_TYPES.has(data.type)) return null
  if (data.type !== 'FeatureCollection') return 1
  return Array.isArray(data.features) ? data.features.length : null
}

async function probe(url, kind) {
  let transient = false
  let lastError = 'no response'

  // Network blips get three tries with growing backoff; definitive answers
  // (404, an HTML error page, malformed JSON) stop immediately.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(attempt === 1 ? 800 : 2400)
    try {
      const res = await fetch(url, {
        // A 1-byte range keeps tile requests cheap. GeoJSON needs the whole
        // body, since the point is to parse it.
        headers: kind === 'binary'
          ? { range: 'bytes=0-0', 'user-agent': 'personal-site-build-check' }
          : { 'user-agent': 'personal-site-build-check' },
        redirect: 'follow',
        signal: AbortSignal.timeout(20000),
      })
      const type = res.headers.get('content-type') ?? ''
      const shortType = type.split(';')[0].trim() || 'unknown type'

      if (!res.ok) {
        lastError = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`
        transient = isTransientStatus(res.status)
        if (transient) continue
        return { ok: false, transient, error: lastError }
      }

      // A missing or renamed asset on a CDN or Pages host often answers 200
      // with an HTML page; that is a broken layer, not a flaky network.
      if (/text\/html/i.test(type)) {
        return { ok: false, transient: false, error: 'returned HTML, not data' }
      }

      if (kind === 'binary') return { ok: true, detail: `${res.status} ${shortType}` }

      const body = await res.text()
      let data
      try {
        data = JSON.parse(body)
      } catch {
        const snippet = body.trim().slice(0, 40).replace(/\s+/g, ' ')
        return {
          ok: false,
          transient: false,
          error: `not valid GeoJSON — body starts "${snippet}${body.length > 40 ? '…' : ''}"`,
        }
      }

      const features = geojsonFeatureCount(data)
      if (features === null) {
        return { ok: false, transient: false, error: `not a GeoJSON document (type "${data?.type}")` }
      }
      if (features === 0) {
        return { ok: false, transient: false, error: 'GeoJSON has zero features, so nothing would draw' }
      }
      return { ok: true, detail: `${res.status} ${shortType} · ${features} feature${features === 1 ? '' : 's'}` }
    } catch (error) {
      // Timeouts, DNS/TLS errors, dropped connections, truncated bodies.
      lastError = describe(error)
      transient = true
    }
  }

  return { ok: false, transient, error: lastError }
}

const relative = path.startsWith(PROJECT_ROOT) ? path.slice(PROJECT_ROOT.length + 1) : path

let raw
try {
  raw = await readFile(path, 'utf8')
} catch {
  console.error(`map-room check: cannot read ${relative}`)
  process.exit(1)
}

let project
try {
  project = JSON.parse(raw)
} catch (error) {
  console.error(`map-room check: ${relative} is not valid JSON — ${error.message}`)
  process.exit(1)
}

const layerCount = checkProject(project)
if (problems.length) {
  console.error(`map-room check: ${relative} is invalid`)
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  process.exit(1)
}

const targets = collectUrls(project)
if (offline) {
  console.log(`map-room check: ${relative} valid — ${layerCount} layers, ${targets.length} URLs (network skipped)`)
  process.exit(0)
}

const results = await Promise.all(
  targets.map(async ([label, url, kind]) => [label, url, await probe(url, kind)]),
)

for (const [label, url, result] of results) {
  const state = result.ok ? '✓' : result.transient ? '⚠' : '✗'
  const detail = result.ok ? result.detail : result.error
  console.log(`  ${state} ${label.padEnd(28)} ${detail.padEnd(38)} ${url}`)
}

const definitive = results.filter(([, , result]) => !result.ok && !result.transient)
const transient = results.filter(([, , result]) => !result.ok && result.transient)

if (definitive.length) {
  console.error(`\nmap-room check: ${definitive.length} layer URL${definitive.length === 1 ? '' : 's'} broken`)
  process.exit(1)
}

if (transient.length) {
  const message =
    `map-room check: ${transient.length} of ${results.length} URLs failed transiently ` +
    `(${transient.map(([label]) => label).join(', ')}). Unreachable right now, not known broken.`
  if (strictNetwork) {
    console.error(`\n${message} --strict-network is set.`)
    process.exit(1)
  }
  console.warn(`\n${message} Passed; rerun with --strict-network to fail on network errors.`)
  process.exit(0)
}

console.log(
  `\nmap-room check: ${relative} valid — ${layerCount} layers, ${results.length} URLs checked, ` +
    `${results.filter(([, , result]) => result.ok).length} responding`,
)
