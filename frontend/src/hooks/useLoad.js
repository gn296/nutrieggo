import { useCallback, useEffect, useRef, useState } from 'react'

/** Reads something from the API, and reads it again when `key` changes or reload() is called. */
export function useLoad(read, key = '') {
  const [state, setState] = useState({ data: null, error: null, key: null })
  const latest = useRef(read)
  latest.current = read
  const turn = useRef(0)
  const reload = useCallback(async () => {
    const mine = ++turn.current // an old, slow answer must not replace a newer one
    try {
      const data = await latest.current()
      if (mine === turn.current) setState({ data, error: null, key })
    } catch (error) {
      if (mine === turn.current) setState({ data: null, error, key })
    }
  }, [key])
  useEffect(() => { reload(); return () => { turn.current++ } }, [reload])
  const fresh = state.key === key
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload, set: (data) => setState({ data, error: null, key }) }
}
