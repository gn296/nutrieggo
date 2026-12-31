import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import MoveButtons from '../../components/admin/MoveButtons.jsx'
import { Empty, Loaded, NoMarathi, Screen, StatusTag } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { records } from '../../config/admin.js'
import { useAsk } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { useMove } from '../../hooks/useMove.js'
import { api, getAll } from '../../services/admin.js'
import { explain, nameOf } from '../../utils/adminForm.js'

/** The list and the form for services, questions, guides, customer words, branches, categories and gallery groups. */
export default function Records() {
  const kind = useLocation().pathname.split('/')[2]
  const { title, one, titleField = 'name', fields, sorts, archives, note, removeText } = records[kind]
  const [params] = useSearchParams()
  const id = params.get('id')
  const navigate = useNavigate()
  const ask = useAsk()
  const [problem, setProblem] = useState('')
  const from = useLoad(() => getAll(`/${kind}`), kind)
  const mover = useMove(`/${kind}`, from.reload)
  const home = `/admin/${kind}`

  if (!id) {
    return (
      <Screen title={title} note={note} back={kind === 'gallery-categories' ? ['/admin/gallery', 'gallery'] : null} actions={<Link className="button !min-h-11" to={`${home}?id=new`}>Add a {one}</Link>}>
        {mover.problem && <p role="alert" className="mb-3 font-medium text-brick">{mover.problem}</p>}
        <Loaded from={from}>{(rows) => (rows.length ? <ul className="border-t border-outline/40">{rows.map((x, i) => (
          <li key={x.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-outline/40 bg-white px-4 py-3 hover:bg-mist">
            <div className="min-w-40 flex-1"><Link className="font-bold after:absolute after:inset-0" to={`${home}?id=${x.id}`}>{nameOf(x[titleField])}</Link> <NoMarathi of={x[titleField]} /></div>
            {sorts && <MoveButtons rows={rows} index={i} name={nameOf(x[titleField])} mover={mover} />}
            {(x.status || x.is_active !== undefined) && <StatusTag item={x} />}
          </li>
        ))}</ul> : <Empty>Nothing here yet.</Empty>)}</Loaded>
      </Screen>
    )
  }
  return (
    <Loaded from={from}>{(rows) => {
      const saved = rows.find((x) => x.id === id) ?? null
      if (!saved && id !== 'new') return <Screen title="Not found" back={[home, title.toLowerCase()]}><Empty>This {one} no longer exists.</Empty></Screen>
      const save = async (body) => {
        if (saved) {
          await api.patch(`/${kind}/${id}`, { ...body, updated_at: saved.updated_at })
          await from.reload()
        } else {
          const made = await api.post(`/${kind}`, sorts ? { ...body, sort_order: Math.max(0, ...rows.map((x) => x.sort_order)) + 10 } : body)
          await from.reload()
          navigate(`${home}?id=${made.id}`, { replace: true })
        }
      }
      const remove = async () => {
        const yes = await ask(archives
          ? { title: `Archive this ${one}?`, text: 'It leaves the website at the next publish. You can bring it back by changing its status.', action: 'Archive' }
          : { title: `Delete this ${one}?`, text: `This cannot be undone. ${removeText ?? ''}`, action: 'Delete', danger: true })
        if (!yes) return
        try { await api.delete(`/${kind}/${id}`); await from.reload(); navigate(home) } catch (e) { setProblem(e.code === 'conflict' ? removeText ?? e.message : Object.values(e.fields)[0] ? explain(Object.values(e.fields)[0]) : e.message) }
      }
      return (
        <Screen title={saved ? nameOf(saved[titleField]) : `New ${one}`} back={[home, title.toLowerCase()]} note={note}>
          <RecordForm key={id} fields={fields} saved={saved} onSave={save} onReload={from.reload} action={saved ? 'Save' : archives ? 'Save as draft' : 'Save'}>
            {saved && saved.status !== 'archived' && <button type="button" className="text-link tap" onClick={remove}>{archives ? 'Archive' : 'Delete'}</button>}
          </RecordForm>
          {problem && <p role="alert" className="mt-3 font-medium text-brick">{problem}</p>}
        </Screen>
      )
    }}</Loaded>
  )
}
