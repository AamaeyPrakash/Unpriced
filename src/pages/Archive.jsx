import { useState } from 'react'
import { issues } from '../data/issues.js'
import { Icon } from '../lib/ui.jsx'
import { readingMinutes } from './Issue.jsx'

export default function Archive() {
  const [tag, setTag] = useState('All')
  const tags = ['All', ...new Set(issues.flatMap(i => i.tags))]
  const list = issues.filter(i => tag === 'All' || i.tags.includes(tag))
  return (
    <div className="page wrap">
      <div className="sec-head" style={{ marginTop: 34 }}>
        <div><h1 className="h1">Archive</h1><p>Every issue, newest first. Monthly deep dives will sit here too.</p></div>
      </div>
      <div className="scroll" role="group" aria-label="Topic" style={{ marginBottom: 14 }}>
        {tags.map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}
      </div>
      <div className="arch">
        {list.map(i => (
          <a key={i.id} href={'#' + i.id} className="glass" style={{ borderRadius: 'var(--r)' }}>
            <span className="no">#{i.number}</span>
            <div style={{ display: 'grid', gap: 6 }}>
              <span className="kicker">{i.week}{i.draft && <span className="pill">Draft</span>}</span>
              <h2 className="t">{i.title}</h2>
              <span className="row" style={{ gap: 6 }}>{i.tags.map(t => <span key={t} className="pill">{t}</span>)}</span>
            </div>
            <span className="mute row" style={{ gap: 6, fontSize: 14 }}><Icon n="clock" s={15} />{readingMinutes(i)} min</span>
          </a>
        ))}
      </div>
      <div className="empty glass" style={{ marginTop: 14 }}>Issue {(issues[0]?.number || 0) + 1} lands on Sunday{issues.length === 1 ? " with the first scored calls" : ""}.</div>
    </div>
  )
}
