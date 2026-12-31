import logo from '../../assets/images/logo.webp'
import logoLight from '../../assets/images/logo-light.webp'
import { useLanguage } from '../../hooks/useLanguage.js'

/** The Nutrieggo logo. Dark areas use the copy with light lettering, because the green cannot be read there. */
export default function Logo({ onDark = false, className = 'h-10 sm:h-12 lg:h-14' }) {
  const { t } = useLanguage()
  return <img src={onDark ? logoLight : logo} width="540" height="186" alt={t('brand')} className={`block w-auto ${className}`} />
}
