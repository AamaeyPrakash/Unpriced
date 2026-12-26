import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Icon, Logo, useToast } from './lib/ui.jsx'
import { issues, author, loadIssue } from './data/issues.js'
import { voiceList, savedVoice, saveVoice, onVoices } from './lib/voice.js'
import Home from './pages/Home.jsx'
import Archive from './pages/Archive.jsx'
import About from './pages/About.jsx'
const Valuations = lazy(() => import('./pages/Valuations.jsx'))
const Lab = lazy(() => import('./pages/Lab.jsx'))
const Glossary = lazy(() => import('./pages/Glossary.jsx'))
const loadIssuePage = () => import('./pages/IssueRoute.jsx')
const Issue = lazy(loadIssuePage)

// Someone arriving on a link to an issue: start fetching it straight away.
// Everyone else: fetch the issue page and the latest issue once the first screen has drawn,
// so opening it later is instant.
const issueHash = /^#issue-/.test(location.hash)
const warm = () => { loadIssuePage(); const id = location.hash.slice(1); loadIssue(issues.find(i => i.id === id) || issues[0]) }
if (issueHash) warm()
else if (issues.length) addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 1500)))(warm), { once: true })

// After a new version goes live, a page left open can ask for files that no longer exist.
// Reload once to get the new version instead of showing a blank page.
class Reload extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() {
    try {
      // At most once a minute, so a page that keeps failing can't keep reloading
      if (Date.now() - (+sessionStorage.getItem('unp-reloaded') || 0) < 60000) return
      sessionStorage.setItem('unp-reloaded', Date.now())
      location.reload()
    } catch { /* storage may be blocked */ }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="page wrap"><div className="empty glass" style={{ marginTop: 40 }}><h1 className="h2" style={{ marginBottom: 10 }}>This page didn’t load</h1><p style={{ margin: '0 0 16px' }}>Check your connection and try again.</p><button className="btn" onClick={() => location.reload()}>Reload</button></div></div>
  }
}

const routes = [
  { id: '', name: 'Home', icon: 'home' },
  { id: 'archive', name: 'Issues', icon: 'archive' },
  { id: 'valuations', name: 'Valuations', short: 'Valuation', icon: 'val' },
  { id: 'releases', name: 'Data releases', short: 'Releases', icon: 'lab' },
  { id: 'glossary', name: 'Glossary', icon: 'book' },
  { id: 'about', name: 'About', icon: 'info' },
]
const mobileTabs = ['', 'archive', 'valuations', 'releases', 'about']
// Old addresses that still work
const aliases = { lab: 'releases' }
const readHash = () => { const h = decodeURIComponent(location.hash.replace(/^#/, '')); return aliases[h] ?? h }

function useRoute() {
  const [r, setR] = useState(readHash)
  useEffect(() => {
    const on = () => { setR(readHash()); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const go = useCallback(id => { if (readHash() === id) scrollTo(0, 0); else location.hash = id }, [])
  return [r, go]
}

function useMode() {
  const [mode, setMode] = useState(() => document.documentElement.dataset.mode || 'auto')
  useEffect(() => {
    const el = document.documentElement
    if (mode === 'auto') delete el.dataset.mode
    else el.dataset.mode = mode
    try { mode === 'auto' ? localStorage.removeItem('unp-mode') : localStorage.setItem('unp-mode', mode) } catch { /* storage may be blocked */ }
  }, [mode])
  return [mode, setMode]
}

function TermPop({ term, anchor, close, more }) {
  const ref = useRef()
  const [pos, setPos] = useState({ left: 12, top: -9999 })
  useEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect()
      const pw = ref.current.offsetWidth, ph = ref.current.offsetHeight
      const left = Math.max(12, Math.min(innerWidth - pw - 12, r.left + r.width / 2 - pw / 2))
      const top = r.bottom + 10 + ph > innerHeight - 90 ? Math.max(12, r.top - ph - 10) : r.bottom + 10
      setPos({ left, top })
    }
    place()
    const onKey = e => e.key === 'Escape' && close()
    const onDown = e => { if (!ref.current.contains(e.target) && e.target !== anchor) close() }
    addEventListener('scroll', close, { passive: true, once: true })
    addEventListener('resize', place)
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onDown)
    ref.current.focus()
    return () => { removeEventListener('scroll', close); removeEventListener('resize', place); removeEventListener('keydown', onKey); removeEventListener('pointerdown', onDown) }
  }, [anchor, close])
  return (
    <div ref={ref} className="pop glass" role="dialog" aria-label={term.term} tabIndex="-1" style={pos}>
      <b>{term.term}</b>
      <p>{term.def}</p>
      <a href="#glossary" onClick={e => { e.preventDefault(); more(term) }}>Open in the glossary</a>
    </div>
  )
}

function Settings({ mode, setMode }) {
  const [open, setOpen] = useState(false)
  const [voices, setVoices] = useState([])
  const [voice, setVoice] = useState(savedVoice)
  const box = useRef()
  useEffect(() => onVoices(() => setVoices(voiceList())), [])
  useEffect(() => {
    if (!open) return
    const onDown = e => { if (!box.current.contains(e.target)) setOpen(false) }
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); box.current.querySelector('button')?.focus() } }
    addEventListener('pointerdown', onDown)
    addEventListener('keydown', onKey)
    return () => { removeEventListener('pointerdown', onDown); removeEventListener('keydown', onKey) }
  }, [open])
  const pickVoice = name => { setVoice(name); saveVoice(name) }
  const tryVoice = () => {
    try {
      const u = new SpeechSynthesisUtterance('This is how Unpriced will sound when you press Listen.')
      const v = voices.find(x => x.name === voice) || voices[0]
      if (v) { u.voice = v; u.lang = v.lang }
      u.rate = 0.96
      speechSynthesis.cancel(); speechSynthesis.speak(u)
    } catch { /* not available */ }
  }
  return (
    <div className="settings" ref={box}>
      <button className="icon-btn" aria-label="Settings" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(o => !o)}><Icon n="gear" /></button>
      {open && (
        <div className="menu glass" role="dialog" aria-label="Settings">
          <p className="fh">Theme</p>
          <div className="seg" role="radiogroup" aria-label="Theme">
            {[['auto', 'Device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, t]) => (
              <button key={k} role="radio" aria-checked={mode === k} aria-pressed={mode === k} onClick={() => setMode(k)}>{t}</button>
            ))}
          </div>
          {voices.length > 0 && (
            <>
              <label className="fh" htmlFor="voice">Listen voice</label>
              <select id="voice" className="field" value={voice || voices[0]?.name || ''} onChange={e => pickVoice(e.target.value)}>
                {voices.map((v, i) => <option key={v.name} value={v.name}>{v.name.replace(/^(Microsoft|Google) /, '').replace(/ - English.*$/, '')}{i === 0 ? ' (best on this device)' : ''}</option>)}
              </select>
              <button className="btn ghost" onClick={tryVoice}><Icon n="play" s={14} />Try this voice</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [route, go] = useRoute()
  const [mode, setMode] = useMode()
  const [term, setTerm] = useState(null)
  const [focus, setFocus] = useState(null)
  const [toastNode, toast] = useToast()

  const openTerm = useCallback((g, el) => setTerm(t => (t && t.g.id === g.id ? null : { g, el })), [])
  const closeTerm = useCallback(() => setTerm(t => { if (t?.el && document.contains(t.el)) t.el.focus({ preventScroll: true }); return null }), [])
  const openGloss = useCallback(g => { setTerm(null); setFocus(g.id); go('glossary') }, [go])

  useEffect(() => { if (route !== 'glossary') setFocus(null); setTerm(null) }, [route])
  useEffect(() => {
    const issue = issues.find(i => i.id === route)
    const page = routes.find(r => r.id === route)
    document.title = issue ? `Issue ${issue.number}: ${issue.title} · Unpriced` : page && page.id ? `${page.name} · Unpriced` : 'Unpriced'
  }, [route])

  const issue = issues.find(i => i.id === route)
  let view
  if (issue) view = <Issue key={issue.id} issue={issue} openTerm={openTerm} toast={toast} go={go} />
  else if (route === 'valuations') view = <Valuations />
  else if (route === 'releases') view = <Lab />
  else if (route === 'glossary') view = <Glossary focus={focus} />
  else if (route === 'archive') view = <Archive />
  else if (route === 'about') view = <About />
  else if (route) view = (
    <div className="page wrap"><div className="empty glass" style={{ marginTop: 40 }}><h1 className="h2" style={{ marginBottom: 10 }}>This page doesn’t exist</h1><p style={{ margin: '0 0 16px' }}>The link may be old, or the issue may not be out yet.</p><a className="btn" href="#" onClick={e => { e.preventDefault(); go('') }}>Go to the latest issue</a></div></div>
  )
  else view = <Home />
  const current = issue ? 'archive' : routes.some(r => r.id === route) ? route : ''

  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <div className="ambient" aria-hidden="true"><i /><i /><i /></div>
      <div className="wrap top">
        <header className="bar glass">
          <a className="brand" href="#" onClick={e => { e.preventDefault(); go('') }} aria-label="Unpriced home">
            <Logo />Unpriced
          </a>
          <nav className="nav" aria-label="Main">
            {routes.slice(1).map(r => <a key={r.id} href={'#' + r.id} aria-current={current === r.id ? 'page' : undefined}>{r.name}</a>)}
          </nav>
          <Settings mode={mode} setMode={setMode} />
        </header>
      </div>

      <main id="main" tabIndex="-1" style={{ outline: 0 }}><Reload key={route}><Suspense fallback={<div className="wrap"><p className="mute" style={{ marginTop: 40 }}>Loading…</p></div>}>{view}</Suspense></Reload></main>

      <footer className="wrap">
        <div className="cols">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}><Logo s={24} />Unpriced</div>
            <p style={{ margin: 0, maxWidth: '32ch' }}>A weekly look at markets in the US, the Gulf and India. Educational only, not investment advice.</p>
          </div>
          <div>
            <p className="fh">Read</p>
            <a href="#archive">All issues</a><a href="#valuations">Valuations</a><a href="#releases">Data releases</a><a href="#glossary">Glossary</a><a href="#about">About</a>
          </div>
          <div>
            <p className="fh">Follow</p>
            <a href={author.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={'mailto:' + author.email}>Email</a>
          </div>
        </div>
        <p style={{ marginTop: 24 }}>© 2026 Aamaey Prakash</p>
      </footer>

      <nav className="tabbar glass" aria-label="Sections">
        {mobileTabs.map(id => {
          const r = routes.find(x => x.id === id)
          return <a key={id} href={'#' + id} aria-current={current === id ? 'page' : undefined}><Icon n={r.icon} />{r.short || r.name}</a>
        })}
      </nav>

      {term && <TermPop term={term.g} anchor={term.el} close={closeTerm} more={openGloss} />}
      {toastNode}
    </>
  )
}
