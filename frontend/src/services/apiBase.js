const address = import.meta.env.VITE_API_URL
// During local work the website passes requests on to the server (see vite.config.js), so the form also works from a phone.
const local = import.meta.env.MODE === 'development' && address && typeof window !== 'undefined'

/** Address of the server. Empty when none is set. */
export const apiBase = local ? window.location.origin : address
