import { useState } from 'react'
import { Icon } from '../lib/ui.jsx'
import Candles from '../components/Candles.jsx'
import Subscribe from '../components/Subscribe.jsx'
import { issues } from '../data/issues.js'
import { headline } from '../data/headline.js'
import { readingMinutes } from './Issue.jsx'
import ndx from '../data/ndx.json'
import spx from '../data/spx.json'

const longDate = d => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '')
const fmt = n => n.toLocaleString('en-US', { maximumFractionDigits: 0 })

// Change on the week: last close against the last close before that week's Monday
function weekChange(data) {
  const last = data.at(-1)
  const d = new Date(last[0] + 'T12:00:00Z')
  const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10)
  const prev = [...data].reverse().find(r => r[0] < monday) || data[0]
  return (last[4] / prev[4] - 1) * 100
}

function IndexCard({ name, data }) {
  const last = data.at(-1)
  const chg = weekChange(data)
  return (
    <div className="index-card glass">
      <div className="cap"><span>{name}</span><span>Close, {new Date(last[0] + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span></div>
      <div className="row" style={{ justifyContent: 'space-between', margin: '4px 0 2px' }}>
        <div className="big num">{fmt(last[4])}</div>
        <span className={'pill ' + (chg >= 0 ? 'teal' : 'red')}>{chg >= 0 ? '+' : '−'}{Math.abs(chg).toFixed(1)}% on the week</span>
      </div>
      <Candles compact data={data} name={name} marks={false} />
    </div>
  )
}

function IssueRow({ issue, first }) {
  const [open, setOpen] = useState(first)
  const id = 'more-' + issue.id
  return (
    <article className={'issue-row glass' + (open ? ' open' : '')}>
      <button type="button" className="issue-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
        <span className="kicker">
          <span>Issue {issue.number}</span>
          <span>{issue.week}</span>
          {issue.draft && <span className="pill">Draft</span>}
        </span>
        <span className="issue-title">{issue.title}</span>
        <Icon n="chev" s={18} />
      </button>
      <div id={id} className="issue-more" hidden={!open}>
        <p className="call">{issue.call}</p>
        <ul className="brief">{issue.brief.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <div className="row">
          <a className="btn" href={'#' + issue.id}>Read the full issue <Icon n="arrow" s={16} /></a>
          <span className="mute row" style={{ gap: 6, fontSize: 14 }}><Icon n="clock" s={15} />{readingMinutes(issue)} min read</span>
        </div>
      </div>
    </article>
  )
}

export default function Home() {
  return (
    <div className="page wrap home">
      <p className="intro">A weekly look at markets in the US, the Gulf and India. One issue every Sunday, written by a student at NYU Abu Dhabi.</p>

      <section className={"headline glass" + (headline.source ? " news" : "")} aria-labelledby="headline">
        <span className="kicker"><span className="pill red">{headline.source ? 'Today’s market headline' : 'Headline'}</span><span>{longDate(headline.date)}</span>{headline.source && <span>From {headline.source}</span>}</span>
        <h1 id="headline" className="h1">{headline.title}</h1>
        {headline.text.map((t, i) => <p key={i}>{t}</p>)}
        {headline.url && /^https:\/\//.test(headline.url) && <a className="btn ghost" href={headline.url} target="_blank" rel="noopener noreferrer">Read the story at {headline.source} <Icon n="arrow" s={16} /></a>}
        {headline.link && <a className="btn ghost" href={'#' + headline.link}>Read more in the issue <Icon n="arrow" s={16} /></a>}
      </section>

      <section aria-labelledby="latest">
        <div className="sec-head"><div><h2 id="latest" className="h2">Issues</h2><p>Open one to see the main call and the 60-second version.</p></div></div>
        <div className="issue-list">
          {issues.map((i, n) => <IssueRow key={i.id} issue={i} first={n === 0} />)}
        </div>
      </section>

      <section aria-labelledby="markets">
        <div className="sec-head"><div><h2 id="markets" className="h2">Markets</h2><p>Daily candles since 1 October. Hover or tap for a day’s close.</p></div></div>
        <div className="index-grid">
          <IndexCard name="Nasdaq 100" data={ndx} />
          <IndexCard name="S&P 500" data={spx} />
        </div>
      </section>

      <section><Subscribe /></section>
    </div>
  )
}
