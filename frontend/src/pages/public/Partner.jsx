import { useLoaderData } from 'react-router'
import EnquiryForm from '../../components/public/EnquiryForm.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import ToConfirm from '../../components/shared/ToConfirm.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({ page: content.pages.partner })
export const meta = ({ location }) => pageMeta({ location, title: 'seo.partner.title', description: 'seo.partner.meta' })

export default function Partner() {
  const { page } = useLoaderData()
  const { t, p } = useLanguage()
  return (
    <div className="wrap grid gap-x-16 gap-y-10 py-10 lg:grid-cols-12 lg:py-16">
      <div className="lg:col-span-5">
        <h1 className="page-title">{t('partner.title')}</h1>
        {page.intro && <p className="mt-5 text-lg">{p(page.intro.text)}</p>}
        {page.terms && <div className="mt-6">{page.terms.missing ? <ToConfirm>{p(page.terms.text)}</ToConfirm> : <p>{p(page.terms.text)}</p>}</div>}
        {page.photo && <ResponsiveImage image={page.photo.image} alt={p(page.photo.image.alt_text)} sizes="(min-width: 1024px) 38vw, 90vw" className="mt-8 aspect-[3/2] object-cover" />}
      </div>
      <section className="panel lg:col-span-7" aria-labelledby="form-title">
        <h2 id="form-title" className="section-title mb-6">{t('form.title')}</h2>
        <EnquiryForm type="partnership" />
      </section>
    </div>
  )
}
