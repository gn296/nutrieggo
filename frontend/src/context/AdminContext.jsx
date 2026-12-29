import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../services/admin.js'
import { logOut, loginReady, watchLogin } from '../services/firebase.js'

const Session = createContext(null)
export const useSession = () => use(Session)
const Ask = createContext(null)
/** ask({ title, text, action }) opens a question and answers true or false. */
export const useAsk = () => use(Ask)

/** Who is logged in. Firebase knows the person, and the API decides if they may enter. */
export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading' }) // loading, slow, out, refused, offline, in
  const known = useRef(null)

  const enter = useCallback(async () => {
    setState({ status: 'loading' })
    const slow = setTimeout(() => setState({ status: 'slow' }), 4000)
    try {
      setState({ status: 'in', me: await api.get('/me') })
    } catch (error) {
      if (error.status === 403) { setState({ status: 'refused' }); logOut() } else if (error.status !== 401) setState({ status: 'offline', message: error.message })
    } finally {
      clearTimeout(slow)
    }
  }, [])
  useEffect(() => {
    if (!loginReady) { setState({ status: 'unset' }); return undefined }
    return watchLogin((user) => {
      if (user?.uid === known.current && user) return // only the pass was renewed
      known.current = user?.uid ?? null
      if (user) enter()
      else setState((s) => (s.status === 'refused' ? s : { status: 'out' }))
    })
  }, [enter])
  const value = useMemo(() => ({ ...state, isOwner: state.me?.role === 'owner', retry: enter, setMe: (me) => setState({ status: 'in', me }) }), [state, enter])
  return <Session value={value}>{children}</Session>
}

export function AskProvider({ children }) {
  const [question, setQuestion] = useState(null)
  const box = useRef(null)
  const ask = useCallback((details) => new Promise((answer) => setQuestion({ ...details, answer })), [])
  useEffect(() => { if (question) box.current.showModal() }, [question])
  const close = (yes) => { box.current.close(); question.answer(yes); setQuestion(null) }
  return (
    <Ask value={ask}>
      {children}
      {question && (
        <dialog ref={box} aria-labelledby="ask-title" onCancel={(e) => { e.preventDefault(); close(false) }}
          className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-sm bg-white p-6 text-charcoal">
          <h2 id="ask-title" className="item-title">{question.title}</h2>
          {question.text && <p className="mt-2">{question.text}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="button-quiet" onClick={() => close(false)}>{question.cancel ?? 'Cancel'}</button>
            <button type="button" className={question.danger ? 'button button-danger' : 'button'} onClick={() => close(true)}>{question.action}</button>
          </div>
        </dialog>
      )}
    </Ask>
  )
}
