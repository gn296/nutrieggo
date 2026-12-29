// Small notes kept in the visitor's own browser. Storage can be blocked, so failure is harmless.
export const remember = (key) => { try { localStorage.setItem(key, '1') } catch { /* blocked */ } }
export const remembered = (key) => { try { return localStorage.getItem(key) === '1' } catch { return false } }
