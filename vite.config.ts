import { defineConfig, type Plugin } from 'vite'
import { BRANDS } from './src/brand.ts'

const brand = process.env.BRAND ?? 'lock-the-dock'
if (!BRANDS[brand]) throw new Error(`Unknown BRAND ${brand}`)
const nameInPage: Plugin = { name: 'name-in-page', transformIndexHtml: (html) => html.replaceAll('%NAME%', BRANDS[brand].name) }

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
      // An American site.
      if (mode === 'coolmath') for (const key of Object.keys(table)) table[key] = table[key].replace(/([Cc])olour/g, '$1olor')
      return JSON.stringify(table)
    },
  }
}

// Relative paths so dist/ runs from any folder or portal iframe.
export default defineConfig(({ mode }) => ({ base: './', build: { target: 'es2022' }, worker: { format: 'es' as const }, define: { __BRAND__: JSON.stringify(brand) }, plugins: [trimTexts(mode), nameInPage] }))
