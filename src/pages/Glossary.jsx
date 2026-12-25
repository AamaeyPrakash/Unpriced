import { useEffect, useMemo, useState } from 'react'
import { glossary, categories } from '../lib/glossary.js'
import { Icon } from '../lib/ui.jsx'

const short = c => c.replace('Emerging markets: ', '').replace(' and company analysis', '').replace(' and central banks', '')

export default function Glossary({ focus }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return glossary.filter(g => (cat === 'All' || g.cat === cat) && (!s || g.term.toLowerCase().includes(s) || g.def.toLowerCase().includes(s)))
  }, [q, cat])

  useEffect(() => {
    if (!focus) return
    const el = document.getElementById(focus)
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash') }
  }, [focus])

  return (
    <div className="page wrap">
      <div className="sec-head" style={{ marginTop: 34 }}>
        <div>
          <h1 className="h1">Glossary</h1>
          <p>{glossary.length} terms from markets, macro, valuation, credit, commodities, deals and the Gulf and India, each in plain words. The same definitions open when you tap a dotted word in an issue.</p>
        </div>
      </div>
      <div className="gl-tools glass">
        <div className="search">
          <Icon n="search" s={18} />
          <label className="sr" htmlFor="gl-q">Search the glossary</label>
          <input id="gl-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search terms, for example yield curve" autoComplete="off" />
        </div>
        <div className="scroll" role="group" aria-label="Category">
          {['All', ...categories].map(c => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === 'All' ? 'All' : short(c)}</button>)}
        </div>
      </div>
      <p className="note" style={{ margin: '14px 4px 0' }}>{list.length} {list.length === 1 ? 'term' : 'terms'}</p>
      <div className="gl-list">
        {list.map(g => (
          <div key={g.id} id={g.id} className="gl-item glass">
            <span>{short(g.cat)}</span>
            <h2 className="t">{g.term}</h2>
            <p>{g.def}</p>
          </div>
        ))}
      </div>
      {!list.length && <div className="empty glass" style={{ marginTop: 16 }}>No term matches “{q}”.</div>}
    </div>
  )
}
