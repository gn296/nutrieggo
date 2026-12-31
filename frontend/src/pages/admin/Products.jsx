import { useState } from 'react'
import { Link } from 'react-router'
import { Thumb } from '../../components/admin/Fields.jsx'
import { Empty, Loaded, NoMarathi, Screen, StatusTag } from '../../components/admin/Parts.jsx'
import { availability } from '../../config/admin.js'
import { useLoad } from '../../hooks/useLoad.js'
import { getAll } from '../../services/admin.js'
import { rupees } from '../../utils/format.js'

export default function Products() {
  const from = useLoad(() => getAll('/products'))
  const [q, setQ] = useState('')
  const [archived, setArchived] = useState(false)
  return (
    <Screen title="Products" actions={<><Link className="button-quiet" to="/admin/prices">Quick price update</Link><Link className="button !min-h-11" to="/admin/product">Add a product</Link></>}>
      <Loaded from={from}>{(all) => {
        const rows = all.filter((x) => (archived || x.status !== 'archived') && `${x.name.en} ${x.name.mr ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
        return <>
          <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-2">
            <label className="font-medium">Find a product<input type="search" className="field mt-1" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <label className="tap gap-3"><input type="checkbox" className="size-5 accent-peacock" checked={archived} onChange={(e) => setArchived(e.target.checked)} />Show archived products</label>
          </div>
          {rows.length ? <ul className="border-t border-outline/40">{rows.map((x) => {
            const photo = x.images.find((i) => i.is_primary) ?? x.images[0]
            return (
              <li key={x.id} className="relative flex items-center gap-4 border-b border-outline/40 bg-white p-3 hover:bg-mist">
                {photo ? <Thumb image={photo} className="size-16" /> : <span className="grid size-16 shrink-0 place-items-center bg-mist text-center text-sm">No photo</span>}
                <div className="min-w-0 flex-1">
                  <Link className="font-bold after:absolute after:inset-0" to={`/admin/product?id=${x.id}`}>{x.name.en}</Link> <NoMarathi of={x.name} />
                  <p className="text-stone">{x.category.name.en}{x.is_featured && ', featured'}</p>
                  <p className="text-sm">{x.variants.map((v) => `${v.label.en} ${v.price == null ? 'no price' : rupees(v.price)}${v.availability === 'in_stock' ? '' : ` (${availability[v.availability].toLowerCase()})`}`).join(', ') || 'No options yet'}</p>
                </div>
                <StatusTag item={x} />
              </li>
            )
          })}</ul> : <Empty>{q ? 'No products match.' : 'No products yet. Add the first one.'}</Empty>}
        </>
      }}</Loaded>
    </Screen>
  )
}
