import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Thumb, UploadButton } from '../../components/admin/Fields.jsx'
import MoveButtons from '../../components/admin/MoveButtons.jsx'
import { Empty, Loaded, NoMarathi, Screen, Tag } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { galleryFields } from '../../config/admin.js'
import { useAsk } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { useMove } from '../../hooks/useMove.js'
import { api, getAll } from '../../services/admin.js'

export default function Gallery() {
  const ask = useAsk()
  const [params, setParams] = useSearchParams()
  const group = params.get('group') ?? ''
  const [open, setOpen] = useState(null)
  const [problem, setProblem] = useState('')
  const from = useLoad(async () => {
    const [photos, groups] = await Promise.all([getAll('/gallery'), api.get('/gallery-categories')])
    return { photos, groups }
  })
  const mover = useMove('/gallery', from.reload)
  const remove = async (x) => {
    if (!(await ask({ title: 'Delete this photo?', text: 'This cannot be undone.', action: 'Delete', danger: true }))) return
    try { await api.delete(`/gallery/${x.id}`); await from.reload() } catch (e) { setProblem(e.message) }
  }
  return (
    <Screen title="Gallery" actions={<Link className="button-quiet" to="/admin/gallery-categories">Change groups</Link>}>
      <Loaded from={from}>{({ photos, groups }) => {
        const chosen = groups.find((g) => g.slug === group)
        const rows = chosen ? photos.filter((x) => x.category_id === chosen.id) : photos
        const add = async (sent, file) => {
          const words = { en: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 200) || 'Farm photo' }
          // Hidden until someone has written what it shows.
          const made = await api.post('/gallery', { category_id: chosen.id, public_id: sent.public_id, alt_text: words, is_active: false, sort_order: Math.max(0, ...photos.map((x) => x.sort_order)) + 10 })
          await from.reload()
          setOpen(made.id)
        }
        return <>
          <div className="mb-6 flex flex-wrap items-end gap-4">
            <label className="font-medium">Group<select className="field mt-1" value={group} onChange={(e) => setParams(e.target.value ? { group: e.target.value } : {}, { replace: true })}>
              <option value="">All photos</option>{groups.map((g) => <option key={g.id} value={g.slug}>{g.name.en}</option>)}</select></label>
            {chosen ? <UploadButton kind="gallery" many label="Add photos" onDone={add} /> : <p className="pb-2 text-stone">Choose a group to add photos to it.</p>}
          </div>
          {chosen && <p className="mb-4 text-stone">New photos stay hidden until you write their description and tick &quot;Shown on the site&quot;.</p>}
          {(problem || mover.problem) && <p role="alert" className="mb-3 font-medium text-brick">{problem || mover.problem}</p>}
          {rows.length ? <ul className="border-t border-outline/40">{rows.map((x, i) => (
            <li key={x.id} className="border-b border-outline/40 bg-white p-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Thumb image={x} className="h-20 w-28" />
                <div className="min-w-40 flex-1"><b>{x.caption?.en ?? x.alt_text.en}</b> <NoMarathi of={x.caption ?? x.alt_text} /><p className="text-stone">{x.category.name.en}{x.is_stand_in && ', temporary photo'}</p></div>
                <Tag>{x.is_active ? 'Shown' : 'Hidden'}</Tag>
                <div className="flex flex-wrap gap-x-4">
                  <MoveButtons rows={rows.length === photos.length ? rows : []} index={i} name={x.alt_text.en} mover={mover} />
                  <button type="button" className="text-link tap" aria-expanded={open === x.id} aria-label={`${open === x.id ? 'Close' : 'Change'}: ${x.alt_text.en}`} onClick={() => setOpen(open === x.id ? null : x.id)}>{open === x.id ? 'Close' : 'Change'}</button>
                  <button type="button" className="text-link tap" aria-label={`Delete: ${x.alt_text.en}`} onClick={() => remove(x)}>Delete</button>
                </div>
              </div>
              {open === x.id && <div className="mt-4"><RecordForm fields={galleryFields} saved={x} onReload={from.reload} options={{ 'gallery-categories': Object.fromEntries(groups.map((g) => [g.id, g.name.en])) }}
                onSave={async (body) => { await api.patch(`/gallery/${x.id}`, { ...body, updated_at: x.updated_at }); await from.reload() }} /></div>}
            </li>
          ))}</ul> : <Empty>No photos here yet.</Empty>}
        </>
      }}</Loaded>
    </Screen>
  )
}
