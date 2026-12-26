import { useCallback, useEffect, useRef, useState, createContext, useContext } from 'react'

// The glossary is only needed on issue pages, so it loads with them (see pages/IssueRoute.jsx)
// and hands its term finder over here.
let matcher = null
export const setTermMatcher = m => { matcher = m }

const paths = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  issue: 'M6 3h9l5 5v13H6zM14 3v6h6M9 13h8M9 17h6',
  score: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  val: 'M3 12h18M7 8v8M17 6v12M12 10v4',
  lab: 'M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10',
  book: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  auto: 'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  x: 'M6 6l12 12M18 6 6 18',
  play: 'M7 4.5v15l12-7.5z',
  stop: 'M7 7h10v10H7z',
  chev: 'M6 9l6 6 6-6',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  linkedin: 'M4 9h3v11H4zM5.5 4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM10 9h3v1.6c.5-.9 1.7-1.8 3.4-1.8 3 0 3.6 2 3.6 4.6V20h-3v-5.8c0-1.4 0-3-1.9-3s-2.1 1.4-2.1 2.9V20h-3z',
}
export function Icon({ n, s = 20 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[n]} />
    </svg>
  )
}

export function Logo({ s = 28 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" style={{ fill: 'var(--ink)' }} />
      <path d="M18 18v16a14 14 0 0 0 28 0V18" style={{ fill: 'none', stroke: 'var(--bg)' }} strokeWidth="6" strokeLinecap="round" />
      <circle cx="46" cy="18" r="4.5" style={{ fill: 'var(--red)' }} />
    </svg>
  )
}

// Term popover context
export const TermCtx = createContext({ open: () => {}, seen: null })

// Inline rich text: **bold**, *italic*, and glossary terms (first use per article)
export function Rich({ text, terms = true, k = '' }) {
  const { open, seen } = useContext(TermCtx)
  const parts = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g
  let last = 0, m, n = 0
  const push = (s, wrap) => {
    if (!s) return
    const nodes = terms && seen && matcher ? withTerms(s, open, seen, () => n++, k + ':' + n) : [s]
    parts.push(wrap ? wrap(nodes, n++) : nodes)
  }
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index))
    if (m[1] != null) push(m[1], (n, key) => <strong key={'b' + key}>{n}</strong>)
    else push(m[2], (n, key) => <em key={'i' + key}>{n}</em>)
    last = re.lastIndex
  }
  push(text.slice(last))
  return <>{parts}</>
}

function withTerms(s, open, seen, key, owner) {
  const out = []
  let last = 0, m
  const { termRe, lookup } = matcher
  termRe.lastIndex = 0
  while ((m = termRe.exec(s))) {
    const g = lookup(m[0])
    const here = owner + '@' + m.index
    if (!g || (seen.has(g.id) && seen.get(g.id) !== here)) continue
    seen.set(g.id, here)
    out.push(s.slice(last, m.index))
    out.push(
      <button key={'t' + key()} type="button" className="term" onClick={e => open(g, e.currentTarget)} aria-haspopup="dialog">
        {m[0]}
      </button>,
    )
    last = m.index + m[0].length
  }
  out.push(s.slice(last))
  return out
}

export function useSize(ref) {
  const [s, setS] = useState({ w: 0, h: 0 })
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setS({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height || 0) }))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return s
}
export const useWidth = ref => useSize(ref).w

export function pct(v, dp = 1) {
  if (typeof v !== 'number') return v
  const s = Math.abs(v).toFixed(dp)
  return (v > 0 ? '+' : v < 0 ? '−' : '') + s + '%'
}
export function tone(v) {
  if (typeof v === 'number') return v > 0 ? 'up' : v < 0 ? 'dn' : ''
  if (typeof v === 'string') return v.startsWith('+') ? 'up' : v.startsWith('−') || v.startsWith('-') ? 'dn' : ''
  return ''
}

export function useToast() {
  const [msg, setMsg] = useState(null)
  const t = useRef()
  const show = useCallback(m => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), 2200) }, [])
  const node = msg ? <div className="toast glass" role="status">{msg}</div> : null
  return [node, show]
}
