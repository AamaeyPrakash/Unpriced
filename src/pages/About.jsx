import { author } from '../data/issues.js'
import { Icon } from '../lib/ui.jsx'
import Subscribe from '../components/Subscribe.jsx'

const parts = [
  ['Last week’s calls', 'Every forecast from the issue before, marked right, wrong or partly right.'],
  ['The week in markets', 'Stocks, rates, the dollar, oil, gold, silver and bitcoin in one table.'],
  ['The big story', 'The one thing that moved markets, and why.'],
  ['Valuation take', 'One company valued in eight steps, ending in a value range and where the price sits in it.'],
  ['Gulf and India corner', 'How the week reached Abu Dhabi, Dubai, Riyadh and Mumbai.'],
  ['The week ahead', 'Dated calls with a stated confidence, scored next Sunday.'],
  ['Glossary', 'The harder terms from the issue, in plain words.'],
]

export default function About() {
  return (
    <div className="page wrap">
      <div className="sec-head" style={{ marginTop: 34 }}>
        <div><h1 className="h1">About Unpriced</h1><p>A weekly look at what markets have not priced yet, and an honest record of whether I was right.</p></div>
      </div>
      <div className="glass" style={{ padding: 24, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="avatar">AP</div>
        <div style={{ flex: '1 1 260px' }}>
          <h2 style={{ fontSize: 22 }}>{author.name}</h2>
          <p className="mute" style={{ margin: '6px 0 0' }}>{author.bio}</p>
        </div>
        <div className="row">
          <a className="btn ghost" href={author.linkedin} target="_blank" rel="noopener noreferrer"><Icon n="linkedin" s={16} />LinkedIn</a>
          <a className="btn ghost" href={'mailto:' + author.email}><Icon n="mail" s={16} />{author.email}</a>
        </div>
      </div>
      <div className="prose">
        <h2>What each issue covers</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {parts.map(([t, d], i) => (
            <div key={t} className="row" style={{ gap: 14, alignItems: 'baseline', flexWrap: 'nowrap' }}>
              <span className="mute num" style={{ width: 18, flex: 'none' }}>{i + 1}</span>
              <span><strong style={{ color: 'var(--ink)' }}>{t}.</strong> {d}</span>
            </div>
          ))}
        </div>
        <h2>How valuations and forecasts work</h2>
        <p>Each valuation ends with a single valuation figure, which is 60% a cash-flow model and 40% a peer-group multiple, a likely range around it, and a bear case and a bull case from the cash-flow model. I show where the price sits against that range, and I don’t give buy or sell views on named stocks. None of these numbers are price targets.</p>
        <p>Forecasts carry a confidence word: high means about 85%, medium-high about 70% to 75% and medium about 60%. Each issue opens by marking the calls from the week before, so you can see whether those words hold up.</p>
        <h2>Disclaimer</h2>
        <p style={{ fontSize: 15 }}>This blog shares my personal views for educational purposes only. It is not investment advice or a recommendation to buy, sell or hold any security. I am a student, not a licensed adviser, and I hold no licence from any UAE regulator. Numbers come from public sources and may contain errors. Forecasts are my own and may be wrong. Views are my own and not those of NYU, NYU Abu Dhabi or any organisation I am part of.</p>
      </div>
      <section><Subscribe /></section>
    </div>
  )
}
