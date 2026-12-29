import { Link } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import { rupees } from '../../utils/format.js'

/** The farm's rates in ruled rows, like the board at a village market. */
export default function RateBoard({ categories, products }) {
  const { t, p, to } = useLanguage()
  const rows = categories.map((category) => ({
    category,
    options: products.filter((x) => x.is_featured && x.category === category.slug)
      .flatMap((product) => product.variants.map((variant) => ({ product, variant }))),
  })).filter((row) => row.options.length)
  if (!rows.length) return null

  return (
    <section className="on-dark bg-forest text-cream" aria-labelledby="rates">
      <div className="wrap py-14 lg:py-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="rates" className="section-title">{t('rates.title')}</h2>
          <p>{t('rates.note')}</p>
        </div>
        <div className="mt-8 border-b border-cream/30 lg:mt-10">
          {rows.map(({ category, options }) => (
            <div key={category.slug} className="grid gap-x-8 gap-y-4 border-t border-cream/30 py-6 lg:grid-cols-[14rem_1fr] lg:items-center lg:py-7">
              <h3 className="item-title">
                <Link className="underline-offset-4 hover:underline" to={to(`/products/category/${category.slug}`)}>{p(category.name)}</Link>
              </h3>
              <ul className="grid gap-x-6 sm:grid-cols-3">
                {options.map(({ product, variant }) => (
                  <li key={variant.id}>
                    <Link to={to(`/products/${product.slug}?option=${variant.id}`)}
                      className="group flex min-h-12 items-center justify-between gap-4 sm:flex-col sm:items-start sm:justify-center sm:gap-0">
                      <span className="underline-offset-4 group-hover:underline">{p(variant.label)}</span>
                      <span className="text-xl font-bold text-marigold tabular-nums lg:text-2xl">{variant.price == null ? t('product.askPrice') : rupees(variant.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
