import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, process.argv[2] || process.env.MYCELIUM_SRC || '../mycelium-rs')
const out = join(root, 'src/content/docs/docs')
const repo = 'https://github.com/mycelium-rs/mycelium'
const branch = 'main'

// One entry per page. `sections` picks "## " sections of the file by heading; without it the
// whole file is used. Add a page here, run `npm run sync-docs`, and list its slug in the
// sidebar in astro.config.mjs.
const pages = [
  {
    slug: 'index',
    file: 'README.md',
    intro: true,
    title: 'What is mycelium?',
    description: 'Scoped SSH access to pentest machines for testers and their AI harnesses.',
  },
  { slug: 'install', file: 'README.md', sections: ['Install a server with one command'], title: 'Install a server' },
  { slug: 'quick-start', file: 'README.md', sections: ['Quick start'], title: 'Quick start' },
  { slug: 'server', file: 'README.md', sections: ['Run the server'], title: 'Run the server' },
  { slug: 'machines', file: 'README.md', sections: ['Add a machine'], title: 'Add a machine' },
  { slug: 'client', file: 'README.md', sections: ['Install the client'], title: 'Install the client' },
  { slug: 'harness', file: 'README.md', sections: ['Use it from a harness'], title: 'Use it from a harness' },
  { slug: 'templates', file: 'README.md', sections: ['Templates'], title: 'Templates' },
  {
    slug: 'deploy-contract',
    file: 'README.md',
    sections: ['Deploy contract', 'Files in `deploy/`'],
    title: 'Deploy contract',
  },
  { slug: 'build', file: 'README.md', sections: ['Build', 'Releases'], title: 'Build and release' },
  { slug: 'architecture', file: 'Architecture.md', title: 'Architecture' },
  { slug: 'security', file: 'SECURITY.md', title: 'Security policy' },
  { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
  { slug: 'roadmap', file: 'ROADMAP.md', title: 'Roadmap' },
  { slug: 'changelog', file: 'CHANGELOG.md', title: 'Changelog' },
]

function split(text) {
  const parts = [{ heading: null, lines: [] }]
  let fence = null
  for (const line of text.split('\n')) {
    const mark = line.match(/^\s*(```+|~~~+)/)
    if (mark) {
      if (!fence) fence = mark[1]
      else if (mark[1].startsWith(fence)) fence = null
    }
    const h = !fence && line.match(/^## (.+)$/)
    if (h) parts.push({ heading: h[1].trim(), lines: [] })
    else parts.at(-1).lines.push(line)
  }
  return parts
}

function slug(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-')
}

function anchors(text) {
  const found = new Set()
  let fence = null
  for (const line of text.split('\n')) {
    const mark = line.match(/^\s*(```+|~~~+)/)
    if (mark) {
      if (!fence) fence = mark[1]
      else if (mark[1].startsWith(fence)) fence = null
    }
    const h = !fence && line.match(/^#{1,6} (.+)$/)
    if (h) found.add(slug(h[1].trim()))
  }
  return found
}

// Anchors of a README section that landed on another page link to that page.
function crossPage(page, text, owners) {
  const own = anchors(text)
  return text.replace(/(\]\()#([^)\s]+)(\))/g, (all, open, anchor, close) => {
    const owner = owners.get(anchor)
    if (own.has(anchor) || !owner || owner === page.slug) return all
    const up = page.slug === 'index' ? './' : '../'
    const target = owner === 'index' ? up : `${up}${owner}/`
    return `${open}${target}#${anchor}${close}`
  })
}

function links(text) {
  return text.replace(/(\]\()([^)\s]+)(\))/g, (all, open, target, close) => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return all
    const kind = /\.[a-z0-9]+(#.*)?$/i.test(target) ? 'blob' : 'tree'
    return `${open}${repo}/${kind}/${branch}/${target.replace(/^\.\//, '')}${close}`
  })
}

function body(page, text) {
  const parts = split(text)
  if (page.intro) return parts[0].lines.join('\n').replace(/^# .+\n/, '')
  if (!page.sections) return text.replace(/^# .+\n/, '')
  const picked = page.sections.map((name) => {
    const part = parts.find((p) => p.heading === name)
    if (!part) throw new Error(`${page.file}: no section "## ${name}"`)
    return part
  })
  if (picked.length === 1) return picked[0].lines.join('\n')
  return picked.map((p) => `## ${p.heading}\n${p.lines.join('\n')}`).join('\n')
}

await mkdir(out, { recursive: true })
const bodies = new Map()
for (const page of pages) bodies.set(page, body(page, await readFile(join(source, page.file), 'utf8')))
for (const page of pages) {
  const owners = new Map()
  for (const [other, text] of bodies) {
    if (other.file !== page.file) continue
    for (const anchor of anchors(text)) if (!owners.has(anchor)) owners.set(anchor, other.slug)
  }
  const text = crossPage(page, links(bodies.get(page)), owners)
  const front = [
    '---',
    `title: ${JSON.stringify(page.title)}`,
    ...(page.description ? [`description: ${JSON.stringify(page.description)}`] : []),
    `editUrl: ${repo}/edit/${branch}/${page.file}`,
    '---',
    '',
    `<!-- Generated by scripts/sync-docs.mjs from ${page.file}. Edit the source, then run "npm run sync-docs". -->`,
    '',
  ].join('\n')
  const file = join(out, `${page.slug}.md`)
  await writeFile(file, front + text.trim() + '\n')
  console.log(`${page.file} -> src/content/docs/docs/${page.slug}.md`)
}
