import { Link } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import { rupees } from '../../utils/format.js'
import { lowestPrice } from '../../utils/products.js'
import ResponsiveImage from '../shared/ResponsiveImage.jsx'

const tones = { in_stock: 'text-leaf-dark', limited: 'text-earth-dark', out_of_stock: 'text-brick', on_request: 'text-stone' }

export function Availability({ value }) {
  const { t } = useLanguage()
  return <span className={`font-medium ${tones[value]}`}>{t(`availability.${value}`)}</span>
}

export default function ProductCard({ product, priority }) {
  const { t, p, to } = useLanguage()
  const price = lowestPrice(product)
  const several = product.variants.length > 1
  const best = product.variants.find((v) => v.availability === 'in_stock') ?? product.variants[0]
  return (
    <Link to={to(`/products/${product.slug}`)} className="group block">
      <div className="overflow-hidden">
        <ResponsiveImage image={product.images[0]} alt={p(product.images[0].alt_text)} priority={priority}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/3] object-cover sm:aspect-[4/5]" />
      </div>
      <h3 className="item-title mt-4 text-forest underline-offset-4 group-hover:underline">{p(product.name)}</h3>
      <p className="text-stone">{p(product.short_description)}</p>
      <p className="mt-2 flex items-baseline justify-between gap-4 border-t border-outline/40 pt-2">
        <span className="text-lg font-bold tabular-nums">
          {price == null ? t('product.askPrice') : several ? t('price.from', { price: rupees(price) }) : rupees(price)}
        </span>
        <Availability value={best.availability} />
      </p>
    </Link>
  )
}
