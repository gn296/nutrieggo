import { index, layout, prefix, route } from '@react-router/dev/routes'

// The same pages are served at "/" in English and under "/mr" in Marathi.
const pages = (lang) => {
  const page = (path, file) => route(path, `pages/public/${file}.jsx`, { id: `${lang}-${path}` })
  return [
    index('pages/public/Home.jsx', { id: `${lang}-home` }),
    page('products', 'Products'),
    page('products/category/:category', 'Products'),
    page('products/:slug', 'ProductDetails'),
    page('services', 'Services'),
    page('training', 'Training'),
    page('training/:slug', 'TrainingGuide'),
    page('gallery', 'Gallery'),
    page('about', 'About'),
    page('contact', 'Contact'),
    page('faq', 'Faq'),
    page('partner', 'Partner'),
    ...['privacy', 'terms', 'refunds'].map((p) => page(p, 'Policy')),
    page('credits', 'Credits'),
    page('*', 'NotFound'),
  ]
}

// The dashboard is a separate set of files, so public visitors never download it.
const screen = (path, file) => route(path, `pages/admin/${file}.jsx`, { id: `admin-${path}` })
const dashboard = [
  index('pages/admin/Overview.jsx', { id: 'admin-home' }),
  ...Object.entries({
    login: 'Login', enquiries: 'Enquiries', enquiry: 'Enquiry', products: 'Products', product: 'Product', prices: 'Prices', gallery: 'Gallery',
    pages: 'PageText', settings: 'Settings', people: 'People', activity: 'Activity', more: 'More',
  }).map(([path, file]) => screen(path, file)),
  ...['categories', 'gallery-categories', 'services', 'faqs', 'posts', 'testimonials', 'branches'].map((path) => screen(path, 'Records')),
]

export default [
  layout('layouts/AdminLayout.jsx', prefix('admin', dashboard)),
  layout('layouts/PublicLayout.jsx', [...pages('en'), ...prefix('mr', pages('mr'))]),
]
