import { useLanguage } from '../../hooks/useLanguage.js'

/** Marks information the business still has to supply. Appears only in previews. */
export default function ToConfirm({ children }) {
  const { t } = useLanguage()
  return <p className="border border-dashed border-outline p-4"><strong className="block text-earth-dark">{t('about.toConfirm')}</strong>{children}</p>
}
