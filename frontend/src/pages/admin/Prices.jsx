import { useState } from 'react'
import { Empty, Loaded, Screen } from '../../components/admin/Parts.jsx'
import { availability } from '../../config/admin.js'
import { useLoad } from '../../hooks/useLoad.js'
import { useUnsaved } from '../../hooks/useUnsaved.js'
import { api, getAll } from '../../services/admin.js'
import { explain } from '../../utils/adminForm.js'

const plainPrice = (price) => (price == null ? '' : String(Number(price)))

function Sheet({ products, reload }) {
  const rows = products.flatMap((p) => p.variants.map((v) => ({ ...v, product: p.name.en })))
  const [typed, setTyped] = useState({})
  const [state, setState] = useState({})
  const now = (v) => ({ price: plainPrice(v.price), availability: v.availability, ...typed[v.id] })
  const changed = rows.filter((v) => { const n = now(v); return n.price.trim() !== plainPrice(v.price) || n.availability !== v.availability })
  useUnsaved(changed.length > 0 && !state.saving)
  const set = (v, part) => { setState({}); setTyped((t) => ({ ...t, [v.id]: { ...now(v), ...part } })) }
  async function save(e) {
    e.preventDefault()
    if (!changed.length || state.saving) return
    setState({ saving: true })
    try {
      await api.patch('/variants', { items: changed.map((v) => { const n = now(v); return { id: v.id, updated_at: v.updated_at, price: n.price.trim().replaceAll(',', '') || null, availability: n.availability } }) })
      await reload()
      setTyped({})
      setState({ done: changed.length })
    } catch (error) {
      const wrong = Object.fromEntries(Object.entries(error.fields ?? {}).map(([path, code]) => [changed[Number(path.split('.')[1])]?.id, code]))
      setState({ error, wrong })
    }
  }
  if (!rows.length) return <Empty>No options yet. Add them on each product.</Empty>
  return (
    <form onSubmit={save}>
      <table className="w-full border-collapse bg-white text-left">
        <thead><tr className="border-b border-outline/60"><th className="p-3">Option</th><th className="w-28 p-3 sm:w-40">Price in ₹</th><th className="hidden p-3 sm:table-cell sm:w-56">Availability</th></tr></thead>
        <tbody>{rows.map((v) => {
          const n = now(v)
          const wrong = state.wrong?.[v.id]
          const stock = (extra) => <select aria-label={`Availability of ${v.product}, ${v.label.en}`} className={`field ${extra}`} value={n.availability} onChange={(e) => set(v, { availability: e.target.value })}>{Object.entries(availability).map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select>
          return (
            <tr key={v.id} className={`border-b border-outline/40 align-top ${changed.includes(v) ? 'bg-mist' : ''}`}>
              <td className="p-3"><b>{v.label.en}</b><span className="block text-stone">{v.product}{!v.is_active && ', hidden'}</span>{stock('mt-2 sm:!hidden')}</td>
              <td className="p-3"><input aria-label={`Price of ${v.product}, ${v.label.en}`} inputMode="decimal" className="field tabular-nums" value={n.price} aria-invalid={wrong ? true : undefined} placeholder="Ask" onChange={(e) => set(v, { price: e.target.value })} />
                {wrong && <span className="font-medium text-brick">{explain(wrong)}</span>}</td>
              <td className="hidden p-3 sm:table-cell">{stock('')}</td>
            </tr>
          )
        })}</tbody>
      </table>
      <div className="sticky bottom-14 flex flex-wrap items-center gap-4 border-t border-outline/50 bg-shell py-3 lg:bottom-0">
        <button type="submit" className="button" disabled={!changed.length || state.saving}>{state.saving ? 'Saving' : changed.length ? `Save ${changed.length} ${changed.length === 1 ? 'row' : 'rows'}` : 'Save'}</button>
        <p role="status">{state.done ? `Saved ${state.done} ${state.done === 1 ? 'row' : 'rows'}. Publish to show it on the website.` : ''}</p>
        {state.error && <div role="alert" className="font-medium text-brick">{state.error.message} Nothing was saved.{state.error.code === 'conflict' && <button type="button" className="text-link tap ml-3" onClick={() => { setTyped({}); setState({}); reload() }}>Load the newest prices</button>}</div>}
      </div>
    </form>
  )
}

export default function Prices() {
  const from = useLoad(async () => (await getAll('/products')).filter((p) => p.status !== 'archived'))
  return (
    <Screen title="Quick price update" back={['/admin/products', 'products']} note="Change any prices or availability, then save them all together. An empty price shows &quot;Ask for price&quot;.">
      <Loaded from={from}>{(products) => <Sheet products={products} reload={from.reload} />}</Loaded>
    </Screen>
  )
}
