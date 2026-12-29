import { useState } from 'react'
import Logo from '../../components/shared/Logo.jsx'
import { useSession } from '../../context/AdminContext.jsx'
import { logIn, sendPasswordLink } from '../../services/firebase.js'

const reasons = {
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, or set a new password.',
  'auth/network-request-failed': 'No connection. Check the internet and try again.',
}

export default function Login() {
  const { status, message, retry } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState({})
  const run = async (e, work) => {
    e.preventDefault()
    setState({ busy: true })
    try { setState(await work()) } catch (error) { setState({ problem: reasons[error.code] ?? 'Email or password is not correct.' }) }
  }
  const submit = (e) => run(e, async () => { await logIn(email, password); setPassword(''); return {} })
  const forgot = (e) => (email.includes('@')
    ? run(e, async () => {
      // The answer is the same for every address, so nobody can find out who has an account.
      await sendPasswordLink(email).catch((error) => { if (reasons[error.code]) throw error })
      return { note: 'If this email has an account, a link to set a new password is on its way.' }
    })
    : setState({ problem: 'Write your email first, then choose this again.' }))
  const waiting = state.busy || status === 'loading' || status === 'slow'
  const problem = state.problem ?? (status === 'refused' ? 'This account does not have access. Ask the owner.'
    : status === 'offline' ? message : status === 'unset' ? 'Login is not set up yet.' : null)
  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-5 py-10">
      <title>Log in | Dashboard</title>
      <div className="w-full max-w-sm">
        <Logo className="mb-8 text-3xl" />
        <h1 className="mb-6 text-2xl font-bold">Log in to the dashboard</h1>
        <form onSubmit={submit} className="grid gap-5">
          <label className="block font-medium">Email
            <input className="field mt-1" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block font-medium">Password
            <input className="field mt-1" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <div role="alert">{problem && !waiting && <p className="font-medium text-brick">{problem}</p>}</div>
          <button type="submit" className="button" disabled={waiting || status === 'unset'}>{waiting ? 'Please wait' : 'Log in'}</button>
          <p role="status">{status === 'slow' ? 'Starting the server. This can take up to a minute.' : state.note}</p>
        </form>
        {status === 'offline' ? <button type="button" className="text-link tap" onClick={retry}>Try again</button>
          : <button type="button" className="text-link tap" onClick={forgot}>Forgot password</button>}
      </div>
    </main>
  )
}
