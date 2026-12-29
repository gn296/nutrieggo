import { useRouteLoaderData } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import { whatsappLink } from '../../utils/whatsapp.js'

export function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.300-2.900c-.3-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.900c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200c0 1.300.9 2.500 1.100 2.700.1.2 1.900 2.900 4.600 4 1.700.7 2.400.8 3.200.7.500-.1 1.500-.6 1.700-1.200.2-.600.2-1.100.2-1.200-.1-.1-.3-.2-.500-.300Z" />
    </svg>
  )
}

export const useSettings = () => useRouteLoaderData('layouts/PublicLayout')?.settings

export default function WhatsAppButton({ message, label, className = '', onClick }) {
  const { t } = useLanguage()
  const settings = useSettings()
  return (
    <a className={`button ${className}`} href={whatsappLink(settings.whatsapp, message ?? t('whatsapp.enquiryGreeting'))}
      target="_blank" rel="noreferrer" onClick={onClick}>
      <WhatsAppMark />{label ?? t('action.chat')}
    </a>
  )
}
