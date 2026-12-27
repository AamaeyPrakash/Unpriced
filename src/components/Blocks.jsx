import { Rich, pct, tone } from '../lib/ui.jsx'
import { calls, valuations } from '../data/issues.js'

export function ValuationRange({ v, compact = false, level = 3 }) {
  const H = level === 2 ? 'h2' : 'h3'
  const marks = [v.low, v.high, v.price, v.mid]
  const lo = Math.min(...marks) * 0.9, hi = Math.max(...marks) * 1.04
  const at = n => ((n - lo) / (hi - lo)) * 100
  const gap = ((v.mid / v.price - 1) * 100)
  // Likely range (where I think the value probably sits) inside the wider bear-to-bull range
  const ll = v.likelyLow ?? v.low, lh = v.likelyHigh ?? v.high
  const hasLikely = v.likelyLow != null && v.likelyHigh != null
  const usd = n => '$' + n.toLocaleString()
  return (
    <div className="vrange glass">
      <div className="head">
        <div>
          <div className="kicker">{v.ticker} · valued {v.date} · issue {v.issue}</div>
          <H className="t" style={{ marginTop: 6 }}>{v.name}: my value range against the price</H>
        </div>
      </div>
      <div className="rail" role="img" aria-label={`Valuation ${usd(v.mid)}, likely value ${usd(ll)} to ${usd(lh)}, price ${usd(Math.round(v.price))}${hasLikely ? `, bear case ${usd(v.low)}, bull case ${usd(v.high)}` : ''}`}>
        <div className="track" />
        {hasLikely && <div className="band outer" style={{ left: at(v.low) + '%', width: at(v.high) - at(v.low) + '%' }} />}
        <div className="band" style={{ left: at(ll) + '%', width: at(lh) - at(ll) + '%' }} />
        <div className="mk mid" style={{ left: at(v.mid) + '%' }} title={`Valuation ${usd(v.mid)}`}>{compact ? usd(v.mid) : `Valuation ${usd(v.mid)}`}</div>
        <div className="mk price" style={{ left: at(v.price) + '%' }}>${Math.round(v.price)}</div>
        <div className="tick" style={{ left: at(ll) + '%' }}>{usd(ll)}</div>
        <div className="tick" style={{ left: at(lh) + '%' }}>{usd(lh)}</div>
        {hasLikely && !compact && <div className="tick faint" style={{ left: at(v.low) + '%' }}>{usd(v.low)}</div>}
        {hasLikely && !compact && <div className="tick faint" style={{ left: at(v.high) + '%' }}>{usd(v.high)}</div>}
      </div>
      {!compact && (
        <div className="vlegend">
          <span><i className="lg-band" />{hasLikely ? 'Likely value range' : 'My value range'}</span>
          {hasLikely && <span><i className="lg-band outer" />Bear to bull cases</span>}
          <span><i className="lg-dot" />Price on the day</span>
          <span><i className="lg-tick val" />Valuation</span>
        </div>
      )}
      <div className="vfacts">
        <div><span>Price at call</span><b>${v.price.toFixed(2)}</b></div>
        <div><span>Valuation</span><b style={{ color: 'var(--teal)' }}>${v.mid}</b></div>
        <div><span>Gap to price</span><b>{gap >= 0 ? '+' : '−'}{Math.abs(gap).toFixed(1)}%</b></div>
        <div><span>{hasLikely ? 'Likely range' : 'Range'}</span><b>{usd(ll)}–{usd(lh)}</b></div>
      </div>
      {!compact && <p className="note" style={{ margin: 0 }}>These are my estimates, not price targets or advice.</p>}
      {!compact && (
        <details className="howbuilt" open>
          <summary>How it’s built</summary>
          <ul>
            <li>{v.method}.</li>
            {hasLikely && <li>The bear and bull cases come from the cash-flow model alone.</li>}
            {v.check && <li>Check: {v.check}.</li>}
          </ul>
        </details>
      )}
    </div>
  )
}

const resultPill = r =>
  r === 'right' ? <span className="pill teal status">Right</span>
  : r === 'wrong' ? <span className="pill red status">Wrong</span>
  : r === 'partly' ? <span className="pill status">Partly</span>
  : <span className="pill status"><span className="dot" style={{ color: 'var(--mute)' }} />Open</span>

export function CallsTable({ issue, showResult = true }) {
  const rows = calls.filter(c => issue == null || c.issue === issue)
  const head = ['Event', 'Date', 'Consensus or start', 'My call', 'Confidence', ...(showResult ? ['Result'] : [])]
  return (
    <div className="tw glass">
      <table className="stack">
        <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((c, i) => (
            <tr key={i}>
              <td data-l="Event">{c.event}</td>
              <td data-l="Date">{c.date}</td>
              <td data-l="Consensus" className="wrap-cell">{c.start}</td>
              <td data-l="My call" className="wrap-cell"><strong>{c.call}</strong></td>
              <td data-l="Confidence">{c.conf} <span className="mute">· {Math.round(c.p * 100)}%</span></td>
              {showResult && <td data-l="Result">{resultPill(c.result)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function MarketsTable({ markets, closes }) {
  return (
    <div className="tw glass">
      <table className="fixed-sm">
        <thead><tr><th>Market</th><th>{closes ? `Close (${closes})` : 'Close'}</th><th>Week</th><th>2026</th></tr></thead>
        <tbody>
          {markets.map(g => [
            <tr key={g.group} className="grp"><td colSpan="4">{g.group}</td></tr>,
            ...g.rows.map(r => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td>{r[1]}</td>
                <td className={tone(r[2])}>{pct(r[2])}</td>
                <td className={tone(r[3])}>{pct(r[3])}</td>
              </tr>
            )),
          ])}
        </tbody>
      </table>
    </div>
  )
}

// Prose tables: every cell wraps, nothing scrolls sideways, and rows stack as small cards on narrow screens.
// A column whose cells are all figures is right-aligned.
const isFigure = c => /^[\s*]*(about\s+)?[-−+$€£₹]?\d/i.test(String(c ?? '')) || /^[\s*]*(n\/a|–|—)?[\s*]*$/i.test(String(c ?? ''))
export function SimpleTable({ head, rows }) {
  const num = head.map((_, j) => j > 0 && rows.every(r => isFigure(r[j])))
  const label = j => String(head[j] || '').replace(/\*/g, '')
  return (
    <div className="tw glass">
      <table className="prose-tbl stack">
        <thead><tr>{head.map((h, i) => <th key={i} className={num[i] ? 'num' : undefined}>{h || <span className="sr">Item</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-l={label(j)} className={num[j] ? 'num' : undefined}><Rich text={c} terms={false} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export const findValuation = id => valuations.find(v => v.id === id)
