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
      description: 'SSH access to lab machines, for people and their AI harnesses, one project at a time.',
      logo: { src: './src/assets/logo.svg' },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      customCss: ['./src/styles/docs.css'],
      sidebar: [
        { label: 'Get started', items: ['docs', 'docs/quick-start', 'docs/install'] },
        { label: 'Use it', items: ['docs/machines', 'docs/client', 'docs/harness', 'docs/apps'] },
        { label: 'Operate it', items: ['docs/server', 'docs/security'] },
        {
          label: 'Build on it',
          collapsed: true,
          items: ['docs/templates', 'docs/architecture', 'docs/development', 'docs/deploy-contract', 'docs/contributing', 'docs/roadmap', 'docs/changelog'],
        },
      ],
    }),
  ],
})
