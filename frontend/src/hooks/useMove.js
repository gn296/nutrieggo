import { useState } from 'react'
import { api } from '../services/admin.js'

/** Moves one item up or down in a list that is shown in a chosen order. */
export function useMove(path, reload) {
  const [state, setState] = useState({})
  async function move(rows, from, to) {
    const next = [...rows]
    next.splice(to, 0, ...next.splice(from, 1))
    setState({ busy: true })
    try {
      for (const [i, row] of next.entries()) {
        if (row.sort_order !== (i + 1) * 10) await api.patch(`${path}/${row.id}`, { updated_at: row.updated_at, sort_order: (i + 1) * 10 })
      }
      setState({})
    } catch (e) {
      setState({ problem: e.message })
    }
    await reload()
  }
  return { move, busy: state.busy, problem: state.problem }
}
