// The one place public pages get their content from. It runs only during a build.
// scripts/fetch-content.mjs saves the API's answers in content/live.json. Without an API,
// the sample in content/sample.json is used, so the site can be tried on its own.
import { makeContent } from './shape.js'

const files = import.meta.glob(['/content/*.json', '../../content/*.json'], { eager: true, import: 'default' })
const named = (name) => Object.entries(files).find(([path]) => path.endsWith(`/${name}.json`))?.[1]

export const content = makeContent(named('live') ?? named('sample'))

export const orNotFound = (item) => {
  if (!item) throw new Response('Not found', { status: 404 })
  return item
}
