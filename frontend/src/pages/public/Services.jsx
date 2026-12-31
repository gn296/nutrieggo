import { Link, useLoaderData } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({ page: content.pages.services, services: content.services })
export const meta = ({ location }) => pageMeta({ location, title: 'seo.services.title', description: 'seo.services.meta' })

export default function Services() {
  const { page, services } = useLoaderData()
  const { t, p, to } = useLanguage()
  return (
    <>
      <PageIntro title={t('services.title')} text={p(page.intro?.text)} />
      <ul className="wrap pb-14 lg:pb-24">
        {services.map((s) => (
          <li key={s.slug} className="grid gap-x-10 gap-y-4 border-b border-outline/30 py-8 first:pt-0 sm:grid-cols-[13rem_1fr] lg:grid-cols-[18rem_1fr_auto] lg:items-center">
            {s.image && <ResponsiveImage image={s.image} alt={p(s.image.alt_text)} sizes="(min-width: 640px) 18rem, 90vw" className="aspect-[3/2] object-cover" />}
            <div className="sm:col-start-2">
              <h2 className="item-title text-peacock">{p(s.name)}{s.is_sample && <span className="ml-3 text-sm font-medium text-amber">{t('services.sample')}</span>}</h2>
              <p className="mt-1 max-w-prose">{p(s.summary)}</p>
              {s.audience && <p className="mt-2 text-stone">{t('services.for')}: {p(s.audience)}</p>}
            </div>
            <Link className="text-link tap sm:col-start-2 lg:col-start-auto" aria-label={`${t('services.ask')}: ${p(s.name)}`} to={to(`/contact?type=${s.slug === 'training' ? 'training' : 'service'}&service=${s.slug}`)}>{t('services.ask')}</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
