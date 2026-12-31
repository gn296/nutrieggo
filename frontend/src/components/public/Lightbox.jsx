import { useEffect, useRef } from 'react'
import { useLanguage } from '../../hooks/useLanguage.js'
import ResponsiveImage from '../shared/ResponsiveImage.jsx'

/** Full-size photo viewer. The browser's own dialog keeps focus inside and returns it on close. */
export default function Lightbox({ images, index, onChange, onClose }) {
  const { t, p } = useLanguage()
  const dialog = useRef(null)
  const startX = useRef(null)
  const image = images[index]
  const move = (step) => onChange((index + step + images.length) % images.length)
  useEffect(() => { dialog.current.showModal() }, [])

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={p(image.caption)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1) }}
      onClick={(e) => { if (e.target === dialog.current) dialog.current.close() }}
      onTouchStart={(e) => { startX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - startX.current; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1) }}
      className="on-dark m-auto w-full max-w-5xl bg-transparent p-4 text-shell">
      <figure>
        <ResponsiveImage image={image} alt={p(image.alt_text)} sizes="(min-width: 1024px) 64rem, 100vw" priority className="max-h-[70dvh] !rounded-none !bg-transparent object-contain" />
        <figcaption className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
          <span className="mr-auto">{p(image.caption)}</span>
          <span className="tabular-nums" aria-live="polite">{t('gallery.count', { current: index + 1, total: images.length })}</span>
          <button type="button" className="text-link tap" onClick={() => move(-1)}>{t('gallery.previous')}</button>
          <button type="button" className="text-link tap" onClick={() => move(1)}>{t('gallery.next')}</button>
          <button type="button" className="text-link tap" onClick={() => dialog.current.close()}>{t('gallery.close')}</button>
        </figcaption>
      </figure>
    </dialog>
  )
}
