import { createAntVitestConfig } from '@antcde/component-library/test/vitest'

export default createAntVitestConfig(import.meta.url, {
  // The factory inlines only the library's test helpers. Components imported from the package
  // root pull in Vuetify's CSS, which Node can't load, so let Vite transform the whole package.
  test: {
    server: {
      deps: {
        inline: ['@antcde/component-library'],
      },
    },
  },
})
