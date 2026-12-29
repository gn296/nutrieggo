// A single-page copy of the public site for sharing a design preview.
// It uses the same pages, but keeps the address in the #hash. It is not deployed.
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { languageOf, languages, localPath } from '../src/config/languages.js'
import { publicPages } from '../src/config/pages.js'
import * as Layout from '../src/layouts/PublicLayout.jsx'
import { content } from '../src/services/content.js'
import '../src/styles/app.css'

const pages = import.meta.glob('../src/pages/public/*.jsx', { eager: true })
const page = (path, file) => {
  const m = pages[`../src/pages/public/${file}.jsx`]
  return { path, loader: m.loader, Component: m.default }
}
const files = [
  ['', 'Home'], ['products', 'Products'], ['products/category/:category', 'Products'], ['products/:slug', 'ProductDetails'],
  ['services', 'Services'], ['training', 'Training'], ['training/:slug', 'TrainingGuide'], ['gallery', 'Gallery'], ['about', 'About'],
  ['contact', 'Contact'], ['faq', 'Faq'], ['partner', 'Partner'], ['privacy', 'Policy'], ['terms', 'Policy'], ['refunds', 'Policy'], ['credits', 'Credits'], ['*', 'NotFound'],
]
const { categories, posts, products } = content
const paths = [...publicPages, ...categories.map((c) => `/products/category/${c.slug}`), ...products.map((p) => `/products/${p.slug}`), ...posts.map((p) => `/training/${p.slug}`)]
  .flatMap((p) => languages.map((l) => localPath(p, l.code)))
const nameOf = (path) => path.slice(1).replaceAll('/', '-') || 'home'
const byName = new Map(paths.map((p) => [nameOf(p), p]))
const fromHash = () => byName.get(location.hash.slice(1)) ?? '/'

const router = createMemoryRouter([{
  id: 'layouts/PublicLayout', path: '/', loader: Layout.loader, Component: Layout.default, HydrateFallback: () => null,
  children: languages.flatMap((l) => files.map(([path, file]) => page([l.prefix.slice(1), path].filter(Boolean).join('/') || '/', file))),
}], { initialEntries: [fromHash()] })

let last = router.state.location.pathname
document.documentElement.lang = languageOf(last)
router.subscribe(({ location: { pathname }, navigation }) => {
  if (navigation.state !== 'idle' || pathname === last) return
  const sameLanguage = languageOf(pathname) === languageOf(last)
  last = pathname
  document.documentElement.lang = languageOf(pathname)
  if (byName.has(nameOf(pathname)) && location.hash.slice(1) !== nameOf(pathname)) location.hash = nameOf(pathname)
  if (sameLanguage) window.scrollTo({ top: 0, behavior: 'instant' })
})
addEventListener('hashchange', () => { if (byName.has(location.hash.slice(1)) && fromHash() !== router.state.location.pathname) router.navigate(fromHash()) })

createRoot(document.getElementById('root')).render(<RouterProvider router={router} />)
