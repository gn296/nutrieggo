// Shows text written in the dashboard with simple marks: ## heading, - list, 1. list, **bold**, [link](address).
// It builds elements, never HTML, so typed tags appear as plain text.
const safe = (url) => /^(https?:\/\/|tel:|mailto:|\/(?!\/))/i.test(url)

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g).filter(Boolean).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) return safe(link[2]) ? <a key={i} className="text-link" href={link[2]}>{link[1]}</a> : link[1]
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>
    return part
  })
}

export default function RichText({ text }) {
  const blocks = text.replace(/\r/g, '').split(/\n(?=#{2,3} )|\n{2,}/).flatMap((b) => {
    const [first, ...rest] = b.trim().split('\n')
    return /^#{2,3} /.test(first) && rest.length ? [first, rest.join('\n')] : [b.trim()]
  }).filter(Boolean)
  return blocks.map((block, i) => {
    const lines = block.split('\n')
    if (/^## /.test(block)) return <h2 key={i}>{inline(block.slice(3))}</h2>
    if (/^### /.test(block)) return <h3 key={i} className="font-bold">{inline(block.slice(4))}</h3>
    if (lines.every((l) => /^[-*] /.test(l))) return <ul key={i}>{lines.map((l, n) => <li key={n}>{inline(l.slice(2))}</li>)}</ul>
    if (lines.every((l) => /^\d+[.)] /.test(l))) return <ol key={i}>{lines.map((l, n) => <li key={n}>{inline(l.replace(/^\d+[.)] /, ''))}</li>)}</ol>
    return <p key={i}>{lines.flatMap((l, n) => (n ? [<br key={`b${n}`} />, ...[inline(l)]] : [inline(l)]))}</p>
  })
}
