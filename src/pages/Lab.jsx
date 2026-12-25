import { useMemo, useRef, useState } from 'react'
import lab from '../data/lab.json'
import { useWidth } from '../lib/ui.jsx'

const releases = {
  cpi: { name: 'Inflation (CPI)', phrase: 'core CPI surprised', long: 'Core CPI, month on month', unit: 'pp', xLabel: 'Surprise vs consensus (percentage points)', fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) + ' pp', hot: 'hotter than expected', cool: 'cooler than expected', small: 0.05 },
  nfp: { name: 'Jobs report', phrase: 'payrolls surprised', long: 'Nonfarm payrolls', unit: 'k', xLabel: 'Surprise vs consensus (thousands of jobs)', fmt: v => (v > 0 ? '+' : '') + Math.round(v) + 'k', hot: 'stronger than expected', cool: 'weaker than expected', small: 15 },
  fomc: { name: 'Fed decision', phrase: 'the Fed surprised markets', long: 'FOMC rate decision', unit: 'bp', xLabel: 'Decision vs what markets priced (basis points)', fmt: v => (v > 0 ? '+' : '') + Math.round(v) + ' bp', hot: 'more hawkish than priced', cool: 'more dovish than priced', small: 2 },
}
// Expected direction after a "hot" surprise (+1 up, -1 down)
const assets = {
  us2y: { say: 'the 2-year yield', name: 'US 2-year yield', bp: true, exp: 1 },
  us10y: { say: 'the 10-year yield', name: 'US 10-year yield', bp: true, exp: 1 },
  dxy: { say: 'the dollar index', name: 'Dollar index', exp: 1 },
  gold: { say: 'gold', name: 'Gold', exp: -1 },
  silver: { say: 'silver', name: 'Silver', exp: -1 },
  btc: { say: 'bitcoin', name: 'Bitcoin', exp: -1 },
  spx: { say: 'the S&P 500', name: 'S&P 500', exp: -1 },
  ndx: { say: 'the Nasdaq 100', name: 'Nasdaq 100', exp: -1 },
  wti: { say: 'oil', name: 'WTI crude', exp: -1 },
}
const fmtMove = (v, bp) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(bp ? 0 : 2) + (bp ? ' bp' : '%')
const mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null)

function Scatter({ pts, rel, a, slope, icpt }) {
  const box = useRef()
  const w = useWidth(box)
  const [hi, setHi] = useState(null)
  const h = Math.min(420, Math.max(260, w * 0.62))
  const pad = { l: 52, r: 14, t: 16, b: 42 }
  const xs = pts.map(p => p.s), ys = pts.map(p => p.y)
  const xm = Math.max(...xs.map(Math.abs), rel.small * 2) * 1.1
  const ym = Math.max(...ys.map(Math.abs), 0.1) * 1.1
  const x = v => pad.l + ((v + xm) / (2 * xm)) * (w - pad.l - pad.r)
  const y = v => pad.t + (1 - (v + ym) / (2 * ym)) * (h - pad.t - pad.b)
  const p = hi != null ? pts[hi] : null
  return (
    <div ref={box} style={{ position: 'relative' }}>
      {w > 0 && (
        <svg width={w} height={h} role="img" aria-label={`Scatter of ${rel.long} surprises against ${assets[a].name} moves`}>
          <rect x={x(0)} y={pad.t} width={x(xm) - x(0)} height={h - pad.t - pad.b} className="f-ink" opacity="0.04" />
          <rect x={x(-xm)} y={pad.t} width={x(0) - x(-xm)} height={h - pad.t - pad.b} className="f-mute" opacity="0.02" />
          <line x1={pad.l} x2={w - pad.r} y1={y(0)} y2={y(0)} className="s-line" strokeWidth="1.5" />
          <line x1={x(0)} x2={x(0)} y1={pad.t} y2={h - pad.b} className="s-line" strokeWidth="1.5" />
          {[-ym / 1.1, -ym / 2.2, ym / 2.2, ym / 1.1].map(t => (
            <text key={t} className="axis" x={pad.l - 8} y={y(t) + 4} textAnchor="end">{fmtMove(t, assets[a].bp)}</text>
          ))}
          <text className="axis" x={x(xm) - 4} y={pad.t + 14} textAnchor="end" style={{ fill: 'var(--ink)' }}>{rel.hot}</text>
          <text className="axis" x={x(-xm) + 4} y={pad.t + 14} style={{ fill: 'var(--mute)' }}>{rel.cool}</text>
          <text className="axis" x={x(-xm / 1.1)} y={h - 22} textAnchor="middle">{rel.fmt(-xm / 1.1)}</text>
          <text className="axis" x={x(0)} y={h - 22} textAnchor="middle">0</text>
          <text className="axis" x={x(xm / 1.1)} y={h - 22} textAnchor="middle">{rel.fmt(xm / 1.1)}</text>
          <text className="axis" x={(pad.l + w - pad.r) / 2} y={h - 4} textAnchor="middle">{rel.xLabel}</text>
          {slope != null && <line x1={x(-xm)} x2={x(xm)} y1={y(icpt - slope * xm)} y2={y(icpt + slope * xm)} className="s-ink" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="6 4" />}
          {pts.map((q, i) => (
            <circle key={q.d} cx={x(q.s)} cy={y(q.y)} r={hi === i ? 7 : 5}
              className={q.s > 0 ? 'f-ink s-bg' : q.s < 0 ? 'f-bg s-ink' : 'f-line s-bg'} fillOpacity={hi === i ? 1 : 0.7}
              strokeWidth="1.5" tabIndex="0"
              onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} onFocus={() => setHi(i)} onBlur={() => setHi(null)} onClick={() => setHi(i)}>
              <title>{q.d}</title>
            </circle>
          ))}
        </svg>
      )}
      <p className="note" style={{ margin: '4px 4px 0', minHeight: '1.5em' }}>
        {p ? <>On <strong>{new Date(p.d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</strong>, {rel.name} came in at {p.act} against {p.con} expected ({rel.fmt(p.s)}). {assets[a].name}: {fmtMove(p.y, assets[a].bp)}.</>
          : 'Tap or hover over a dot to see that release.'}
      </p>
    </div>
  )
}

export default function Lab() {
  const [r, setR] = useState('cpi')
  const [a, setA] = useState('us2y')
  const [win, setWin] = useState('day')
  const rel = releases[r]
  const key = win === 'day' ? a : a + '_w'
  const pts = useMemo(() => lab[r].filter(e => e.s != null && e[key] != null).map(e => ({ ...e, y: e[key] })), [r, key])

  const st = useMemo(() => {
    const surprised = pts.filter(p => Math.abs(p.s) >= rel.small)
    const same = surprised.filter(p => Math.sign(p.y) === Math.sign(p.s) * assets[a].exp).length
    const hot = mean(pts.filter(p => p.s >= rel.small).map(p => p.y))
    const cool = mean(pts.filter(p => p.s <= -rel.small).map(p => p.y))
    const inl = mean(pts.filter(p => Math.abs(p.s) < rel.small).map(p => Math.abs(p.y)))
    const big = mean(surprised.map(p => Math.abs(p.y)))
    const mx = mean(pts.map(p => p.s)), my = mean(pts.map(p => p.y))
    const cov = pts.reduce((s, p) => s + (p.s - mx) * (p.y - my), 0), vx = pts.reduce((s, p) => s + (p.s - mx) ** 2, 0)
    const slope = vx ? cov / vx : null
    return { n: pts.length, k: surprised.length, same, hot, cool, inl, big, slope, icpt: slope != null ? my - slope * mx : null }
  }, [pts, rel, a])

  const bp = assets[a].bp
  const unitStep = r === 'cpi' ? 0.1 : r === 'nfp' ? 100 : 25
  const insight = st.k
    ? `When ${rel.phrase}, ${assets[a].say} moved the usual way in ${st.same} of ${st.k} cases (${Math.round((st.same / st.k) * 100)}%). ${st.slope != null ? `On average it moved about ${fmtMove(st.slope * unitStep, bp)} per ${rel.fmt(unitStep).replace('+', '')} of surprise over the ${win === 'day' ? 'day' : 'week'}.` : ''}`
    : 'Not enough surprises in this set to say much.'

  return (
    <div className="page wrap">
      <div className="sec-head" style={{ marginTop: 34 }}>
        <div>
          <h1 className="h1">How markets react to big US data releases</h1>
          <p>Three US releases move markets more than almost anything else: the monthly inflation report (CPI), the monthly jobs report and the Fed’s interest-rate decisions. This page shows how gold, bitcoin, bond yields, the dollar, stocks and oil moved after 60 inflation reports, 60 jobs reports and 41 Fed decisions from late 2021 to December 2026. It is the record behind the forecasts in each issue.</p>
        </div>
      </div>
      <ol className="howto">
        <li><b>Pick a release and a market</b> with the buttons, for example inflation and gold.</li>
        <li><b>Each dot is one release.</b> Further right means the figure came in higher than economists expected, further left means lower.</li>
        <li><b>Higher up means that market rose</b> on the day (or over the week), lower means it fell. The sentence above the chart sums up the pattern.</li>
      </ol>
      <div className="lab">
        <div className="controls glass">
          <label>Release
            <div className="chips" role="group">{Object.entries(releases).map(([k, v]) => <button key={k} className="chip" aria-pressed={r === k} onClick={() => setR(k)}>{v.name}</button>)}</div>
          </label>
          <label>Market
            <div className="chips" role="group">{Object.entries(assets).map(([k, v]) => <button key={k} className="chip" aria-pressed={a === k} onClick={() => setA(k)}>{v.name.replace('US ', '')}</button>)}</div>
          </label>
          <label>Window
            <div className="chips" role="group">
              <button className="chip" aria-pressed={win === 'day'} onClick={() => setWin('day')}>Release day</button>
              <button className="chip" aria-pressed={win === 'week'} onClick={() => setWin('week')}>Week</button>
            </div>
          </label>
        </div>
        <div className="plot glass">
          <p className="insight">{insight}</p>
          <Scatter pts={pts} rel={rel} a={a} slope={st.slope} icpt={st.icpt} />
          <div className="stats">
            <div className="stat"><b>{st.k ? `${st.same}/${st.k}` : '–'}</b><span>moved the expected way</span></div>
            <div className="stat"><b className="num">{st.hot != null ? fmtMove(st.hot, bp) : '–'}</b><span>average move, {rel.hot}</span></div>
            <div className="stat"><b className="num">{st.cool != null ? fmtMove(st.cool, bp) : '–'}</b><span>average move, {rel.cool}</span></div>
            <div className="stat"><b className="num">{st.inl != null && st.big != null ? (st.big / st.inl).toFixed(1) + '×' : '–'}</b><span>size of moves on surprises vs in-line releases</span></div>
          </div>
          <p className="note" style={{ margin: 0 }}>“The usual way” and “expected way” mean the reaction you would expect through interest rates: after a hot or strong reading, yields and the dollar up, and gold, silver, bitcoin, stocks and oil down. Good economic news can still lift stocks, so treat stock results with care. In line means within {rel.fmt(rel.small).replace('+', '')} of consensus. Consensus figures come from Reuters polls and economic calendars, actual figures from first prints. Moves use daily closing prices, so they include the rest of that day’s news.</p>
        </div>
      </div>
    </div>
  )
}
