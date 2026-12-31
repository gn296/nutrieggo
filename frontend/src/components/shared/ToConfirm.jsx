import { useLanguage } from '../../hooks/useLanguage.js'

/** Marks information the business still has to supply. Appears only in previews. */
export default function ToConfirm({ children }) {
  const { t } = useLanguage()
  return <p className="rounded-sm border border-dashed border-outline p-4"><strong className="block text-amber">{t('about.toConfirm')}</strong>{children}</p>
}
