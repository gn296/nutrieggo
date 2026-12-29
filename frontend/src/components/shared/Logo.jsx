import { useLanguage } from '../../hooks/useLanguage.js'

/** The name set in the heading typeface, until there is a Nutri-Egg logo. A picture can replace it here. */
export default function Logo({ light = false, className = 'text-2xl lg:text-3xl' }) {
  const { t } = useLanguage()
  return <span className={`block whitespace-nowrap font-display font-semibold leading-none ${light ? 'text-cream' : 'text-forest'} ${className}`}>{t('brand')}</span>
}
