import { Link } from 'react-router'
import { Screen } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { adminMenu } from '../../config/adminMenu.js'
import { useSession } from '../../context/AdminContext.jsx'
import { api } from '../../services/admin.js'
import { logOut } from '../../services/firebase.js'

const fields = [{ name: 'display_name', label: 'Your name', type: 'text' }]

export default function More() {
  const { me, setMe, isOwner } = useSession()
  return (
    <Screen title="More">
      <nav aria-label="All screens" className="mb-8 grid gap-6 sm:grid-cols-2 lg:hidden">
        {adminMenu.slice(1).map(([name, items]) => {
          const open = items.filter((x) => !x.owner || isOwner)
          return open.length > 0 && <div key={name}><h2 className="item-title mb-1">{name}</h2><ul>{open.map((x) => <li key={x.to}><Link className="text-link tap" to={x.to}>{x.label}</Link></li>)}</ul></div>
        })}
      </nav>
      <section aria-label="Your account" className="max-w-md bg-white p-5">
        <h2 className="item-title mb-1">Your account</h2>
        <p className="mb-5 break-all text-stone">{me.email}, {me.role}</p>
        <RecordForm fields={fields} saved={me} onSave={async (body) => setMe(await api.patch('/me', body))} />
      </section>
      <button type="button" className="button-quiet mt-6" onClick={logOut}>Log out</button>
    </Screen>
  )
}
