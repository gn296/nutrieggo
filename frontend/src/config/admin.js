// What each dashboard form holds. The API checks every value again.
const words = (name, label, more) => ({ name, label, type: 'words', ...more })
const text = (name, label, more) => ({ name, label, type: 'longwords', ...more })
const photo = (name = 'image', label = 'Photo', more) => ({ name, label, type: 'photo', ...more })
const slug = (from) => ({ name: 'slug', label: 'Web address name', type: 'slug', from, hint: 'Small letters, numbers and hyphens. Changing it later breaks old links to this page.' })
const status = { name: 'status', label: 'Status', type: 'select', onlyEdit: true, options: { draft: 'Draft (hidden)', active: 'Active (shown on the site)', archived: 'Archived (hidden)' } }
const shown = { name: 'is_active', label: 'Shown on the site', type: 'check', start: true }

export const statusNames = { draft: 'Draft', active: 'Active', archived: 'Archived', in_review: 'In review', published: 'Published' }
export const enquiryStatus = { new: 'New', contacted: 'Contacted', closed: 'Closed', spam: 'Spam' }
export const enquiryTypeNames = { general: 'General', product: 'Product', bulk_order: 'Bulk order', chicks: 'Chicks', service: 'Service', training: 'Training', partnership: 'Partnership' }
export const availability = { in_stock: 'In stock', limited: 'Limited stock', out_of_stock: 'Out of stock', on_request: 'On request' }

export const productFields = [
  words('name', 'Name'), slug('name'),
  { name: 'category_id', label: 'Category', type: 'select', options: 'categories', required: true },
  words('short_description', 'Short description', { hint: 'One line, shown in lists.' }),
  text('description', 'Description'),
  { name: 'specifications', label: 'Details', type: 'list', of: { type: 'group', fields: [words('label', 'Detail'), words('value', 'Value')] }, add: 'Add a detail', max: 30 },
  { name: 'is_featured', label: 'Featured on the homepage', type: 'check' },
  { ...status, hint: 'Active needs at least one option and one photo.' },
]
export const optionFields = [
  words('label', 'Option name', { hint: 'For example: Pack of 12' }),
  { name: 'unit', label: 'Sold by', type: 'select', required: true, start: 'pack', options: { pack: 'Pack', kg: 'Kilogram', bird: 'Bird', piece: 'Piece' } },
  { name: 'unit_quantity', label: 'How many in one', type: 'number', start: '1', hint: 'For a pack of 12, write 12.' },
  { name: 'price', label: 'Price in ₹', type: 'number', hint: 'Empty shows "Ask for price".' },
  { name: 'compare_at_price', label: 'Old price in ₹', type: 'number', hint: 'Only a price that customers really paid before.' },
  { name: 'availability', label: 'Availability', type: 'select', required: true, start: 'in_stock', options: availability },
  { name: 'min_quantity', label: 'Smallest order', type: 'number', start: '1' },
  { name: 'max_quantity', label: 'Largest order', type: 'number' },
  shown,
]
export const galleryFields = [
  { name: 'category_id', label: 'Group', type: 'select', options: 'gallery-categories', required: true },
  words('caption', 'Caption'), words('alt_text', 'Description for people who cannot see the photo'),
  { name: 'taken_on', label: 'Taken on', type: 'date' },
  { name: 'is_stand_in', label: 'Temporary photo, not from this farm', type: 'check' },
  { name: 'source_note', label: 'Where the photo comes from', type: 'text' },
  shown,
]

// Simple lists that all work the same way.
export const records = {
  categories: {
    title: 'Categories', one: 'category', sorts: true, removeText: 'A category that still holds products cannot be deleted.',
    fields: [words('name', 'Name'), slug('name'), text('description', 'Description'), photo('image', 'Photo'), shown],
  },
  'gallery-categories': { title: 'Gallery groups', one: 'group', sorts: true, removeText: 'A group that still holds photos cannot be deleted.', fields: [words('name', 'Name'), slug('name')] },
  services: {
    title: 'Services', one: 'service', sorts: true, archives: true, note: 'A service can be made active only after someone has confirmed that the farm really offers it.',
    fields: [
      words('name', 'Name'), slug('name'), text('summary', 'Summary'), words('audience', 'Who it is for'), text('description', 'Description'), photo(),
      { name: 'confirmed_by', label: 'Confirmed by', type: 'text' }, { name: 'confirmed_on', label: 'Confirmed on', type: 'date' }, status,
    ],
  },
  faqs: {
    title: 'Questions and answers', one: 'question', titleField: 'question', sorts: true,
    fields: [
      { name: 'topic', label: 'Topic', type: 'select', required: true, start: 'orders', options: { orders: 'Orders', eggs: 'Eggs', chicks: 'Chicks', training: 'Training', general: 'General' } },
      text('question', 'Question', { rows: 2 }), text('answer', 'Answer'), shown,
    ],
  },
  posts: {
    title: 'Training and blog', one: 'guide', titleField: 'title', archives: true, note: 'A training guide can be published only after a knowledgeable person has checked it.',
    fields: [
      { name: 'post_type', label: 'Kind', type: 'select', required: true, start: 'training', options: { training: 'Training guide', article: 'Article (not shown on the site yet)' } },
      words('title', 'Title'), slug('title'), text('excerpt', 'Short introduction'),
      text('body', 'Text', { rows: 14, rich: true, hint: 'Start a heading with ## and a list line with a hyphen. Put **stars** around bold words. Leave an empty line between parts.' }),
      { name: 'topic', label: 'Topic', type: 'text' }, photo('cover', 'Photo'),
      { name: 'reviewed_by', label: 'Checked by', type: 'text' }, { name: 'reviewed_on', label: 'Checked on', type: 'date' },
      { ...status, options: { draft: 'Draft (hidden)', in_review: 'In review (hidden)', published: 'Published (shown on the site)', archived: 'Archived (hidden)' } },
    ],
  },
  testimonials: {
    title: 'Customer words', one: 'testimonial', titleField: 'customer_name', sorts: true, archives: true, note: 'Only real words from real customers, with their permission.',
    fields: [
      { name: 'customer_name', label: 'Customer name', type: 'text' }, { name: 'place', label: 'Town or village', type: 'text' }, text('quote', 'Their words'),
      { name: 'original_language', label: 'They said it in', type: 'select', required: true, start: 'mr', options: { mr: 'Marathi', en: 'English' } },
      { name: 'permission_note', label: 'How they gave permission', type: 'text', hint: 'For example: WhatsApp message to the farm.' }, { name: 'permission_on', label: 'Permission given on', type: 'date' }, status,
    ],
  },
  branches: {
    title: 'Branches', one: 'branch', sorts: true, archives: true,
    fields: [
      { name: 'branch_no', label: 'Branch number', type: 'number' }, words('name', 'Name'), text('address', 'Address'), { name: 'district', label: 'District', type: 'text' },
      { name: 'phones', label: 'Phone numbers', type: 'list', of: { type: 'text', label: 'Phone' }, add: 'Add a phone number', max: 5 },
      { name: 'map_url', label: 'Map link', type: 'text', hint: 'Starts with https://' }, { name: 'opened_on', label: 'Opened on', type: 'date' },
      { name: 'ownership', label: 'Run by', type: 'select', options: { owned: 'The farm', partner: 'A partner' } }, status,
    ],
  },
}

// Fixed sections of each page. The words and photos can change, the layout cannot.
const title = words('title', 'Heading')
const paragraph = [title, text('text', 'Text'), { name: 'missing', label: 'The farm still has to supply this information', type: 'check' }]
const onlyPhoto = [photo()]
export const pageSections = {
  home: { label: 'Home', sections: {
    hero: ['Top of the page', [title, text('text', 'Text'), photo()]],
    intro: ['Introduction', paragraph],
    farmers: ['Tile for farmers', [words('name', 'Name'), words('description', 'Description'), photo()]],
    why: ['Why this farm', [title, photo(), { name: 'points', label: 'Points', type: 'list', min: 1, max: 6, add: 'Add a point', of: { type: 'group', fields: [title, text('text', 'Text')] } }]],
    growth: ['From chick to egg', [title, text('text', 'Text'), { name: 'stages', label: 'Stages', type: 'list', min: 2, max: 5, add: 'Add a stage', of: { type: 'group', fields: [
      words('label', 'Name'), words('note', 'Note'), photo(), { name: 'href', label: 'Opens this page', type: 'text', hint: 'For example: /products/gavran-eggs' }] } }]],
  } },
  about: { label: 'About', sections: {
    lead: ['First lines', paragraph], photo: ['Main photo', onlyPhoto], intro: ['The farm', paragraph], mission: ['Mission', paragraph], vision: ['Vision', paragraph],
    start: ['How it started', paragraph], raising: ['How the birds are raised', paragraph], team: ['Team', paragraph],
  } },
  services: { label: 'Services', sections: { intro: ['Introduction', paragraph] } },
  training: { label: 'Training', sections: { intro: ['Introduction', paragraph], topics: ['Planned topics', [{ name: 'items', label: 'Topics', type: 'list', max: 30, add: 'Add a topic', of: { type: 'words', label: 'Topic' } }]] } },
  partner: { label: 'Partner', sections: { photo: ['Photo', onlyPhoto], intro: ['Introduction', paragraph], terms: ['Terms', paragraph] } },
  privacy: { label: 'Privacy', owner: true, sections: { collect: ['What is collected', paragraph], why: ['Why', paragraph], 'how-long': ['How long', paragraph], 'other-services': ['Other services', paragraph], choices: ['Choices', paragraph] } },
  terms: { label: 'Terms', owner: true, sections: { orders: ['Orders', paragraph], prices: ['Prices', paragraph], delivery: ['Delivery', paragraph] } },
  refunds: { label: 'Refunds', owner: true, sections: { cancelling: ['Cancelling', paragraph], problems: ['Problems', paragraph], 'live-chicks': ['Live chicks', paragraph] } },
}

const value = (type, label, more) => [{ name: 'value', type, label, ...more }]
export const settingForms = {
  business: ['Business', value('group', '', { fields: [
    { name: 'legal_name', label: 'Business name', type: 'text' },
    { name: 'map_lat', label: 'Map: latitude', type: 'number', hint: 'In Google Maps, press and hold on the farm to see both numbers.' }, { name: 'map_lng', label: 'Map: longitude', type: 'number' }] })],
  phones: ['Phone numbers', value('list', 'Phone numbers', { min: 1, max: 5, add: 'Add a phone number', of: { type: 'text', label: 'Phone' } })],
  whatsapp: ['WhatsApp number', value('text', 'WhatsApp number', { hint: 'Every order from the site goes to this number.' })],
  email: ['Email shown on the site', value('text', 'Email')],
  address: ['Address', value('longwords', 'Address', { rows: 3 })],
  hours: ['Working hours', value('longwords', 'Working hours', { rows: 2 })],
  social_links: ['Social pages', value('list', 'Pages', { max: 10, add: 'Add a page', of: { type: 'group', fields: [{ name: 'name', label: 'Name', type: 'text' }, { name: 'url', label: 'Link', type: 'text', hint: 'Starts with https://' }] } })],
  fssai: ['FSSAI number', value('text', 'FSSAI number', { hint: '14 digits. Leave empty until you have it.' })],
  seo_defaults: ['Search result text', value('group', '', { fields: [words('title', 'Title'), text('description', 'Description', { rows: 2 })] })],
  notification_email: ['Where enquiry notices go', value('text', 'Email', { hint: 'Not shown on the site.' })],
  content_status: ['Sample content', value('group', '', { fields: [{ name: 'temporary', label: 'The site still uses sample photos, prices or services', type: 'check', hint: 'Switch this off only when everything on the site is real. The final site cannot go live before that.' }] })],
}
