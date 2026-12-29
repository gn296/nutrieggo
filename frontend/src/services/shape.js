// Turns the API's answers into what the pages show.
const showPhone = (phone) => phone.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3')

export function makeContent(raw) {
  const { settings: s, pages } = raw
  const temporary = s.content_status?.temporary !== false
  const products = raw.products.map((p) => ({
    ...p,
    category: p.category.slug,
    enquiry_type: p.variants.some((v) => v.unit === 'bird') ? 'chicks' : 'product',
  }))
  const slugs = new Set(products.map((p) => p.slug))
  const categories = raw.categories
    .map((c) => ({ ...c, image: c.image ?? products.find((p) => p.category === c.slug)?.images[0] }))
  const posts = raw.posts.map((post) => ({ ...post, reviewed_by: temporary ? null : post.reviewed_by }))
  const growth = pages.home.growth && {
    ...pages.home.growth,
    // A product taken off the site must not leave a dead link behind.
    stages: pages.home.growth.stages.map((x) => {
      const slug = x.href.match(/^\/products\/([^/]+)$/)?.[1]
      return slug && !slugs.has(slug) ? { ...x, href: null } : x
    }),
  }
  const photos = new Set([...JSON.stringify(raw).matchAll(/"stand-in\/([\w-]+)"/g)].map((m) => m[1]))
  return {
    read_at: raw.content_read_at,
    temporary,
    settings: {
      legal_name: s.business.legal_name,
      map: s.business.map_lat != null && s.business.map_lng != null ? { lat: s.business.map_lat, lng: s.business.map_lng } : null,
      phones: s.phones.map(showPhone), whatsapp: s.whatsapp, email: s.email ?? null, address: s.address,
      hours: s.hours ?? null, social: (s.social_links ?? []).map((x) => [x.name, x.url]), fssai: s.fssai ?? null,
      seo: s.seo_defaults ?? null,
    },
    categories, products, posts,
    services: raw.services.map((x) => ({ ...x, is_sample: temporary })),
    faqs: raw.faqs, testimonials: raw.testimonials, branches: raw.branches,
    gallery: { categories: raw.gallery_categories, images: raw.gallery.map((g) => ({ ...g, category: g.category.slug, caption: g.caption ?? g.alt_text })) },
    pages: { ...pages, home: { ...pages.home, growth } },
    standIns: [...photos],
  }
}
