export const publicPages = [
  '/', '/products', '/services', '/training', '/gallery', '/about', '/contact',
  '/faq', '/partner', '/privacy', '/terms', '/refunds', '/credits',
]
export const adminPages = [
  '', '/login', '/enquiries', '/enquiry', '/products', '/product', '/prices', '/categories', '/gallery', '/gallery-categories',
  '/pages', '/services', '/faqs', '/posts', '/testimonials', '/branches', '/settings', '/people', '/activity', '/more',
].map((path) => `/admin${path}`)
export const mainMenu = [
  ['/products', 'nav.products'], ['/services', 'nav.services'], ['/training', 'nav.training'],
  ['/gallery', 'nav.gallery'], ['/about', 'nav.about'], ['/contact', 'nav.contact'],
]
