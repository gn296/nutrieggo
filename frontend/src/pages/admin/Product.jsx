import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Thumb, UploadButton } from '../../components/admin/Fields.jsx'
import { Empty, Loaded, Screen, Tag } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import ProductCard from '../../components/public/ProductCard.jsx'
import { availability, optionFields, productFields } from '../../config/admin.js'
import { useAsk } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'
import { explain } from '../../utils/adminForm.js'
import { rupees } from '../../utils/format.js'

const photoFields = [
  { name: 'alt_text', label: 'Description for people who cannot see the photo', type: 'words' },
  { name: 'is_stand_in', label: 'Temporary photo, not from this farm', type: 'check' },
  { name: 'source_note', label: 'Where the photo comes from', type: 'text' },
]
const Part = ({ title, children }) => <section className="mt-10 border-t border-outline/50 pt-6"><h2 className="item-title mb-4">{title}</h2>{children}</section>

/** Runs one action at a time and shows its problem next to it. */
function useAction(reload) {
  const [state, setState] = useState({})
  const run = async (work) => {
    setState({ busy: true })
    try { await work(); setState({}); await reload() } catch (e) { setState({ problem: Object.values(e.fields ?? {}).map(explain)[0] ?? e.message }) }
  }
  return [run, state.busy, state.problem && <p role="alert" className="my-3 font-medium text-brick">{state.problem}</p>]
}

function Options({ product, reload }) {
  const ask = useAsk()
  const [open, setOpen] = useState(null)
  const [run, busy, problem] = useAction(reload)
  // An old price is a claim to customers, so it needs a clear yes.
  const check = async (changed) => !changed.compare_at_price
    || ask({ title: 'Was this price really charged before?', text: `The site will show ${rupees(changed.compare_at_price)} crossed out. Showing an old price that customers never paid is misleading, and can be against the law.`, action: 'Yes, it was charged' })
  const remove = async (v) => {
    if (await ask({ title: `Delete "${v.label.en}"?`, text: 'This cannot be undone. To hide it for a while, open it and untick "Shown on the site".', action: 'Delete', danger: true })) run(() => api.delete(`/variants/${v.id}`))
  }
  return (
    <Part title="Options and prices">
      {problem}
      {product.variants.length === 0 && open !== 'new' && <Empty>No options yet. A product needs at least one, such as "Pack of 12".</Empty>}
      <ul>{product.variants.map((v) => (
        <li key={v.id} className="border-b border-outline/40 bg-white p-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <b className="min-w-36">{v.label.en}</b><span className="tabular-nums">{v.price == null ? 'Ask for price' : rupees(v.price)}</span>
            <span className="text-stone">{availability[v.availability]}</span>{!v.is_active && <Tag>Hidden</Tag>}
            <span className="ml-auto flex gap-5">
              <button type="button" className="text-link tap" aria-expanded={open === v.id} aria-label={`${open === v.id ? 'Close' : 'Change'} ${v.label.en}`} onClick={() => setOpen(open === v.id ? null : v.id)}>{open === v.id ? 'Close' : 'Change'}</button>
              <button type="button" className="text-link tap" disabled={busy} aria-label={`Delete ${v.label.en}`} onClick={() => remove(v)}>Delete</button>
            </span>
          </div>
          {open === v.id && <div className="mt-4"><RecordForm fields={optionFields} saved={v} check={check} onReload={reload} action="Save option"
            onSave={async (body) => { await api.patch(`/variants/${v.id}`, { ...body, updated_at: v.updated_at }); await reload() }} /></div>}
        </li>
      ))}</ul>
      {open === 'new' ? <div className="mt-4 bg-white p-4"><RecordForm fields={optionFields} saved={null} check={check} action="Add option"
        onSave={async (body) => { await api.post(`/products/${product.id}/variants`, { ...body, sort_order: Math.max(0, ...product.variants.map((v) => v.sort_order)) + 10 }); setOpen(null); await reload() }}>
        <button type="button" className="text-link tap" onClick={() => setOpen(null)}>Cancel</button></RecordForm></div>
        : <button type="button" className="button-quiet mt-4" onClick={() => setOpen('new')}>Add an option</button>}
    </Part>
  )
}

function Photos({ product, reload }) {
  const ask = useAsk()
  const [run, busy, problem] = useAction(reload)
  const [open, setOpen] = useState(null)
  const add = async (sent) => {
    await api.post(`/products/${product.id}/images`, { public_id: sent.public_id, alt_text: { en: product.name.en, ...(product.name.mr && { mr: product.name.mr }) }, sort_order: Math.max(0, ...product.images.map((i) => i.sort_order)) + 10 })
    await reload()
  }
  const remove = async (x) => { if (await ask({ title: 'Delete this photo?', text: 'This cannot be undone.', action: 'Delete', danger: true })) run(() => api.delete(`/product-images/${x.id}`)) }
  return (
    <Part title="Photos">
      <p className="mb-4 text-stone">Up to 8. The main photo is the one shown in lists. After adding a photo, write what it shows.</p>
      {problem}
      <ul className="mb-4">{product.images.map((x, i) => (
        <li key={x.id} className="border-b border-outline/40 bg-white p-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Thumb image={x} />
            <span className="min-w-0 flex-1">{x.alt_text.en}{x.is_stand_in && <span className="block text-sm text-earth-dark">Temporary photo</span>}</span>
            {x.is_primary ? <Tag>Main photo</Tag> : <button type="button" className="text-link tap" disabled={busy} onClick={() => run(() => api.patch(`/product-images/${x.id}`, { updated_at: x.updated_at, is_primary: true }))}>Make main</button>}
            <button type="button" className="text-link tap" aria-expanded={open === x.id} aria-label={`${open === x.id ? 'Close' : 'Describe'} photo ${i + 1}`} onClick={() => setOpen(open === x.id ? null : x.id)}>{open === x.id ? 'Close' : 'Describe'}</button>
            <button type="button" className="text-link tap" disabled={busy} aria-label={`Delete photo ${i + 1}`} onClick={() => remove(x)}>Delete</button>
          </div>
          {open === x.id && <div className="mt-4"><RecordForm fields={photoFields} saved={x} onReload={reload} action="Save photo details"
            onSave={async (body) => { await api.patch(`/product-images/${x.id}`, { ...body, updated_at: x.updated_at }); await reload() }} /></div>}
        </li>
      ))}</ul>
      {product.images.length < 8 && <UploadButton kind="products" many label="Add photos" onDone={add} />}
    </Part>
  )
}

export default function Product() {
  const [params] = useSearchParams()
  const id = params.get('id')
  const navigate = useNavigate()
  const ask = useAsk()
  const [run, busy, problem] = useAction(() => {})
  const from = useLoad(async () => {
    const [product, categories] = await Promise.all([id ? api.get(`/products/${id}`) : null, api.get('/categories')])
    return { product, options: { categories: Object.fromEntries(categories.map((c) => [c.id, c.name.en])) } }
  }, id ?? 'new')
  const save = async (body) => {
    if (!id) {
      const made = await api.post('/products', body)
      navigate(`/admin/product?id=${made.id}`, { replace: true })
      return
    }
    from.set({ ...from.data, product: await api.patch(`/products/${id}`, { ...body, updated_at: from.data.product.updated_at }) })
  }
  const archive = async () => {
    if (await ask({ title: 'Archive this product?', text: 'It leaves the website at the next publish. You can bring it back by changing its status.', action: 'Archive' })) {
      run(async () => { await api.delete(`/products/${id}`); navigate('/admin/products') })
    }
  }
  return (
    <Screen title={from.data?.product?.name.en ?? (id ? 'Product' : 'New product')} back={['/admin/products', 'products']} note={id ? null : 'Save the name and category first. Then add options, prices and photos.'}>
      <Loaded from={from}>{({ product, options }) => {
        const shown = product && { ...product, variants: product.variants.filter((v) => v.is_active), images: [...product.images].sort((a, b) => b.is_primary - a.is_primary) }
        return <>
          <RecordForm key={id ?? 'new'} fields={productFields} saved={product} options={options} onSave={save} onReload={from.reload} action={product ? 'Save' : 'Save as draft'}>
            {product && product.status !== 'archived' && <button type="button" className="text-link tap" disabled={busy} onClick={archive}>Archive</button>}
          </RecordForm>
          {problem}
          {product && <>
            <Options product={product} reload={from.reload} />
            <Photos product={product} reload={from.reload} />
            {shown.variants.length > 0 && shown.images.length > 0 && <Part title="How it looks in the product list">
              <div inert className="max-w-xs bg-cream"><ProductCard product={shown} /></div>
            </Part>}
          </>}
        </>
      }}</Loaded>
    </Screen>
  )
}
