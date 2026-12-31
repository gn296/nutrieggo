import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import PublishBar from '../components/admin/PublishBar.jsx'
import { adminMenu } from '../config/adminMenu.js'
import { AskProvider, SessionProvider, useSession } from '../context/AdminContext.jsx'
import { useUnsavedGuard } from '../hooks/useUnsaved.js'
import { logOut } from '../services/firebase.js'

export const meta = () => [{ title: 'Dashboard | Nutrieggo' }, { name: 'robots', content: 'noindex' }]

const link = ({ isActive }) => `flex min-h-10 items-center rounded-sm px-3 ${isActive ? 'bg-peacock-deep font-bold text-white' : 'text-shell hover:bg-peacock-deep'}`
const tab = ({ isActive }) => `flex min-h-14 flex-1 items-center justify-center text-sm ${isActive ? 'font-bold text-white underline decoration-2 underline-offset-8' : 'text-shell'}`
const Message = ({ children }) => <main className="mx-auto max-w-md px-5 py-24 text-center text-lg" role="status">{children}</main>

function Frame() {
  const { status, me, isOwner, message, retry } = useSession()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const atLogin = pathname.replace(/\/$/, '') === '/admin/login'
  useUnsavedGuard()
  useEffect(() => {
    if (['out', 'refused', 'unset'].includes(status) && !atLogin) navigate(`/admin/login?next=${encodeURIComponent(pathname + search)}`, { replace: true })
    if (status === 'in' && atLogin) {
      const next = new URLSearchParams(search).get('next') ?? ''
      navigate(/^\/admin(\/(?!login)|\?|$)/.test(next) ? next : '/admin', { replace: true })
    }
  }, [status, atLogin, pathname, search, navigate])

  if (atLogin && status !== 'in') return <Outlet />
  if (status === 'slow') return <Message>Starting the server. This can take up to a minute.</Message>
  if (status === 'offline') return <Message>{message}<br /><button type="button" className="button mt-6" onClick={retry}>Try again</button></Message>
  if (status !== 'in' || atLogin) return <Message>Opening the dashboard</Message>
  const groups = adminMenu.map(([name, items]) => [name, items.filter((x) => !x.owner || isOwner)]).filter(([, items]) => items.length)
  return (
    <div className="min-h-dvh bg-shell lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#main" className="button sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">Skip to content</a>
      <div className="on-dark hidden bg-peacock lg:block">
        <nav aria-label="Dashboard" className="sticky top-0 flex max-h-dvh min-h-dvh flex-col overflow-y-auto p-4 text-shell">
          <p className="mb-5 px-3 pt-2 font-display text-lg leading-tight font-semibold">Nutrieggo</p>
          {groups.map(([name, items]) => (
            <div key={name} className="mb-4">
              {name && <p className="px-3 pb-1 text-sm opacity-80">{name}</p>}
              <ul>{items.map((x) => <li key={x.to}><NavLink end={x.to === '/admin'} className={link} to={x.to}>{x.label}</NavLink></li>)}</ul>
            </div>
          ))}
          <div className="mt-auto px-3 pt-4 text-sm">
            <NavLink className="block underline" to="/admin/more">{me.display_name}</NavLink>
            <button type="button" className="tap underline" onClick={logOut}>Log out</button>
          </div>
        </nav>
      </div>
      <div className="min-w-0 pb-24 lg:pb-10">
        <PublishBar />
        <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 outline-none sm:px-8 lg:py-8"><Outlet /></main>
      </div>
      <nav aria-label="Main screens" className="on-dark fixed inset-x-0 bottom-0 z-30 flex bg-peacock pb-[env(safe-area-inset-bottom)] lg:hidden">
        {[['/admin', 'Overview'], ['/admin/enquiries', 'Enquiries'], ['/admin/products', 'Products'], ['/admin/more', 'More']].map(([to, label]) => <NavLink key={to} end={to === '/admin'} className={tab} to={to}>{label}</NavLink>)}
      </nav>
    </div>
  )
}

export default function AdminLayout() {
  return <SessionProvider><AskProvider><Frame /></AskProvider></SessionProvider>
}
