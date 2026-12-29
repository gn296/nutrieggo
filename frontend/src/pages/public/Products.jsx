import { useEffect, useMemo, useState } from 'react'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import ProductCard from '../../components/public/ProductCard.jsx'
import PageIntro from '../../components/shared/PageIntro.jsx'
import { languages, pick } from '../../config/languages.js'
import { translate, useLanguage } from '../../hooks/useLanguage.js'
import { content, orNotFound } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'
import { filterProducts } from '../../utils/products.js'

export async function loader({ params }) {
  const { categories, products } = content
  const category = params.category ? orNotFound(categories.find((c) => c.slug === params.category)) : null
  return { categories, products, category }
}

// A category can have the same name as a product, so its page title says a little more.
const titles = ({ name }) => Object.fromEntries(languages.map(({ code }) => [code, translate(code)('products.categoryTitle', { name: pick(name, code) })]))
export const meta = ({ location, loaderData }) => pageMeta({
  location, title: loaderData?.category ? titles(loaderData.category) : 'products.title', description: loaderData?.category?.description ?? 'products.meta',
})

export default function Products() {
  const { categories, products, category } = useLoaderData()
  const { t, p, to } = useLanguage()
  const [params, setParams] = useSearchParams()
  // The ready-made page has no filters, so the address is read after loading.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const query = ready ? params.get('q') ?? '' : ''
  const inStock = ready && params.get('stock') === '1'
  const set = (key, value) => setParams((old) => {
    const next = new URLSearchParams(old)
    if (value) next.set(key, value); else next.delete(key)
    return next
  }, { replace: true, preventScrollReset: true })

  const shown = useMemo(() => filterProducts(products, { category: category?.slug, inStock, query }), [products, category, inStock, query])
  const tabs = [[null, t('products.all'), '/products'], ...categories.map((c) => [c.slug, p(c.name), `/products/category/${c.slug}`])]
  const search = params.toString() ? `?${params}` : ''

  return (
    <>
      <PageIntro title={category ? p(category.name) : t('products.title')} text={category ? p(category.description) : undefined} />
      <div className="wrap">
        <nav aria-label={t('products.categories')} className="border-b border-outline/40">
          <ul className="flex flex-wrap gap-x-7">
            {tabs.map(([slug, label, path]) => {
              const active = slug === (category?.slug ?? null)
              return (
                <li key={path}>
                  <Link to={to(path) + search} preventScrollReset aria-current={active ? 'page' : undefined}
                    className={`tap -mb-px border-b-2 ${active ? 'border-forest font-bold text-forest' : 'border-transparent hover:border-leaf'}`}>{label}</Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
          <input type="search" className="field sm:max-w-xs" value={query} onChange={(e) => set('q', e.target.value)} aria-label={t('products.search')} placeholder={t('products.search')} />
          <label className="tap gap-3"><input type="checkbox" className="size-5 accent-forest" checked={inStock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />{t('products.inStock')}</label>
          <p role="status" className="text-stone sm:ml-auto">{t(shown.length === 1 ? 'products.count.one' : 'products.count.other', { count: shown.length })}</p>
        </div>
      </div>
      <div className="wrap py-8 lg:py-10">
        <h2 className="sr-only">{t('nav.products')}</h2>
        {shown.length ? (
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((x, i) => <li key={x.slug}><ProductCard product={x} priority={i === 0} /></li>)}
          </ul>
        ) : (
          <div className="py-12"><p>{t('products.none')}</p><Link className="text-link tap mt-3" to={to('/products')}>{t('products.reset')}</Link></div>
        )}
      </div>
      <section className="mt-8 bg-sand">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-12 gap-y-5 py-10 lg:py-14">
          <div><h2 className="section-title">{t('bulk.title')}</h2><p className="mt-2 max-w-prose">{t('bulk.text')}</p></div>
          <Link className="button" to={to('/contact?type=bulk_order')}>{t('bulk.action')}</Link>
        </div>
      </section>
    </>
  )
}
