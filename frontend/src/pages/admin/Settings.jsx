import { Loaded, Screen } from '../../components/admin/Parts.jsx'
import RecordForm from '../../components/admin/RecordForm.jsx'
import { settingForms } from '../../config/admin.js'
import { useAsk } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'
import { whatsappLink } from '../../utils/whatsapp.js'

export default function Settings() {
  const ask = useAsk()
  const from = useLoad(async () => Object.fromEntries((await api.get('/settings')).map((s) => [s.key, s])))
  const checks = {
    whatsapp: async ({ value }) => {
      if (value) window.open(whatsappLink(value.replace(/^\D*(?=\d{10}$)/, '91'), 'Test from the Nutri-Egg dashboard'), '_blank', 'noopener')
      return ask({ title: 'Did the right WhatsApp chat open?', text: `A test chat with ${value} opened in a new tab. If the number is wrong, every order from the website is lost.`, action: 'Yes, save this number', cancel: 'No, go back' })
    },
    content_status: async ({ value }) => value.temporary || ask({ title: 'Is everything on the site real now?', text: 'Photos, prices, services and contact details must all be the farm’s own. The website may go live after this.', action: 'Yes, all of it is real' }),
  }
  return (
    <Screen title="Settings" note="Each part is saved on its own, and reaches the website when you publish.">
      <Loaded from={from}>{(saved) => Object.entries(settingForms).map(([key, [title, fields]]) => (
        <section key={key} aria-label={title} className="mb-6 bg-white p-5">
          <h2 className="item-title mb-4">{title}</h2>
          <RecordForm fields={fields} saved={saved[key] ?? null} check={checks[key]} onReload={from.reload} action={`Save ${title.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`}
            onSave={async (body) => from.set({ ...saved, [key]: await api.put(`/settings/${key}`, { value: null, ...body, updated_at: saved[key]?.updated_at ?? null }) })} />
        </section>
      ))}</Loaded>
    </Screen>
  )
}
