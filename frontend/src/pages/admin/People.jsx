import { useState } from 'react'
import { Loaded, Screen, Tag } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { useAsk, useSession } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'
import { sendPasswordLink } from '../../services/firebase.js'
import { when } from '../../utils/adminForm.js'

const fields = [
  { name: 'display_name', label: 'Name', type: 'text' }, { name: 'email', label: 'Email', type: 'text' },
  { name: 'role', label: 'May do', type: 'select', required: true, start: 'editor', options: { editor: 'Editor: products, enquiries and page text', owner: 'Owner: everything, including settings and people' } },
]

export default function People() {
  const { me } = useSession()
  const ask = useAsk()
  const from = useLoad(() => api.get('/admins'))
  const [adding, setAdding] = useState(false)
  const [state, setState] = useState({})
  const link = async (email) => {
    try { await sendPasswordLink(email); setState({ note: `A link to set a password was sent to ${email}.` }) } catch { setState({ problem: `The person is on the list, but the password email to ${email} was not sent. Use "Send password link" to try again.` }) }
  }
  const change = async (person, part, question) => {
    if (question && !(await ask(question))) return
    try { await api.patch(`/admins/${person.id}`, { updated_at: person.updated_at, ...part }); setState({ note: 'Saved.' }) } catch (e) { setState({ problem: e.message }) }
    await from.reload()
  }
  return (
    <Screen title="People" actions={!adding && <button type="button" className="button !min-h-11" onClick={() => setAdding(true)}>Add a person</button>}>
      <p role="status" className="font-medium">{state.note}</p>
      {state.problem && <p role="alert" className="font-medium text-brick">{state.problem}</p>}
      {adding && <section aria-label="New person" className="my-6 bg-white p-5">
        <RecordForm fields={fields} saved={null} action="Add this person" onSave={async (body) => { await api.post('/admins', body); setAdding(false); await from.reload(); await link(body.email) }}>
          <button type="button" className="text-link tap" onClick={() => setAdding(false)}>Cancel</button></RecordForm>
      </section>}
      <Loaded from={from}>{(people) => <ul className="mt-4 border-t border-outline/40">{people.map((x) => (
        <li key={x.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-outline/40 bg-white p-4">
          <div className="min-w-48 flex-1"><b>{x.display_name}</b>{x.id === me.id && ' (you)'}<p className="break-all text-stone">{x.email}</p><p className="text-sm text-stone">{x.last_login_at ? `Last here ${when(x.last_login_at)}` : 'Has not logged in yet'}</p></div>
          {x.is_active ? <>
            <label className="font-medium"><span className="sr-only">Role of {x.display_name}</span>
              <select className="field" value={x.role} onChange={(e) => change(x, { role: e.target.value }, e.target.value === 'owner' && { title: `Make ${x.display_name} an owner?`, text: 'Owners can change settings, add and remove people, and erase enquiries.', action: 'Make owner' })}><option value="editor">Editor</option><option value="owner">Owner</option></select></label>
            <button type="button" className="text-link tap" onClick={() => link(x.email)}>Send password link</button>
            <button type="button" className="text-link tap" onClick={() => change(x, { is_active: false }, { title: `Remove access for ${x.display_name}?`, text: 'They are logged out at once. You can give access back later.', action: 'Remove access', danger: true })}>Remove access</button>
          </> : <><Tag>No access</Tag><button type="button" className="text-link tap" onClick={() => change(x, { is_active: true })}>Give access back</button></>}
        </li>
      ))}</ul>}</Loaded>
    </Screen>
  )
}
