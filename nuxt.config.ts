export default defineNuxtConfig({
  ssr: false,
  compatibilityDate: '2026-09-16',
  components: [
    { path: '~/components/word', pathPrefix: false }
  ],
  app: {
    head: {
      title: 'Document1 - Word',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/word-icon.svg' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Arimo:ital,wght@0,400;0,700;1,400;1,700&family=Caladea:ital,wght@0,400;0,700;1,400;1,700&family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Comic+Neue:ital,wght@0,400;0,700;1,400&family=Cousine:ital,wght@0,400;0,700;1,400;1,700&family=EB+Garamond:ital,wght@0,400;0,700;1,400;1,700&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&family=Tinos:ital,wght@0,400;0,700;1,400;1,700&display=swap'
        }
      ]
    }
  },
  vue: {
    compilerOptions: {
      // <model-viewer> renders Insert › 3D Models from a .glb file
      isCustomElement: (tag) => tag === 'model-viewer'
    }
  },
  typescript: {
    strict: false
  },
  vite: {
    optimizeDeps: {
      include: ['docx', 'jszip']
    }
  }
})
