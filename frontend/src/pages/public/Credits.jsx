import { useLoaderData } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import photos from '../../config/stand-in-photos.json'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({
  credits: content.standIns.map((id) => ({ public_id: `stand-in/${id}`, ...photos[id] })),
})
export const meta = ({ location }) => pageMeta({ location, title: 'credits.title', description: 'credits.meta' })

export default function Credits() {
  const { credits } = useLoaderData()
  const { t } = useLanguage()
  return (
    <>
      <PageIntro title={t('credits.title')} text={t('credits.text')} />
      <ul className="wrap grid gap-x-10 pb-14 sm:grid-cols-2 lg:pb-24">
        {credits.map((c) => (
          <li key={c.public_id} className="flex items-center gap-4 border-t border-outline/40 py-3">
            <ResponsiveImage image={c} alt="" sizes="4rem" className="!size-16 shrink-0 object-cover" />
            <p className="min-w-0"><a className="text-link break-words" href={c.source} target="_blank" rel="noreferrer">{c.title}</a><br />
              {t('credits.by', { author: c.author })} · <a className="underline" href={c.license} target="_blank" rel="noreferrer">CC BY 2.0</a></p>
          </li>
        ))}
      </ul>
    </>
  )
}
