import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Loaded, Screen } from '../../components/admin/Parts.jsx'
import { enquiryStatus, enquiryTypeNames } from '../../config/admin.js'
import { useAsk, useSession } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { useUnsaved } from '../../hooks/useUnsaved.js'
import { api } from '../../services/admin.js'
import { nameOf, when } from '../../utils/adminForm.js'
import { whatsappLink } from '../../utils/whatsapp.js'

function Details({ enquiry: x, set, reload }) {
  const { me, isOwner } = useSession()
  const ask = useAsk()
  const navigate = useNavigate()
  const [note, setNote] = useState('')
  const [state, setState] = useState({})
  useUnsaved(Boolean(note.trim()))
  const run = async (work) => {
    setState({ busy: true })
    try { await work(); setState({}) } catch (error) { setState({ error }) }
  }
  const change = (part) => run(async () => set(await api.patch(`/enquiries/${x.id}`, { updated_at: x.updated_at, ...part })))
  const addNote = (e) => { e.preventDefault(); if (note.trim()) run(async () => { set(await api.post(`/enquiries/${x.id}/notes`, { body: note })); setNote('') }) }
  const erase = async () => {
    if (await ask({ title: 'Erase this enquiry for good?', text: 'The name, phone number, message and notes are deleted. This cannot be undone.', action: 'Erase', danger: true })) {
      run(async () => { await api.delete(`/enquiries/${x.id}`); navigate('/admin/enquiries', { replace: true }) })
    }
  }
  const greeting = x.language === 'mr' ? `नमस्कार ${x.name}, आपल्या चौकशीबद्दल (${x.reference}) न्यूट्री-एगकडून संपर्क करत आहोत.` : `Hello ${x.name}, this is Nutri-Egg about your enquiry ${x.reference}.`
  const facts = [
    ['Phone', x.phone], ['Email', x.email && <a className="underline" href={`mailto:${x.email}`}>{x.email}</a>], ['Town', x.city], ['About', enquiryTypeNames[x.type]],
    ['Product or service', nameOf((x.product ?? x.service)?.name)], ['Website language', x.language === 'mr' ? 'Marathi' : 'English'], ['Received', when(x.created_at)],
    ['Email notice', x.email_sent_at ? 'Sent' : 'Not sent'],
  ].filter(([, v]) => v)
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      <div>
        {x.phone && <div className="mb-6 flex gap-3">
          <a className="button" href={`tel:${x.phone}`}>Call</a>
          <a className="button-quiet" href={whatsappLink(x.phone, greeting)} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>}
        <h2 className="mb-1 font-bold">Message</h2>
        <p lang={x.language} className="border-l-4 border-leaf bg-white p-4 break-words whitespace-pre-line">{x.message}</p>
        <h2 className="mt-8 mb-2 font-bold">Notes</h2>
        <ul className="mb-4">{x.notes.map((n) => <li key={n.id} className="border-t border-outline/40 py-2"><p className="break-words whitespace-pre-line">{n.body}</p><p className="text-sm text-stone">{n.admin.display_name}, {when(n.created_at)}</p></li>)}</ul>
        <form onSubmit={addNote}>
          <label className="font-medium">New note<textarea className="field mt-1" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Wants 200 chicks in February" /></label>
          <button type="submit" className="button-quiet mt-2" disabled={state.busy || !note.trim()}>Add note</button>
        </form>
      </div>
      <div>
        <label className="block font-bold">Status
          <select className="field mt-1" value={x.status} disabled={state.busy} onChange={(e) => change({ status: e.target.value })}>{Object.entries(enquiryStatus).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <p className="mt-4">{x.assignee ? <>Handled by <b>{x.assignee.display_name}</b></> : 'Nobody has taken this yet'}</p>
        <button type="button" className="text-link tap" disabled={state.busy} onClick={() => change({ assigned_to: x.assignee?.id === me.id ? null : me.id })}>{x.assignee?.id === me.id ? 'Give it back' : 'I will handle it'}</button>
        {state.error && <div role="alert" className="mt-2 font-medium text-brick">{state.error.message}{state.error.code === 'conflict' && <button type="button" className="text-link tap" onClick={() => { setState({}); reload() }}>Load the newest version</button>}</div>}
        <dl className="mt-6">{facts.map(([k, v]) => <div key={k} className="border-t border-outline/40 py-2"><dt className="text-sm text-stone">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
        {isOwner && <button type="button" className="tap mt-4 font-semibold text-brick underline" onClick={erase}>Erase this enquiry</button>}
      </div>
    </div>
  )
}

export default function Enquiry() {
  const [params] = useSearchParams()
  const id = params.get('id')
  const from = useLoad(() => api.get(`/enquiries/${id}`), id)
  return (
    <Screen title={from.data ? `${from.data.name}, ${from.data.reference}` : 'Enquiry'} back={['/admin/enquiries', 'enquiries']}>
      <Loaded from={from}>{(x) => <Details enquiry={x} set={from.set} reload={from.reload} />}</Loaded>
    </Screen>
  )
}
