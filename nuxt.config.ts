import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'EduPath — индивидуальная практика после лекции',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Одна лекция. Разные интересы. Индивидуальная практика.' },
        { name: 'theme-color', content: '#316B55' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },
  nitro: {
    // node:sqlite — встроенный модуль Node ≥ 22.13, не бандлится
    externals: { external: ['node:sqlite'] },
  },
  typescript: { strict: true },
})
