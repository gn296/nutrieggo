import { existsSync, readFileSync } from 'node:fs'
import { languages, localPath } from './src/config/languages.js'
import { adminPages, publicPages } from './src/config/pages.js'
import { makeContent } from './src/services/shape.js'

export default {
  appDirectory: 'src',
  ssr: false,
  // Every public page is written as finished HTML during the build, in every language.
  async prerender() {
    const file = existsSync('content/live.json') ? 'content/live.json' : 'content/sample.json'
    const { products, categories, posts, temporary } = makeContent(JSON.parse(readFileSync(file, 'utf8')))
    if (process.env.RELEASE === 'production' && temporary) throw new Error('Temporary content is still in use.')
    const paths = [
      ...publicPages,
      ...categories.map((c) => `/products/category/${c.slug}`),
      ...products.map((p) => `/products/${p.slug}`),
      ...posts.filter((p) => p.post_type === 'training').map((p) => `/training/${p.slug}`),
      '/404',
    ]
    return [...languages.flatMap((lang) => paths.map((path) => localPath(path, lang.code))), ...adminPages]
  },
}
