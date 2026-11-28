# bononia-site

Website for [bononia](https://github.com/bononia-dev/bononia-main): the landing page and the docs. Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), deployed to GitHub Pages on every push to `main`.

## Run it locally

You need Node.js 24 (the version CI uses) and npm.

```sh
npm ci
npm run dev
```

Open <http://localhost:4321>. The landing page is at `/`, the docs are at `/docs/`. Changes reload automatically.

To check the production build:

```sh
npm run build
npm run preview
```

The build goes to `dist/`. `SITE_URL` and `BASE_PATH` set the site URL and base path (CI sets them for GitHub Pages); locally the defaults work.

## Update the docs

The pages in `src/content/docs/docs/` are generated from the main repository. Do not edit them here; change the source and sync:

```sh
npm run sync-docs                    # reads ../bononia-main
npm run sync-docs -- /path/to/bononia-main
```

`scripts/sync-docs.mjs` maps source files and sections to pages. A new page also needs an entry in the sidebar in `astro.config.mjs`.

## Layout

- `src/pages/index.astro`: landing page
- `src/styles/landing.css`, `src/scripts/landing.js`: landing page styles and interactive parts
- `src/styles/docs.css`: Starlight theme overrides
- `src/content/docs/docs/`: synced docs
- `public/`: static files such as the favicon
