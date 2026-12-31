import { Link } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import Logo from '../shared/Logo.jsx'

export const phoneLink = (phone) => `tel:${phone.replace(/\s/g, '')}`

export default function Footer({ settings, categories, credits }) {
  const { t, p, to } = useLanguage()
  const columns = [
    [t('footer.products'), categories.map((c) => [`/products/category/${c.slug}`, p(c.name)])],
    [t('footer.company'), ['about', 'services', 'training', 'gallery', 'faq', 'partner', 'contact'].map((k) => [`/${k}`, t(`nav.${k}`)])],
    [t('footer.policies'), ['privacy', 'terms', 'refunds', ...(credits ? ['credits'] : [])].map((k) => [`/${k}`, t(`nav.${k}`)])],
  ]
  return (
    <footer className="on-dark bg-peacock-deep text-shell">
      <div className="wrap grid grid-cols-2 gap-x-4 gap-y-8 py-10 sm:gap-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:py-20">
        <div className="col-span-2 sm:col-span-1">
          <Logo onDark className="h-20 lg:h-24" />
          <address className="mt-6 max-w-xs not-italic">
            {p(settings.address)}
            <ul className="mt-3">
              {settings.phones.map((n) => <li key={n}><a className="tap underline-offset-4 hover:underline" href={phoneLink(n)}>{n}</a></li>)}
            </ul>
          </address>
        </div>
        {columns.map(([title, links]) => (
          <div key={title}>
            <h2 className="item-title text-yolk">{title}</h2>
            <ul className="mt-2">
              {links.map(([path, label]) => <li key={path}><Link className="tap underline-offset-4 hover:underline" to={to(path)}>{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-shell/20 py-5 text-sm">
        <p>© {settings.legal_name}{settings.fssai && ` · FSSAI ${settings.fssai}`}</p>
        {settings.social.length > 0 && <ul className="flex gap-6" aria-label={t('footer.follow')}>
          {settings.social.map(([name, url]) => <li key={name}><a className="tap underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer">{name}</a></li>)}
        </ul>}
      </div>
    </footer>
  )
}
