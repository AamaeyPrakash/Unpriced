import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, Rich, TermCtx } from '../lib/ui.jsx'
import { CallsTable, MarketsTable, SimpleTable, ValuationRange, findValuation } from '../components/Blocks.jsx'
import Candles from '../components/Candles.jsx'
import { pickVoice } from '../lib/voice.js'
import { author, calls } from '../data/issues.js'
import webp from 'virtual:webp'

// A chart with a .webp copy (same pixels, about a quarter of the size) uses it where the browser can
const Img = ({ src, ...rest }) => {
  const w = /^img\/(.+)\.png$/.exec(src)
  const img = <img src={src} {...rest} />
  return w && webp.has(w[1] + '.webp') ? <picture><source srcSet={'img/' + w[1] + '.webp'} type="image/webp" />{img}</picture> : img
}

export function readingMinutes(issue) {
  const words = [issue.call, ...issue.blocks.flatMap(b => [b.text || '', ...(b.items || [])])].join(' ').split(/\s+/).length
  return Math.max(1, Math.round(words / 230))
}
const longDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export default function Issue({ issue, openTerm, toast, go }) {
  const [mode, setMode] = useState('full')
  const [fs, setFs] = useState(() => { try { return +localStorage.getItem('unp-fs') || 17 } catch { return 17 } })
  const [active, setActive] = useState('scored')
  const [zoom, setZoom] = useState(null)
  const bar = useRef()
  const toc = useMemo(() => issue.blocks.filter(b => b.type === 'h2'), [issue])
  const mins = readingMinutes(issue)

  useEffect(() => {
    try { localStorage.setItem('unp-fs', fs) } catch { /* storage may be blocked */ }
  }, [fs])

  // reading progress
  useEffect(() => {
    let raf
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const h = document.documentElement
        const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)
        if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`
      })
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [mode])

  // scroll spy: the active section is the last heading that has passed the top bar.
  // Before the first heading is reached, the first section is active.
  useEffect(() => {
    if (mode !== 'full') return
    let raf
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const line = innerWidth < 1140 ? 150 : 130
        let cur = toc[0]?.id
        for (const t of toc) {
          const el = document.getElementById(t.id)
          if (el && el.getBoundingClientRect().top <= line) cur = t.id
        }
        // At the very bottom of the page, the last section counts as read
        const h = document.documentElement
        if (h.scrollTop > 0 && h.scrollTop + h.clientHeight >= h.scrollHeight - 4 && toc.length) cur = toc[toc.length - 1].id
        setActive(cur)
      })
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll) }
  }, [mode, toc])

  // keep active TOC chip in view on phones
  useEffect(() => {
    const a = document.querySelector('.toc a.on')
    if (a && innerWidth < 1140) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])

  const jump = id => e => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  // Listen: read the issue aloud with the device's own voice, where the browser allows it
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => () => { try { speechSynthesis.cancel() } catch { /* not available */ } }, [])
  const listen = () => {
    try {
      if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return }
      const strip = t => t.replace(/\*\*|\*/g, '')
      const text = [issue.title, 'The call. ' + issue.call, ...(mode === 'brief' ? issue.brief : issue.blocks.filter(b => ['h2', 'p', 'list'].includes(b.type) && b.id !== 'terms').flatMap(b => b.items || [b.text]))].map(strip)
      speechSynthesis.cancel()
      // Short utterances, one sentence each, keep the voice smooth and stop some browsers cutting off
      const parts = text.flatMap(t => t.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [t]).map(t => t.trim()).filter(Boolean)
      parts.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t)
        const v = pickVoice()
        if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-GB'
        u.rate = 0.96; u.pitch = 1
        if (i === parts.length - 1) u.onend = () => setSpeaking(false)
        speechSynthesis.speak(u)
      })
      setSpeaking(true)
    } catch { toast('Listening is not available in this browser') }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.href); toast('Link copied') } catch { toast('Copy the address from your browser bar') }
  }

  const seen = useMemo(() => new Map(), [issue.id])

  const render = (b, i) => {
    switch (b.type) {
      case 'h2': return <h2 key={i} id={b.id}>{b.text}</h2>
      case 'p': return <p key={i}><Rich k={'p' + i} text={b.text} /></p>
      case 'note': return <p key={i} className="note">{b.text}</p>
      case 'list': return <ul key={i}>{b.items.map((t, j) => <li key={j}><Rich k={'l' + i + '.' + j} text={t} terms={b !== issue.blocks.at(-2)} /></li>)}</ul>
      case 'markets': return <MarketsTable key={i} markets={issue.markets} closes={issue.closes} />
      case 'table': return <SimpleTable key={i} head={b.head} rows={b.rows} />
      case 'calls': return <CallsTable key={i} issue={b.issue} showResult={false} />
      case 'valuation': return <ValuationRange key={i} v={findValuation(b.ref)} />
      case 'candles': return <figure key={i}><div className="glass chart-box"><Candles /></div><figcaption>{b.caption}</figcaption></figure>
      case 'figure': return (
        <figure key={i}>
          <div className="glass"><button type="button" className="zoom" onClick={() => setZoom(b)} aria-label={'Enlarge: ' + b.alt}><Img src={b.src} alt={b.alt} width={b.w} height={b.h} loading="lazy" decoding="async" /></button></div>
          <figcaption>{b.caption}</figcaption>
        </figure>
      )
      case 'signoff': return <p key={i} className="signoff">{b.text}<br /><strong>{b.name}</strong></p>
      case 'disclaimer': return <p key={i} className="disclaimer">{b.text}</p>
      default: return null
    }
  }

  return (
    <div className="page">
      <div className="progress" ref={bar} style={{ transform: 'scaleX(0)' }} />
      <div className="wrap">
        <header className="issue-head">
          <div className="kicker">
            <span className="pill red">Issue {issue.number}</span>
            {issue.draft && <span className="pill">Draft</span>}
            <span>{issue.week}</span>
          </div>
          <h1 className="h1">{issue.title}</h1>
          <div className="kicker">
            <span>By {author.name}</span>
            <span>{longDate(issue.published)}</span>
            <span className="row" style={{ gap: 4 }}><Icon n="clock" s={15} />{mins} min read</span>
          </div>
          <div className="toolbar">
            <div className="seg" role="group" aria-label="Reading mode">
              <button aria-pressed={mode === 'full'} onClick={() => setMode('full')}>Full issue</button>
              <button aria-pressed={mode === 'brief'} onClick={() => setMode('brief')}>60-second read</button>
            </div>
            <div className="seg size" role="group" aria-label="Text size">
              <button aria-label="Smaller text" onClick={() => setFs(f => Math.max(15, f - 1))}><Icon n="minus" s={16} /></button>
              <button aria-label="Larger text" onClick={() => setFs(f => Math.min(21, f + 1))}><Icon n="plus" s={16} /></button>
            </div>
            {canSpeak && <button className="btn ghost" style={{ minHeight: 44 }} onClick={listen} aria-pressed={speaking}><Icon n={speaking ? 'stop' : 'play'} s={16} />{speaking ? 'Stop' : 'Listen'}</button>}
            <button className="icon-btn line" aria-label="Copy link to this issue" onClick={copy}><Icon n="link" s={18} /></button>
          </div>
          <div className="callbox glass">
            <h2>The call</h2>
            <p>{issue.call}</p>
          </div>
        </header>

        {mode === 'brief' ? (
          <div className="issue-head" style={{ marginTop: 22 }}>
            <div className="glass" style={{ padding: '22px 24px' }}>
              <h2 style={{ fontSize: 20, marginBottom: 12 }}>In 60 seconds</h2>
              <ol className="article" style={{ '--fs': fs + 'px', paddingLeft: '1.2em', margin: 0 }}>
                {issue.brief.map((t, i) => <li key={i} style={{ marginTop: i ? 10 : 0 }}>{t}</li>)}
              </ol>
            </div>
            {issue.blocks.filter(b => b.type === 'valuation').map(b => <ValuationRange key={b.ref} v={findValuation(b.ref)} compact />)}
            <div className="row">
              <button className="btn" onClick={() => { setMode('full'); scrollTo(0, 0) }}>Read the full issue <Icon n="arrow" s={16} /></button>
              <button className="btn ghost" onClick={() => { setMode('full'); setTimeout(() => document.getElementById('ahead')?.scrollIntoView(), 50) }}>See this week’s calls</button>
            </div>
          </div>
        ) : (
          <div className="issue-grid">
            <nav className="toc" aria-label="In this issue">
              {toc.map(t => <a key={t.id} href={'#' + issue.id} onClick={jump(t.id)} className={active === t.id ? 'on' : ''}>{t.text.replace(/^The big story: .*/, 'The big story').replace(/ \(.*\)$/, '')}</a>)}
            </nav>
            <TermCtx.Provider value={{ open: openTerm, seen }}>
              <article className="article" style={{ '--fs': fs + 'px' }}>
                {issue.blocks.map(render)}
                <div className="endcard glass">
                  <div>
                    <b>What happens next</b>
                    <p>The {calls.filter(c => c.issue === issue.number).length} calls in “The week ahead” get marked right or wrong at the top of the next issue.</p>
                  </div>
                  <div className="row">
                    <a className="btn" href="#archive">All issues</a>
                  </div>
                </div>
              </article>
            </TermCtx.Provider>
          </div>
        )}
      </div>
      {zoom && (
        <div className="lightbox" onClick={() => setZoom(null)} role="dialog" aria-modal="true" aria-label={zoom.alt}
          onKeyDown={e => e.key === 'Escape' && setZoom(null)}>
          <button type="button" className="icon-btn lb-close" aria-label="Close" autoFocus onClick={() => setZoom(null)}><Icon n="x" /></button>
          <Img src={zoom.src} alt={zoom.alt} />
        </div>
      )}
    </div>
  )
}
