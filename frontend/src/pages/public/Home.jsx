import { Link, useLoaderData } from 'react-router'
import ContactDetails from '../../components/public/ContactDetails.jsx'
import EnquiryForm from '../../components/public/EnquiryForm.jsx'
import GrowthLine from '../../components/public/GrowthLine.jsx'
import RateBoard from '../../components/public/RateBoard.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import WhatsAppButton from '../../components/shared/WhatsAppButton.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'
import { businessFacts, siteFacts } from '../../utils/structured.js'

export async function loader() {
  const { categories, products, testimonials, settings } = content
  return {
    page: content.pages.home, categories, products, testimonials, seo: settings.seo, settings,
    services: content.services.slice(0, 4), gallery: content.gallery.images.slice(0, 5),
  }
}

export const meta = ({ location, loaderData }) => pageMeta({
  location, title: loaderData?.seo?.title ?? 'seo.home.title', description: loaderData?.seo?.description ?? 'seo.home.meta',
  extra: loaderData ? [...businessFacts(loaderData.settings, location.pathname), ...siteFacts(location.pathname)] : [],
})

function Hero({ hero }) {
  const { t, p, to } = useLanguage()
  return (
    <section className="overflow-hidden bg-yolk text-peacock-deep">
      <div className="wrap grid items-center gap-x-12 gap-y-7 py-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-14">
        <div>
          <h1 className="hero-title">{p(hero.title)}</h1>
          <p className="mt-3 max-w-md text-lg sm:mt-5 lg:text-xl">{p(hero.text)}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 sm:mt-8">
            <Link className="button" to={to('/products')}>{t('action.products')}</Link>
            <Link className="text-link tap" to={to('/services')}>{t('services.title')}</Link>
          </div>
        </div>
        <ResponsiveImage image={hero.image} alt={p(hero.image.alt_text)} priority sizes="(min-width: 1024px) 50rem, 34rem"
          className="egg mx-auto aspect-[4/5] !w-full max-w-52 object-cover object-[45%_60%] ring-8 sm:ring-[0.75rem] ring-white sm:max-w-88 lg:max-w-[27rem]" />
      </div>
    </section>
  )
}

function Categories({ categories, farmers }) {
  const { p, to } = useLanguage()
  const items = [...categories.map((c) => ({ ...c, href: `/products/category/${c.slug}` })), ...(farmers ? [{ ...farmers, href: '/services' }] : [])].filter((x) => x.image)
  // Designed for four or five tiles: a large one, two beside it, then a wide one or a pair. Any other number is an even grid.
  const last = { 4: ['lg:col-span-12'], 5: ['lg:col-span-6', 'lg:col-span-6'] }[items.length]
  const shape = last ? ['lg:col-span-7 lg:row-span-2', 'lg:col-span-5', 'lg:col-span-5', ...last] : []
  const photo = last ? ['lg:aspect-auto lg:h-full lg:min-h-[30rem]', 'lg:aspect-[16/9]', 'lg:aspect-[16/9]', ...last.map(() => (last.length === 1 ? 'lg:aspect-[21/8]' : 'lg:aspect-[16/9]'))] : []
  return (
    <ul className="wrap grid grid-cols-2 gap-3 pb-10 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-12 lg:pb-24">
      {items.map((item, i) => (
        <li key={item.href} className={`${i === 0 && items.length % 2 ? 'max-sm:col-span-2' : ''} ${shape[i] ?? 'lg:col-span-4'}`}>
          <Link to={to(item.href)} className="group flex h-full flex-col overflow-hidden rounded-lg bg-mist transition-colors hover:bg-yolk-pale">
            <ResponsiveImage image={item.image} alt={p(item.image.alt_text)} sizes={last?.length === 1 && i === 3 ? '100vw' : '(min-width: 1024px) 56vw, (min-width: 640px) 45vw, 90vw'}
              className={`!rounded-none aspect-[4/3] min-h-0 flex-1 object-cover ${photo[i] ?? ''}`} />
            <span className="flex flex-wrap items-baseline gap-x-4 px-4 py-3 sm:px-5 sm:py-4">
              <span className="item-title text-peacock underline-offset-4 group-hover:underline">{p(item.name)}</span>
              <span className="basis-full text-base leading-snug text-stone sm:leading-normal">{p(item.description)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  const { page, categories, products, services, gallery, testimonials } = useLoaderData()
  const { t, p, to } = useLanguage()
  return (
    <>
      <Hero hero={page.hero} />

      {page.intro && <section className="wrap grid gap-x-12 gap-y-3 py-10 lg:grid-cols-12 lg:py-20">
        <h2 className="section-title lg:col-span-5">{p(page.intro.title)}</h2>
        <p className="max-w-prose text-lg lg:col-span-7">{p(page.intro.text)}</p>
      </section>}
      <Categories categories={categories} farmers={page.farmers} />

      <RateBoard categories={categories} products={products} />

      {page.why && <section className="grid items-stretch lg:grid-cols-2" aria-labelledby="why">
        <ResponsiveImage image={page.why.image} alt={p(page.why.image.alt_text)} sizes="(min-width: 1024px) 50vw, 100vw" className="!rounded-none aspect-[4/3] object-cover lg:aspect-auto lg:h-full" />
        <div className="bg-mist px-5 py-10 sm:px-10 lg:py-24 lg:pr-[max(4rem,calc((100vw-82rem)/2+4rem))] lg:pl-16">
          <h2 id="why" className="section-title">{p(page.why.title)}</h2>
          <dl className="mt-6">
            {page.why.points.map(({ title, text }) => (
              <div key={p(title)} className="border-t border-outline/40 py-4 lg:py-5"><dt className="item-title">{p(title)}</dt><dd className="mt-1">{p(text)}</dd></div>
            ))}
          </dl>
        </div>
      </section>}

      {services.length > 0 && <section className="wrap grid gap-x-12 gap-y-4 py-10 lg:grid-cols-12 lg:py-24 lg:pb-8" aria-labelledby="services">
        <div className="lg:col-span-4">
          <h2 id="services" className="section-title">{t('services.title')}</h2>
          <Link className="text-link tap mt-3" to={to('/services')}>{t('action.allServices')}</Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-8">
          {services.map((s) => (
            <li key={s.slug} className="band rounded-lg p-5 lg:p-6">
              <h3 className="item-title text-peacock">{p(s.name)}</h3><p className="mt-1 lg:mt-2">{p(s.summary)}</p>
            </li>
          ))}
        </ul>
      </section>}

      {page.growth && <GrowthLine content={page.growth} />}

      {gallery.length > 0 && <section aria-labelledby="gallery-preview" className="pb-10 lg:pb-24">
        <div className="wrap flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="gallery-preview" className="section-title">{t('gallery.preview')}</h2>
          <Link className="text-link tap" to={to('/gallery')}>{t('action.gallery')}</Link>
        </div>
        <ul className="mt-5 flex h-52 gap-3 overflow-x-auto px-3 sm:h-72 lg:h-80" tabIndex={0} aria-labelledby="gallery-preview">
          {gallery.map((image) => (
            <li key={image.public_id} className="h-full shrink-0 lg:shrink lg:grow lg:basis-0" style={{ flexGrow: image.width / image.height }}>
              <ResponsiveImage image={image} alt={p(image.alt_text)} sizes="(min-width: 1024px) 28vw, 70vw" className="!h-full !w-auto object-cover lg:!w-full" />
            </li>
          ))}
        </ul>
      </section>}

      {testimonials.length > 0 && (
        <section className="wrap grid gap-10 pb-14 lg:grid-cols-2 lg:pb-24">
          {testimonials.map((x) => (
            <figure key={x.customer_name}><blockquote className="text-lg">{p(x.quote)}</blockquote><figcaption className="mt-3 font-bold">{[x.customer_name, x.place].filter(Boolean).join(', ')}</figcaption></figure>
          ))}
        </section>
      )}

      <section className="band" aria-labelledby="enquiry">
        <div className="wrap grid gap-x-16 gap-y-8 py-10 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-5">
            <h2 id="enquiry" className="section-title">{t('contact.title')}</h2>
            <WhatsAppButton className="mt-6 mb-8" />
            <ContactDetails />
          </div>
          <div className="panel !bg-white lg:col-span-7">
            <h3 className="item-title mb-5">{t('form.title')}</h3>
            <EnquiryForm />
          </div>
        </div>
      </section>
    </>
  )
}
