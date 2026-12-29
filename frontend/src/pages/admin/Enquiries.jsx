import { useState } from 'react'
import { useSearchParams } from 'react-router'
import EnquiryList from '../../components/admin/EnquiryList.jsx'
import { Empty, Loaded, Pager, Screen } from '../../components/admin/Parts.jsx'
import { enquiryStatus, enquiryTypeNames } from '../../config/admin.js'
import { useSession } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'

export default function Enquiries() {
  const [params, setParams] = useSearchParams()
  const { isOwner } = useSession()
  const [problem, setProblem] = useState('')
  const chosen = Object.fromEntries(['type', 'status', 'from', 'to', 'q'].map((k) => [k, params.get(k)]).filter(([, v]) => v))
  const page = Number(params.get('page')) || 1
  const from = useLoad(() => api.get('/enquiries', { params: { ...chosen, page } }), params.toString())
  const set = (name, value) => setParams((old) => {
    const next = new URLSearchParams(old)
    if (name !== 'page') next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    return next
  }, { replace: true })
  async function download() {
    setProblem('')
    try {
      const csv = await api.get('/enquiries/export.csv', { params: chosen, responseType: 'blob' })
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(csv), download: 'enquiries.csv' })
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    } catch { setProblem('The list could not be downloaded. Please try again.') }
  }
  const choice = (name, label, options) => (
    <label className="font-medium">{label}
      <select className="field mt-1" value={chosen[name] ?? ''} onChange={(e) => set(name, e.target.value)}>
        <option value="">All</option>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
  )
  return (
    <Screen title="Enquiries" actions={isOwner && <button type="button" className="button-quiet" onClick={download}>Download this list</button>}>
      {problem && <p role="alert" className="mb-4 font-medium text-brick">{problem}</p>}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <form className="col-span-2 lg:col-span-1" onSubmit={(e) => { e.preventDefault(); set('q', new FormData(e.target).get('q').trim()) }}>
          <label className="font-medium">Name, phone or number
            <input key={chosen.q ?? ''} name="q" type="search" enterKeyHint="search" className="field mt-1" defaultValue={chosen.q ?? ''} onBlur={(e) => e.target.value.trim() !== (chosen.q ?? '') && set('q', e.target.value.trim())} /></label>
        </form>
        {choice('status', 'Status', enquiryStatus)}
        {choice('type', 'About', enquiryTypeNames)}
        <label className="font-medium">From<input type="date" className="field mt-1" value={chosen.from ?? ''} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="font-medium">To<input type="date" className="field mt-1" value={chosen.to ?? ''} onChange={(e) => set('to', e.target.value)} /></label>
      </div>
      <Loaded from={from}>{(d) => (d.items.length ? <>
        <EnquiryList rows={d.items} />
        <Pager page={page} size={d.page_size} total={d.total} onPage={(n) => set('page', String(n))} />
      </> : <Empty>{Object.keys(chosen).length ? 'No enquiries match these choices.' : 'No enquiries yet.'}</Empty>)}</Loaded>
    </Screen>
  )
}
