import { Link } from 'react-router'
import { enquiryStatus, enquiryTypeNames } from '../../config/admin.js'
import { when } from '../../utils/adminForm.js'
import { Tag } from './Parts.jsx'

export default function EnquiryList({ rows, call }) {
  return (
    <ul className="border-t border-outline/40">
      {rows.map((x) => (
        <li key={x.id} className="relative grid grid-cols-[1fr_auto] gap-x-4 border-b border-outline/40 bg-white px-4 py-3 hover:bg-sand sm:grid-cols-[1fr_9rem_7rem_auto] sm:items-center">
          <div className="min-w-0">
            <Link className="font-bold after:absolute after:inset-0" to={`/admin/enquiry?id=${x.id}`}>{x.name}</Link>
            <p className="text-stone">{x.reference}, {when(x.created_at)}{x.city && `, ${x.city}`}</p>
            {x.status === 'new' && !x.email_sent_at && <p className="text-sm text-earth-dark">Email notice not sent</p>}
          </div>
          <p className="col-start-1 sm:col-start-auto">{enquiryTypeNames[x.type]}</p>
          <p className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto"><Tag>{enquiryStatus[x.status]}</Tag></p>
          {call && x.phone ? <a className="button-quiet relative z-10 col-start-2 row-start-2 sm:col-start-auto sm:row-start-auto" href={`tel:${x.phone}`} aria-label={`Call ${x.name}`}>Call</a> : <span className="hidden sm:block" />}
        </li>
      ))}
    </ul>
  )
}
