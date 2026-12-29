import { pick } from '../config/languages.js'
import { fill, rupees } from './format.js'

export const whatsappLink = (number, message) =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`

export function orderMessage({ t, lang, product, variant, quantity, url }) {
  const hasPrice = variant.price != null
  return [
    t('whatsapp.greeting'),
    '',
    `${t('whatsapp.product')}: ${pick(product.name, lang)}`,
    `${t('whatsapp.option')}: ${pick(variant.label, lang)}`,
    `${t('whatsapp.quantity')}: ${quantity}`,
    `${t('whatsapp.price')}: ${hasPrice ? fill(t(`unit.${variant.unit}`), { price: rupees(variant.price) }) : t('product.askPrice')}`,
    ...(hasPrice ? [`${t('whatsapp.total')}: ${rupees(Number(variant.price) * quantity)}`] : []),
    '',
    `${t('whatsapp.name')}:`,
    `${t('whatsapp.area')}:`,
    ...(url ? ['', url] : []),
  ].join('\n')
}

export function enquiryMessage({ t, values }) {
  return [
    t('whatsapp.enquiryGreeting'),
    '',
    `${t('form.type')}: ${t(`enquiry.${values.type}`)}`,
    ...(values.name ? [`${t('form.name')}: ${values.name}`] : []),
    ...(values.phone ? [`${t('form.phone')}: ${values.phone}`] : []),
    ...(values.city ? [`${t('form.city')}: ${values.city}`] : []),
    '',
    values.message || '',
  ].join('\n').trim()
}
