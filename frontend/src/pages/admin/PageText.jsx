import { NavLink, useSearchParams } from 'react-router'
import { Loaded, Screen } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { pageSections } from '../../config/admin.js'
import { useSession } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'

const shown = { name: 'is_active', label: 'Shown on the page', type: 'check', start: true }
const cache = new Map() // the same list object each time, so typing is not reset
const formOf = (page, key, fields) => cache.get(`${page}/${key}`) ?? cache.set(`${page}/${key}`, [{ name: 'content', type: 'group', fields }, shown]).get(`${page}/${key}`)

export default function PageText() {
  const [params] = useSearchParams()
  const { isOwner } = useSession()
  const page = pageSections[params.get('page')] ? params.get('page') : 'home'
  const { label, owner, sections } = pageSections[page]
  const from = useLoad(async () => Object.fromEntries((await api.get(`/pages/${page}`)).map((s) => [s.section_key, s])), page)
  const locked = owner && !isOwner
  return (
    <Screen title={`Page text: ${label}`} note={locked ? 'Only an owner can change this page.' : 'Each part is saved on its own. The layout stays the same.'}>
      <nav aria-label="Pages" className="mb-8 flex flex-wrap gap-x-5 border-b border-outline/50">
        {Object.entries(pageSections).map(([key, p]) => <NavLink key={key} to={`/admin/pages?page=${key}`} aria-current={key === page ? 'page' : undefined} className={`tap border-b-2 ${key === page ? 'border-forest font-bold' : 'border-transparent'}`}>{p.label}</NavLink>)}
      </nav>
      <Loaded from={from}>{(saved) => Object.entries(sections).map(([key, [title, fields]]) => (
        <section key={`${page}/${key}`} aria-label={title} className="mb-6 bg-white p-5">
          <h2 className="item-title mb-4">{title}{!saved[key] && <span className="ml-3 text-sm font-medium text-earth-dark">Not written yet</span>}</h2>
          <RecordForm fields={formOf(page, key, fields)} saved={saved[key] ?? null} readOnly={locked} onReload={from.reload} action={`Save ${title.toLowerCase()}`}
            onSave={async (body) => {
              const old = saved[key]
              const made = await api.put(`/pages/${page}/${key}`, { content: old?.content, is_active: old?.is_active, ...body, updated_at: old?.updated_at ?? null })
              from.set({ ...saved, [key]: made })
            }} />
        </section>
      ))}</Loaded>
    </Screen>
  )
}
