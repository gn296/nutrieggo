import { Link, useLoaderData } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({ faqs: content.faqs })
export const meta = ({ location }) => pageMeta({ location, title: 'faq.title', description: 'faq.meta' })

export default function Faq() {
  const { faqs } = useLoaderData()
  const { t, p, to } = useLanguage()
  const topics = ['orders', 'eggs', 'chicks', 'training', 'general'].map((k) => [k, faqs.filter((f) => f.topic === k)]).filter(([, list]) => list.length)
  return (
    <>
      <PageIntro title={t('faq.title')} />
      <div className="wrap pb-14 lg:pb-20">
        {topics.map(([topic, list]) => (
          <section key={topic} className="grid gap-x-12 gap-y-3 border-t border-outline/40 py-8 lg:grid-cols-12">
            <h2 className="section-title lg:col-span-4">{t(`faq.${topic}`)}</h2>
            <div className="divide-y divide-outline/30 lg:col-span-8">
              {list.map((f) => (
                <details key={p(f.question)} className="group py-1">
                  <summary className="flex min-h-12 list-none items-center justify-between gap-6 font-bold [&::-webkit-details-marker]:hidden">
                    {p(f.question)}<span aria-hidden="true" className="text-2xl font-normal text-leaf-dark group-open:rotate-45">+</span>
                  </summary>
                  <p className="max-w-prose pb-4">{p(f.answer)}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <p className="flex flex-wrap items-center gap-x-6 border-t border-outline/40 pt-6"><span>{t('faq.more')}</span><Link className="text-link tap" to={to('/contact')}>{t('action.enquire')}</Link></p>
      </div>
    </>
  )
}
