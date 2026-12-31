import { useEffect, useState } from 'react'
import { useLoaderData, useSearchParams } from 'react-router'
import ContactDetails from '../../components/public/ContactDetails.jsx'
import EnquiryForm from '../../components/public/EnquiryForm.jsx'
import WhatsAppButton, { useSettings } from '../../components/shared/WhatsAppButton.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

const brief = ({ slug, name }) => ({ slug, name })
export const loader = async () => ({ services: content.services.map(brief), products: content.products.map(brief) })
export const meta = ({ location }) => pageMeta({ location, title: 'seo.contact.title', description: 'seo.contact.meta' })

// The shareable preview page is not allowed to load maps, so only the directions link shows there.
const canEmbed = import.meta.env.MODE !== 'preview'

export default function Contact() {
  const { services, products } = useLoaderData()
  const { t, p } = useLanguage()
  const { map } = useSettings()
  const [params] = useSearchParams()
  const [about, setAbout] = useState({})
  const [showMap, setShowMap] = useState(false)
  // A link from a product or service page says what the enquiry is about.
  useEffect(() => setAbout({
    service: services.find((s) => s.slug === params.get('service')),
    product: products.find((x) => x.slug === params.get('product')),
  }), [params, services, products])
  const place = map && `${map.lat},${map.lng}`
  return (
    <>
      <div className="wrap grid gap-x-16 gap-y-12 py-10 lg:grid-cols-12 lg:py-16">
        <div className="lg:col-span-5">
          <h1 className="page-title">{t('contact.title')}</h1>
          <WhatsAppButton className="mt-6 mb-8" />
          <ContactDetails full />
        </div>
        <section className="panel lg:col-span-7" aria-labelledby="form-title">
          <h2 id="form-title" className="section-title mb-6">{t('form.title')}</h2>
          <EnquiryForm product={about.product} service={about.service} />
        </section>
      </div>
      {map && <section className="bg-mist">
        {showMap ? (
          <iframe title={t('contact.mapTitle')} src={`https://www.google.com/maps?q=${place}&z=15&output=embed`} className="block h-[28rem] w-full border-0" referrerPolicy="no-referrer-when-downgrade" />
        ) : (
          <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-3 py-10">
            {canEmbed && <button type="button" className="button" onClick={() => setShowMap(true)}>{t('contact.map')}</button>}
            <a className="text-link tap" href={`https://www.google.com/maps/dir/?api=1&destination=${place}`} target="_blank" rel="noreferrer">{t('action.directions')}</a>
            {canEmbed && <p className="text-stone">{t('contact.mapNote')}</p>}
          </div>
        )}
      </section>}
    </>
  )
}
