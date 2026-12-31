import { Link } from 'react-router'
import EnquiryList from '../../components/admin/EnquiryList.jsx'
import { Empty, Loaded, Screen } from '../../components/admin/Parts.jsx'
import { useSession } from '../../context/AdminContext.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { api } from '../../services/admin.js'

const Count = ({ to, label, total, part, partLabel }) => (
  <Link to={to} className="group block border-t-2 border-peacock pt-3">
    <span className="font-medium group-hover:underline">{label}</span>
    <span className="block text-4xl leading-tight font-bold tabular-nums">{part}</span>
    <span className="text-stone">{partLabel}, {total} in total</span>
  </Link>
)

export default function Overview() {
  const from = useLoad(() => api.get('/dashboard'))
  const { me, isOwner } = useSession()
  return (
    <Screen title={`Hello, ${me.display_name}`}>
      <Loaded from={from}>{(d) => {
        const a = d.attention
        const n = (count, one, many) => `${count} ${count === 1 ? one : many}`
        const jobs = [
          a.products_without_photo && ['/admin/products', n(a.products_without_photo, 'product has no photo', 'products have no photo')],
          a.stand_in_photos && ['/admin/gallery', n(a.stand_in_photos, 'temporary photo is still in use', 'temporary photos are still in use')],
          a.missing_marathi && ['/admin/products', n(a.missing_marathi, 'item has no Marathi text', 'items have no Marathi text')],
          a.unsent_notices && ['/admin/enquiries?status=new', n(a.unsent_notices, 'new enquiry had no email notice', 'new enquiries had no email notice')],
          a.sample_content && [isOwner ? '/admin/settings' : null, 'The site is still marked as using sample content'],
        ].filter(Boolean)
        return (
          <div className="grid gap-10">
            <div className="grid grid-cols-2 gap-6">
              <Count to="/admin/enquiries" label="Enquiries" part={d.enquiries_new} partLabel="new" total={d.enquiries_total} />
              <Count to="/admin/products" label="Products" part={d.products_active} partLabel="on the site" total={d.products_total} />
            </div>
            <section aria-labelledby="latest">
              <h2 id="latest" className="item-title mb-3">Latest enquiries</h2>
              {d.latest_enquiries.length ? <EnquiryList rows={d.latest_enquiries} call /> : <Empty>No enquiries yet. They appear here when someone uses the form on the website.</Empty>}
            </section>
            {jobs.length > 0 && <section aria-labelledby="jobs">
              <h2 id="jobs" className="item-title mb-2">Needs attention</h2>
              <ul>{jobs.map(([to, text]) => <li key={text}>{to ? <Link className="text-link tap" to={to}>{text}</Link> : <span className="tap">{text}</span>}</li>)}</ul>
            </section>}
          </div>
        )
      }}</Loaded>
    </Screen>
  )
}
