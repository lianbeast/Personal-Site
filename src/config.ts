// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to make the site yours.
//  Every push to main auto-deploys + regenerates the GIF preview.
// ─────────────────────────────────────────────────────────────

export interface Project {
  name: string
  description: string
  url: string
  /**
   * Deployed site URL (e.g. GitHub Pages), shown as a "live" link on project
   * card. Also opts the project into a recorded preview: `npm run
   * record:previews` clips the live URL into /previews/<slug>.mp4 + .jpg on
   * every deploy, where <slug> is this name lowercased with non-alphanumerics
   * dashed (see previewSlug in config.ts). No preview key to maintain.
   */
  live?: string
}

/** Filename stem for a project's recorded preview. Must match scripts/record-project-previews.mjs. */
export const previewSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const site = {
  name: 'Lian Beast',
  tagline: 'Builder · Dreamer · Explorer',
  hero: {
    // The \u00A0 keeps "the web." together — at the hero's 72px the plain
    // space let "web." widow onto a line of its own under the headline.
    headline: 'I build things that live on the\u00A0web.',
    // One hard fact above the fold: the headline says what I do, this says
    // how much of it is real and shipped. Kept as a literal so the object
    // literal can read it before `projects` is defined below.
    fact: '10 open-source projects, most with a live preview',
    sub: 'Interactive, playful, a little bit extra. Right now I\'m reading about space and chasing the next idea worth building.',
    // Anchor must match a scene id in NarrativeScenes.tsx (s-*).
    cta: { label: 'Get in touch', href: '#s-contact' },
  },

  githubUser: 'lianbeast',

  links: {
    github: 'https://github.com/lianbeast',
    email: 'mailto:lianbeast.905@gmail.com',
  },

  about: {
    intro: "Hi, I'm Lian Beast.",
    body: [
      'I build things that live on the web. Mostly on the frontend, sometimes on the map — interfaces that ship and keep shipping.',
      "When I'm not at a keyboard I'm reading about space or poking at new tools.",
    ],
  },

  features: [
    { icon: '<>', title: 'Frontend Engineering', desc: 'React, TypeScript, Next.js. Fast, fluid interfaces.' },
    { icon: '{ }', title: 'Creative Development', desc: 'Three.js, WebGL, GSAP. Motion you can feel.' },
    { icon: '[ ]', title: 'Geospatial & GIS', desc: 'MapLibre, DuckDB-WASM, GeoLibre. Spatial tools that run in the browser.' },
    { icon: '$ ', title: 'Tool Building', desc: 'CLI tools, dev utilities, automation. The kind that actually saves time.' },
    { icon: '[::]', title: 'Full-Stack Apps', desc: 'End-to-end products. Auth, databases, deployment.' },
    { icon: '▶', title: 'Ship & Iterate', desc: 'CI/CD, preview deploys. Pushing to main is routine, not a gamble.' },
  ],

  contact: {
    eyebrow: 'contact',
    headline: "Let's build something together.",
    sub: 'Have an idea, a project, or just want to say hi? Send an email.',
  },

  // Repos I created (source repos, not forks). The live GitHub feed in the
  // projects section is enriched with these descriptions + live-site URLs,
  // and this list doubles as the offline fallback.
  projects: [
    {
      name: 'EliteHuman',
      description: 'Scroll-driven 3D brand site. Four chapters: Body, Mind, Spirit, Apex. Browsable archive of 105 Instagram posts. React Three Fiber, postprocessing, Lenis smooth scroll.',
      url: 'https://github.com/lianbeast/EliteHuman',
      live: 'https://lianbeast.github.io/EliteHuman/',
    },
    {
      name: 'Lian-Arch-Linux-Site',
      description: 'Arch Linux landing page. Particle backdrop, scroll-progress navigation, an in-page terminal that answers real pacman commands. React 19, Vite.',
      url: 'https://github.com/lianbeast/Lian-Arch-Linux-Site',
      live: 'https://lianbeast.github.io/Lian-Arch-Linux-Site/',
    },
    {
      name: 'debian-linux-site',
      description: 'Single-file landing page for Debian 13 "Trixie". Animated Three.js hero, a bash terminal you can actually use, real accessibility. Zero build step.',
      url: 'https://github.com/lianbeast/debian-linux-site',
      live: 'https://lianbeast.github.io/debian-linux-site/',
    },
    {
      name: 'hamna-Henna-Site',
      description: 'Immersive 3D portfolio for a henna artist. Mandala scene with neon wireframes, scroll-driven reveals, a Web Audio tanpura drone. Astro, React Three Fiber.',
      url: 'https://github.com/lianbeast/hamna-Henna-Site',
      live: 'https://lianbeast.github.io/hamna-Henna-Site/',
    },
    {
      name: 'The-Sleep-Etiquette',
      description: 'A sleepwear label. Six pages, a working bag, a coming-soon list. Warm off-white, five fabric colourways, serif and sans. Zero build step.',
      url: 'https://github.com/lianbeast/The-Sleep-Etiquette',
      live: 'https://lianbeast.github.io/The-Sleep-Etiquette/coming-soon.html',
    },
    {
      name: 'Personal-Site',
      description: 'This site. Scroll-narrative landing: five sticky 100dvh scenes, a fixed altitude HUD, SVG art motifs, and a live GitHub projects feed. Deploys to GitHub Pages on every push.',
      url: 'https://github.com/lianbeast/Personal-Site',
      live: 'https://lianbeast.github.io/Personal-Site/',
    },
    {
      // Repo: github.com/lianbeast/resume-website — private, so the public-repo
      // feed can never return it. ProjectsSection appends curated entries the
      // API missed for exactly this case. The repo 404s for visitors, so both
      // links point at the live site.
      name: 'resume-website',
      description: 'Personal resume site. Three.js hero, glass-morphism cards, schema.org Person markup for rich search results.',
      url: 'https://rahid.persipico.com/',
      live: 'https://rahid.persipico.com/',
    },
    {
      name: 'graphify',
      description: 'Turn any codebase into a queryable knowledge graph. Local AST parsing, semantic extraction, community detection — no vector store needed.',
      url: 'https://github.com/lianbeast/graphify',
      live: 'https://www.graphify.com',
    },
    {
      name: 'GitHub-Repos',
      description: 'Self-contained, responsive browser for all public GitHub repositories. Search, filter by language/type, sort, and save favorites — no API limits.',
      url: 'https://github.com/lianbeast/GitHub-Repos',
      live: '',
    },
    {
      name: 'Spider-Man',
      description: 'A scroll film. One page, one canvas, no sections — a 2200vh track with a single sticky stage, scrolling a camera through six acts.',
      url: 'https://github.com/lianbeast/Spider-Man',
      live: '',
    },
  ],

  // Repos picked for the 3-card spotlight in the main narrative scene.
  // Must match names in `projects` above.
  narrativeSpotlight: ['graphify', 'EliteHuman', 'Lian-Arch-Linux-Site'],

  geolibre: {
    embedBase: 'https://web.geolibre.app',
    // Shared project from GeoLibre's Project → Share, or any public
    // .geolibre.json on a CORS-enabled host (GitHub Pages sends
    // `access-control-allow-origin: *`). When set, the embed loads THIS
    // instead of the raw datasets below — layers, styles, basemap, display
    // plugins and the saved map view all come from the project.
    //
    // This one ships with the site (public/map-room.geolibre.json) so the
    // Map Room can show wide-extent layers: a project carries its own saved
    // view, which is the only way to keep a global or raster layer legible —
    // the ?data= fallback below fits the camera to the combined extent of its
    // layers and a wide layer captures that fit. Edit the JSON to curate the
    // layers; no rebuild of the React app is needed beyond a deploy.
    projectUrl: 'https://lianbeast.github.io/Personal-Site/map-room.geolibre.json',
    // Fallback: stacked raw datasets (repeated data= params; style must sit
    // at the SAME position as its dataset, empty '' = default styling).
    // All URLs need CORS; PMTiles/COG also need HTTP byte-range support.
    //
    // One constraint drives this list: GeoLibre fits the camera ONCE, to the
    // combined extent of every entry. A single wide-extent layer therefore wins
    // the fit for all of them and every smaller layer becomes sub-pixel, which
    // reads as "the layers are broken". An explicit ?lat/?lon/?zoom does not
    // rescue it — the post-load fit overrides the view.
    //
    // Measured for this stack:
    //   parks/routes/places ZIP alone  -> zoom 6.76, ~680 km   (legible)
    //   DEM COG alone                  -> zoom 9.57, ~90 km    (legible)
    //   ZIP + DEM                      -> zoom 3.74, ~5,400 km (US-scale, lost)
    //   world population + H3 parquet  -> zoom 0.61, ~63,000 km (whole globe)
    //
    // The ZIP expands to three separately styled layers (parks, routes, places),
    // so it is the one entry that is both multi-layer and legible. It is unused
    // while `projectUrl` above is set; it is what the embed falls back to if you
    // clear that, so it must stay a stack the fit can handle.
    datasets: [
      {
        label: 'Parks, routes and places',
        url: 'https://assets.geolibre.app/data/multiple-layers.zip',
        style: 'https://assets.geolibre.app/data/multiple-layers.style.json',
      },
    ],
    embedParams: '&layout=compact&panels=collapsed',
  },
}
