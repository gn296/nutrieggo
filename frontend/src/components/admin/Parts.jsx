import { Link } from 'react-router'
import { missingMarathi, statusName } from '../../utils/adminForm.js'

export function Screen({ title, back, actions, note, children }) {
  return (
    <>
      <title>{`${title} | Dashboard`}</title>
      {back && <Link className="text-link tap" to={back[0]}>Back to {back[1]}</Link>}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="text-2xl leading-tight font-bold">{title}</h1>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      {note && <p className="mb-6 max-w-prose text-stone">{note}</p>}
      {children}
    </>
  )
}

/** Shows waiting or a problem until the data is there. */
export function Loaded({ from, children }) {
  if (from.error) {
    return (
      <div role="alert" className="border-l-4 border-brick bg-white p-5">
        <p>{from.error.message}</p>
        <button type="button" className="text-link tap" onClick={from.reload}>Try again</button>
      </div>
    )
  }
  if (from.data === null) return <p role="status" className="py-8 text-stone">Loading</p>
  return children(from.data)
}

const tones = { Active: 'text-leaf-dark', Published: 'text-leaf-dark', Shown: 'text-leaf-dark', New: 'text-brick', Spam: 'text-stone', Archived: 'text-stone', Hidden: 'text-stone', Closed: 'text-stone' }
export const Tag = ({ children }) => <span className={`font-semibold whitespace-nowrap ${tones[children] ?? 'text-earth-dark'}`}>{children}</span>
export const StatusTag = ({ item }) => <Tag>{statusName(item)}</Tag>
export const NoMarathi = ({ of }) => (missingMarathi(of) ? <span className="text-sm text-earth-dark">Marathi missing</span> : null)

export function Pager({ page, size, total, onPage }) {
  const last = Math.max(1, Math.ceil(total / size))
  if (last === 1) return null
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-4">
      <button type="button" className="button-quiet" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {last}</span>
      <button type="button" className="button-quiet" disabled={page >= last} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  )
}
export const Empty = ({ children }) => <p className="border border-dashed border-outline bg-white px-5 py-8 text-center text-stone">{children}</p>
