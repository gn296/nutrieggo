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
    <section className="on-dark bg-peacock text-shell" aria-labelledby="rates">
      <div className="wrap py-10 lg:py-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="rates" className="section-title">{t('rates.title')}</h2>
          <p>{t('rates.note')}</p>
        </div>
        <div className="mt-5 border-b border-shell/30 lg:mt-10">
          {rows.map(({ category, options }) => (
            <div key={category.slug} className="grid gap-x-8 gap-y-3 border-t border-shell/30 py-5 lg:grid-cols-[14rem_1fr] lg:items-center lg:py-7">
              <h3 className="item-title">
                <Link className="underline-offset-4 hover:underline" to={to(`/products/category/${category.slug}`)}>{p(category.name)}</Link>
              </h3>
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 sm:grid-cols-3 sm:gap-3">
                {options.map(({ product, variant }) => (
                  <li key={variant.id}>
                    <Link to={to(`/products/${product.slug}?option=${variant.id}`)}
                      className="group flex h-full min-h-14 flex-col items-start justify-between gap-0 rounded-sm bg-peacock-deep px-2.5 py-2.5 sm:px-5 sm:py-3 transition-colors hover:bg-yolk hover:text-peacock-deep sm:justify-center">
                      <span className="text-base leading-snug">{p(variant.label)}</span>
                      <span className="text-xl font-bold text-yolk sm:text-2xl tabular-nums group-hover:text-peacock-deep">{variant.price == null ? t('product.askPrice') : rupees(variant.price)}</span>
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
