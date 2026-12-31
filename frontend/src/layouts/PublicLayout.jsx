import { useEffect, useState } from 'react'
import { Link, Outlet, useLoaderData, useLocation } from 'react-router'
import Footer from '../components/public/Footer.jsx'
import Header from '../components/public/Header.jsx'
import { localPath, plainPath } from '../config/languages.js'
import { useLanguage } from '../hooks/useLanguage.js'
import { remember, remembered } from '../utils/remember.js'
import { content } from '../services/content.js'

export async function loader() {
  const { settings, categories, temporary, standIns } = content
  return { settings, categories: categories.map(({ slug, name }) => ({ slug, name })), temporary, credits: standIns.length > 0 }
}

/** Offers the other language once, when the browser prefers it. Never switches by itself. */
function LanguageSuggestion() {
  const { lang, t } = useLanguage()
  const { pathname } = useLocation()
  const [show, setShow] = useState(false)
  const other = lang === 'en' ? 'mr' : 'en'
  const close = () => { remember('language-asked'); setShow(false) }
  useEffect(() => {
    setShow(!remembered('language-asked') && navigator.language?.slice(0, 2) === other)
  }, [other])
  if (!show) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-outline/40 bg-white">
      <div className="wrap flex flex-wrap items-center gap-x-6 py-1">
        <p lang={other}>{t('suggest.text')}</p>
        <Link lang={other} className="text-link tap" to={localPath(plainPath(pathname), other)} onClick={close}>{t('suggest.action')}</Link>
        <button type="button" className="tap ml-auto text-stone underline" onClick={close}>{t('suggest.close')}</button>
      </div>
    </div>
  )
}

export default function PublicLayout() {
  const { settings, categories, temporary, credits } = useLoaderData()
  const { t } = useLanguage()
  return (
    <>
      <a href="#main" className="button sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">{t('skip')}</a>
      {temporary && <p className="bg-mist py-1.5 text-center text-sm text-charcoal"><span className="wrap block">{t('preview.strip')}</span></p>}
      <LanguageSuggestion />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none"><Outlet /></main>
      <Footer settings={settings} categories={categories} credits={credits} />
    </>
  )
}
