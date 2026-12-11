import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import mermaid from 'astro-mermaid'

const repo = 'https://github.com/bononia-dev/bononia-main'

export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  integrations: [
    mermaid({ theme: 'dark', autoTheme: true }),
    starlight({
      title: 'bononia',
      description: 'Scoped SSH access to lab machines – development, testing, CI, pentests – for people and their AI harnesses, per project.',
      logo: { src: './src/assets/logo.svg' },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      customCss: ['./src/styles/docs.css'],
      sidebar: [
        {
          label: 'Start here',
          items: ['docs', 'docs/install', 'docs/quick-start'],
        },
        {
          label: 'Guides',
          items: ['docs/server', 'docs/machines', 'docs/client', 'docs/harness', 'docs/always-on-agent', 'docs/templates'],
        },
        {
          label: 'Reference',
          items: ['docs/architecture', 'docs/deploy-contract', 'docs/security'],
        },
        {
          label: 'Project',
          items: ['docs/build', 'docs/contributing', 'docs/roadmap', 'docs/changelog'],
        },
      ],
    }),
  ],
})
