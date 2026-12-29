import { useState } from 'react'
import { useLoaderData } from 'react-router'
import Lightbox from '../../components/public/Lightbox.jsx'
import PageIntro from '../../components/shared/PageIntro.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => content.gallery
export const meta = ({ location }) => pageMeta({ location, title: 'gallery.title', description: 'gallery.meta' })

export default function Gallery() {
  const { categories, images } = useLoaderData()
  const { t, p } = useLanguage()
  const [filter, setFilter] = useState(null)
  const [open, setOpen] = useState(null)
  const shown = filter ? images.filter((x) => x.category === filter) : images
  return (
    <>
      <PageIntro title={t('gallery.title')}>
        <div role="group" aria-label={t('gallery.filter')} className="mt-5 flex flex-wrap gap-x-7 border-b border-outline/40">
          {[{ slug: null, name: t('gallery.all') }, ...categories].map((c) => (
            <button key={c.slug ?? 'all'} type="button" aria-pressed={filter === c.slug} onClick={() => setFilter(c.slug)}
              className={`tap -mb-px border-b-2 ${filter === c.slug ? 'border-forest font-bold text-forest' : 'border-transparent hover:border-leaf'}`}>{p(c.name)}</button>
          ))}
        </div>
      </PageIntro>
      <ul className="wrap columns-2 gap-3 pb-14 lg:columns-3 lg:gap-5 lg:pb-24">
        {shown.map((x, i) => (
          <li key={x.public_id} className="mb-3 break-inside-avoid lg:mb-5">
            <button type="button" className="group block w-full text-left" aria-label={t('gallery.open', { caption: p(x.caption) })} onClick={() => setOpen(i)}>
              <ResponsiveImage image={x} alt="" priority={i < 2} sizes="(min-width: 1024px) 31vw, 47vw" />
              <span className="mt-1.5 hidden text-sm text-stone group-hover:text-charcoal sm:block">{p(x.caption)}</span>
            </button>
          </li>
        ))}
      </ul>
      {open != null && <Lightbox images={shown} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
