import { useEffect, useState } from 'react'
import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { phoneLink } from '../../components/public/Footer.jsx'
import ProductCard, { Availability } from '../../components/public/ProductCard.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import WhatsAppButton, { useSettings } from '../../components/shared/WhatsAppButton.jsx'
import { languageOf, pick } from '../../config/languages.js'
import { translate, useLanguage } from '../../hooks/useLanguage.js'
import { content, orNotFound } from '../../services/content.js'
import { rupees } from '../../utils/format.js'
import { inEachLanguage, pageMeta } from '../../utils/meta.js'
import { pathFacts, productFacts } from '../../utils/structured.js'
import { canOrder, clampQuantity } from '../../utils/products.js'
import { orderMessage } from '../../utils/whatsapp.js'

export async function loader({ params }) {
  const product = orNotFound(content.products.find((x) => x.slug === params.slug))
  const others = content.products.filter((x) => x.slug !== product.slug)
  const related = [...others.filter((x) => x.category === product.category), ...others.filter((x) => x.category !== product.category)].slice(0, 3)
  const guide = product.category === 'gavran-eggs' && content.posts.some((x) => x.slug === 'egg-guide')
  const { slug, name } = content.categories.find((c) => c.slug === product.category)
  return { product, related, guide, category: { slug, name } }
}

const searchWords = (product) => (code) => ({
  name: pick(product.name, code),
  prices: product.variants.map((v) => `${pick(v.label, code)} ${v.price == null ? translate(code)('product.askPrice') : rupees(v.price)}`).join(', '),
})

export const meta = ({ location, loaderData }) => loaderData
  ? pageMeta({
    location, title: inEachLanguage('seo.product.title', searchWords(loaderData.product)), description: inEachLanguage('seo.product.meta', searchWords(loaderData.product)),
    image: loaderData.product.images[0],
    extra: [...productFacts(loaderData.product, location.pathname), ...pathFacts([
      [translate(languageOf(location.pathname))('nav.products'), '/products'],
      [loaderData.category.name, `/products/category/${loaderData.category.slug}`],
      [loaderData.product.name, `/products/${loaderData.product.slug}`],
    ], location.pathname)],
  })
  : []

export default function ProductDetails() {
  const { product, related, guide, category } = useLoaderData()
  // A new product starts fresh, with its own first photo, option and quantity.
  return <Details key={product.slug} product={product} related={related} guide={guide} category={category} />
}

function Details({ product, related, guide, category }) {
  const { lang, t, p, to } = useLanguage()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const settings = useSettings()
  const [variant, setVariant] = useState(product.variants[0])
  const [quantity, setQuantity] = useState(clampQuantity(1, product.variants[0]))
  const [photo, setPhoto] = useState(0)
  const [copied, setCopied] = useState('')
  const [origin, setOrigin] = useState('')

  const choose = (v) => { setVariant(v); setQuantity((q) => clampQuantity(q, v)); setCopied('') }
  useEffect(() => {
    if (import.meta.env.MODE !== 'preview') setOrigin(window.location.origin)
    const asked = product.variants.find((v) => v.id === params.get('option'))
    if (asked) choose(asked)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const orderable = canOrder(variant)
  const url = origin.startsWith('http') ? origin + pathname : ''
  const message = orderMessage({ t, lang, product, variant, quantity, url })
  const total = variant.price == null ? t('product.askPrice') : rupees(Number(variant.price) * quantity)
  const image = product.images[photo]
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied('product.copied') } catch { setCopied('product.copyFailed') }
  }

  return (
    <>
      <nav aria-label={t('nav.path')} className="wrap pt-2 lg:pt-5">
        <ol className="flex flex-wrap items-center gap-x-2 text-stone">
          {[[t('nav.home'), '/'], [t('nav.products'), '/products'], [p(category.name), `/products/category/${category.slug}`]].map(([name, path], i) => (
            <li key={path} className="flex items-center gap-x-2">{i > 0 && <span aria-hidden="true">/</span>}<Link className="tap underline underline-offset-4 hover:text-peacock" to={to(path)}>{name}</Link></li>
          ))}
        </ol>
      </nav>
      <div className="wrap grid gap-x-14 gap-y-8 pt-2 pb-14 lg:grid-cols-12 lg:pt-4 lg:pb-20">
        <div className="lg:col-span-7">
          <ResponsiveImage image={image} alt={p(image.alt_text)} priority sizes="(min-width: 1024px) 55vw, 100vw" className="aspect-[4/3] object-cover" />
          {product.images.length > 1 && (
            <div role="group" aria-label={t('product.photos')} className="mt-3 grid grid-cols-6 gap-1.5 sm:gap-3">
              {product.images.map((x, i) => (
                <button key={x.public_id} type="button" aria-pressed={i === photo} aria-label={t('product.showPhoto', { number: i + 1 })} onClick={() => setPhoto(i)}
                  className={`rounded-lg border-3 ${i === photo ? 'border-peacock' : 'border-transparent hover:border-yolk'}`}>
                  <ResponsiveImage image={x} alt="" sizes="6rem" className="aspect-square object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <h1 className="page-title">{p(product.name)}</h1>
          <p className="mt-3">{p(product.description)}</p>

          <fieldset className="mt-7">
            <legend className="mb-2 font-bold">{t('product.option')}</legend>
            <div className="grid gap-2">
              {product.variants.map((v) => (
                <label key={v.id} className={`flex min-h-13 cursor-pointer items-center gap-3 rounded-sm border px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-peacock ${v.id === variant.id ? 'border-peacock bg-yolk-pale shadow-[inset_0_0_0_1px_var(--color-peacock)]' : 'border-outline bg-white hover:border-peacock'}`}>
                  <input type="radio" name="option" value={v.id} checked={v.id === variant.id} onChange={() => choose(v)} className="size-4 accent-peacock outline-none" />
                  <span className="font-medium">{p(v.label)}</span>
                  <Availability value={v.availability} />
                  <span className="ml-auto font-bold tabular-nums">{v.price == null ? t('product.askPrice') : rupees(v.price)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div>
              <label htmlFor="quantity" className="mb-2 block font-bold">{t('product.quantity')}</label>
              <div className="flex">
                <button type="button" className="size-12 rounded-l-sm bg-white border border-outline text-xl hover:bg-mist" aria-label={t('product.less')} onClick={() => setQuantity(clampQuantity(quantity - 1, variant))}>−</button>
                <input id="quantity" type="number" inputMode="numeric" min={variant.min_quantity} max={variant.max_quantity ?? undefined} value={quantity}
                  onChange={(e) => setQuantity(e.target.value)} onBlur={(e) => setQuantity(clampQuantity(e.target.value, variant))}
                  className="h-12 w-18 [appearance:textfield] border-y border-outline bg-white text-center font-bold tabular-nums [&::-webkit-inner-spin-button]:appearance-none" />
                <button type="button" className="size-12 rounded-r-sm bg-white border border-outline text-xl hover:bg-mist" aria-label={t('product.more')} onClick={() => setQuantity(clampQuantity(Number(quantity) + 1, variant))}>+</button>
              </div>
              {variant.min_quantity > 1 && <p className="mt-1 text-sm text-stone">{t('product.minimum', { count: variant.min_quantity })}</p>}
            </div>
            <p className="text-right" aria-live="polite"><span className="block text-stone">{t('product.total')}</span><span className="text-2xl font-bold tabular-nums">{total}</span></p>
          </div>

          {orderable ? (
            <>
              <WhatsAppButton label={t('action.whatsapp')} message={message} className="mt-6 hidden w-full lg:inline-flex" />
              <p className="mt-3 text-stone">{t('product.totalNote')}</p>
            </>
          ) : <p className="mt-6 font-medium text-brick">{t('product.unavailable')}</p>}
          <div className="mt-2 flex flex-wrap gap-x-7">
            <Link className="text-link tap" to={to(`/contact?type=${product.enquiry_type}&product=${product.slug}`)}>{t('action.enquire')}</Link>
            {orderable && <button type="button" className="text-link tap" onClick={copy}>{t('product.copy')}</button>}
            <span role="status" className="tap">{copied && t(copied)}</span>
          </div>
          <p className="mt-1 text-stone">
            {t('product.noWhatsapp', { phone: '|' }).split('|').flatMap((x, i) => i ? [<a key="n" className="text-link whitespace-nowrap" href={phoneLink(settings.phones[0])}>{settings.phones[0]}</a>, x] : [x])}
          </p>

          {product.specifications.length > 0 && <><h2 className="mt-9 font-bold">{t('product.specs')}</h2>
          <dl className="mt-2 divide-y divide-outline/30 border-y border-outline/30">
            {product.specifications.map((s) => (
              <div key={p(s.label)} className="grid grid-cols-2 gap-4 py-2.5"><dt className="text-stone">{p(s.label)}</dt><dd>{p(s.value)}</dd></div>
            ))}
          </dl></>}
          {guide && <Link className="text-link tap mt-2" to={to('/training/egg-guide')}>{t('product.storage')}</Link>}
        </div>
      </div>

      {related.length > 0 && <section className="border-t border-outline/30">
        <div className="wrap py-14 lg:py-20">
          <h2 className="section-title">{t('product.related')}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-6">{related.map((x) => <li key={x.slug}><ProductCard product={x} /></li>)}</ul>
        </div>
      </section>}

      {orderable && (
        <div className="sticky bottom-0 z-20 border-t border-outline/40 bg-white lg:hidden">
          <div className="wrap flex items-center gap-3 py-2.5">
            <p className="min-w-0 leading-tight"><span className="block truncate text-sm text-stone">{quantity} × {p(variant.label)}</span><span className="text-lg font-bold tabular-nums">{total}</span></p>
            <WhatsAppButton label={t('action.whatsapp')} message={message} className="ml-auto shrink-0 !px-4 text-base whitespace-nowrap" />
          </div>
        </div>
      )}
    </>
  )
}
