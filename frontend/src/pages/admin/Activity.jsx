import { useSearchParams } from 'react-router'
import { Empty, Loaded, Pager, Screen } from '../../components/admin/Parts.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'
import { describe, when } from '../../utils/adminForm.js'

export default function Activity() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const from = useLoad(() => api.get('/audit-log', { params: { page } }), String(page))
  return (
    <Screen title="Activity" note="Who changed what, newest first. Customer details are never copied here.">
      <Loaded from={from}>{(d) => (d.items.length ? <>
        <ul className="border-t border-outline/40">{d.items.map((x) => (
          <li key={x.id} className="border-b border-outline/40 bg-white px-4 py-2.5"><p>{describe(x)}</p><p className="text-sm text-stone">{when(x.created_at)}{x.changed_fields.length > 0 && `: ${x.changed_fields.join(', ').replaceAll('_', ' ')}`}</p></li>
        ))}</ul>
        <Pager page={page} size={d.page_size} total={d.total} onPage={(n) => setParams({ page: n })} />
      </> : <Empty>Nothing has been changed yet.</Empty>)}</Loaded>
    </Screen>
  )
}
