import { defineConfig, type Plugin } from 'vite'

/** Texts only the ad build shows, and the Czech table, stay out of builds that cannot use them. */
function trimTexts(mode: string): Plugin {
  const adKeys = ['watchHint', 'noVideo', 'doubleCoins', 'hintBanked']
  return {
    name: 'trim-texts',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/i18n\/(en|cs)\.json$/.test(id) || mode === 'crazygames-full' || mode === 'development') return null
      if (mode === 'coolmath' && id.endsWith('cs.json')) return '{}'
      const table = JSON.parse(code) as Record<string, string>
      for (const key of adKeys) delete table[key]
      return JSON.stringify(table)
    },
  }
}

// Relative paths so dist/ runs from any folder or portal iframe.
export default defineConfig(({ mode }) => ({ base: './', build: { target: 'es2022' }, worker: { format: 'es' as const }, plugins: [trimTexts(mode)] }))
