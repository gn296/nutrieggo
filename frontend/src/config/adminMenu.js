export const adminMenu = [
  ['', [{ to: '/admin', label: 'Overview' }, { to: '/admin/enquiries', label: 'Enquiries' }]],
  ['Shop', [{ to: '/admin/products', label: 'Products' }, { to: '/admin/prices', label: 'Quick price update' }, { to: '/admin/categories', label: 'Categories' }]],
  ['Website', [
    { to: '/admin/gallery', label: 'Gallery' }, { to: '/admin/pages', label: 'Page text' }, { to: '/admin/services', label: 'Services' },
    { to: '/admin/posts', label: 'Training and blog' }, { to: '/admin/faqs', label: 'Questions' }, { to: '/admin/testimonials', label: 'Customer words' }, { to: '/admin/branches', label: 'Branches' },
  ]],
  ['Owner', [{ to: '/admin/settings', label: 'Settings', owner: true }, { to: '/admin/people', label: 'People', owner: true }, { to: '/admin/activity', label: 'Activity', owner: true }]],
]
