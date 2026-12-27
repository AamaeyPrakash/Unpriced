import { valuations } from '../data/issues.js'
import { ValuationRange } from '../components/Blocks.jsx'

const steps = [
  ['The story', 'What the company sells and what drives the numbers.'],
  ['Split the number', 'Price against volume, and one-offs taken out.'],
  ['The multiple', 'Against peers and the company’s own history.'],
  ['What the price assumes', 'Working back from today’s price to the earnings it needs.'],
  ['Base rates', 'What happened in past cycles like this one.'],
  ['Quality and sentiment', 'Returns on capital, cash flow and how crowded the view is.'],
  ['The range', 'A valuation that is 60% cash-flow model and 40% a peer-group multiple, a likely range around it, and bear and bull cases from the cash-flow model.'],
  ['Where the price sits', 'The price on the day against the likely range and the bear and bull cases.'],
]

export default function Valuations() {
  const list = valuations
  return (
    <div className="page wrap">
      <div className="sec-head" style={{ marginTop: 34 }}>
        <div>
          <h1 className="h1">Valuation board</h1>
          <p>One company a week, valued with the same eight steps. Each one shows my value range and where the price sat on the day, with no buy or sell view. The dark bar is where I think the value most likely sits, the thin bar runs from a bear case to a bull case, and the dot is the price on the day.</p>
        </div>
      </div>
      <div style={{ display: 'grid', gap: 14 }}>
        {list.length ? list.map(v => (
          <div key={v.id}>
            <ValuationRange v={v} level={2} />
            <p className="note" style={{ margin: '8px 6px 0' }}><a href={'#issue-' + v.issue}>Read the full case in issue {v.issue}</a></p>
          </div>
        )) : <div className="empty glass">No valuations yet.</div>}
      </div>
      <section>
        <div className="sec-head"><div><h2 className="h2">The eight steps behind every valuation</h2></div></div>
        <div className="cards">
          {steps.map(([t, d], i) => (
            <div key={t} className="card glass" style={{ padding: 18 }}>
              <span className="mute" style={{ fontSize: 13 }}>Step {i + 1}</span>
              <h3 style={{ fontSize: 17 }}>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
