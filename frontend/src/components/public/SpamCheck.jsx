import { useEffect, useRef } from 'react'

const key = import.meta.env.VITE_TURNSTILE_SITE_KEY
export const spamCheckOn = Boolean(key)
let script

const load = () => (script ??= new Promise((resolve, reject) => {
  const tag = document.createElement('script')
  tag.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  tag.onload = () => resolve(window.turnstile)
  tag.onerror = () => { script = null; reject(new Error('blocked')) }
  document.head.append(tag)
}))

/** Cloudflare's check that a person is sending the form. It usually needs no action from the visitor. */
export default function SpamCheck({ lang, onToken, attempt }) {
  const box = useRef(null)
  const widget = useRef(null)
  useEffect(() => {
    let gone = false
    load().then((turnstile) => {
      if (!gone) widget.current = turnstile.render(box.current, { sitekey: key, language: lang, callback: onToken, 'expired-callback': () => onToken('') })
    }).catch(() => onToken('unavailable')) // the server refuses it, and the form then offers WhatsApp
    return () => { gone = true; if (widget.current) window.turnstile?.remove(widget.current) }
  }, [lang, onToken])
  // Each token works once, so a second attempt needs a new one.
  useEffect(() => {
    if (widget.current && ['failed', 'busy'].includes(attempt)) { onToken(''); window.turnstile.reset(widget.current) }
  }, [attempt, onToken])
  return <div ref={box} />
}
