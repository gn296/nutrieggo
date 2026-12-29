import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { languages, localPath, plainPath } from '../../config/languages.js'
import { mainMenu } from '../../config/pages.js'
import { useLanguage } from '../../hooks/useLanguage.js'
import { remember } from '../../utils/remember.js'
import Logo from '../shared/Logo.jsx'
import WhatsAppButton from '../shared/WhatsAppButton.jsx'

export function LanguageSwitch() {
  const { lang, t } = useLanguage()
  const { pathname, search } = useLocation()
  return (
    <div role="group" aria-label={t('nav.language')} className="flex items-center">
      {languages.map((l, i) => (
        <Link key={l.code} to={localPath(plainPath(pathname), l.code) + search} lang={l.code} hrefLang={l.code} preventScrollReset onClick={() => remember('language-asked')}
          aria-current={l.code === lang ? 'true' : undefined}
          className={`tap px-2 ${l.code === lang ? '' : 'font-label'} ${i ? 'border-l border-outline/50' : ''} ${l.code === lang ? 'font-bold text-forest' : 'text-stone underline-offset-4 hover:underline'}`}>
          {l.label}
        </Link>
      ))}
    </div>
  )
}

export default function Header() {
  const { t, to } = useLanguage()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const button = useRef(null)
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-30 border-b border-outline/30 bg-cream">
      <div className="wrap flex min-h-18 items-center gap-4 py-2">
        <Link to={to('/')} className="mr-auto shrink-0"><Logo /></Link>
        <nav aria-label={t('nav.label')} className="hidden xl:block">
          <ul className="flex gap-6">
            {mainMenu.map(([path, key]) => (
              <li key={path}>
                <NavLink to={to(path)} className={({ isActive }) =>
                  `tap border-b-2 font-medium transition-colors ${isActive ? 'border-forest text-forest' : 'border-transparent hover:border-leaf'}`}>
                  {t(key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <LanguageSwitch />
        <div className="hidden xl:block"><WhatsAppButton /></div>
        <button ref={button} type="button" className="tap font-bold text-forest xl:hidden" aria-expanded={open} aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}>
          {open ? t('nav.close') : t('nav.open')}
        </button>
      </div>
      <nav id="mobile-menu" aria-label={t('nav.label')} hidden={!open} className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-outline/30 xl:hidden">
        <div className="wrap py-4">
          <ul>
            {mainMenu.map(([path, key]) => (
              <li key={path} className="border-b border-outline/25">
                <NavLink to={to(path)} className={({ isActive }) => `flex min-h-13 items-center text-lg ${isActive ? 'font-bold text-forest' : ''}`}>{t(key)}</NavLink>
              </li>
            ))}
          </ul>
          <WhatsAppButton className="mt-5 w-full" />
        </div>
      </nav>
    </header>
  )
}
