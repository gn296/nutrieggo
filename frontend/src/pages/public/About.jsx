import { Link, useLoaderData } from 'react-router'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import ToConfirm from '../../components/shared/ToConfirm.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({ page: content.pages.about, branches: content.branches })
export const meta = ({ location }) => pageMeta({ location, title: 'seo.about.title', description: 'seo.about.meta' })

export default function About() {
  const { page: { lead, photo, ...parts }, branches } = useLoaderData()
  const blocks = ['intro', 'mission', 'vision', 'start', 'raising', 'team'].map((k) => parts[k]).filter(Boolean)
  const { t, p, to } = useLanguage()
  return (
    <>
      <div className="band mb-8 lg:mb-12"><section className="wrap grid items-center gap-x-12 gap-y-8 py-10 lg:grid-cols-12 lg:py-16">
        <div className="lg:col-span-5">
          <h1 className="page-title">{t('about.title')}</h1>
          {lead && <p className="mt-5 text-lg">{p(lead.text)}</p>}
          <Link className="text-link tap mt-4" to={to('/contact')}>{t('contact.title')}</Link>
        </div>
        {photo && <ResponsiveImage image={photo.image} alt={p(photo.image.alt_text)} priority sizes="(min-width: 1024px) 55vw, 90vw" className="aspect-[4/3] object-cover lg:col-span-7" />}
      </section></div>
      <div className="wrap pb-14 lg:pb-24">
        {blocks.map((b) => (
          <section key={p(b.title)} className="grid gap-x-12 gap-y-2 border-b border-outline/30 py-7 lg:grid-cols-12 lg:py-9">
            <h2 className="section-title lg:col-span-5">{p(b.title)}</h2>
            <div className="max-w-prose lg:col-span-7">{b.missing ? <ToConfirm>{p(b.text)}</ToConfirm> : <p className="text-lg">{p(b.text)}</p>}</div>
          </section>
        ))}
        {branches.length > 0 && <div className="mt-10 grid gap-4 sm:grid-cols-2">{branches.map((b) => <section key={b.branch_no} className="panel"><h2 className="item-title">{p(b.name)}</h2><p>{p(b.address)}</p></section>)}</div>}
      </div>
    </>
  )
}
