import { useLanguage } from '../../hooks/useLanguage.js'
import { useSettings } from '../shared/WhatsAppButton.jsx'
import { phoneLink } from './Footer.jsx'

export default function ContactDetails({ full = false }) {
  const { t, p } = useLanguage()
  const s = useSettings()
  const rows = [
    [t('contact.phone'), <ul key="p">{s.phones.map((n) => <li key={n}><a className="text-link tap" href={phoneLink(n)}>{n}</a></li>)}</ul>],
    ...(full && s.email ? [[t('contact.email'), <a key="e" className="text-link tap break-all" href={`mailto:${s.email}`}>{s.email}</a>]] : []),
    [t('contact.address'), p(s.address)],
    ...(s.hours ? [[t('contact.hours'), p(s.hours)]] : []),
  ]
  return (
    <dl className="divide-y divide-outline/30 border-y border-outline/30">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:items-baseline"><dt className="text-stone">{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}
