import { useRef, useState } from 'react'
import ndx from '../data/ndx.json'
import { useSize } from '../lib/ui.jsx'

const fmt = n => n.toLocaleString('en-US')
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// ndx.json gains a candle every weekday. Issue 1's figure stays at 1 October to 18 December.
const issue1 = ndx.filter(r => r[0] <= '2026-12-18')

// Daily candles. Issue 1's Nasdaq 100 chart by default; pass data and name for another index.
// marks draws the October high and 15 December low lines used in issue 1.
export default function Candles({ compact = false, fill = false, caption, data = issue1, name = 'Nasdaq 100', marks = true, legend = true }) {
  const box = useRef()
  const { w, h: bh } = useSize(box)
  const [hi, setHi] = useState(null)
  const h = fill && bh > 200 ? bh : compact ? Math.max(220, Math.min(360, w * 0.62)) : Math.max(240, Math.min(420, w * 0.56))
  const pad = { l: compact ? 6 : 8, r: compact ? 6 : 52, t: 14, b: compact ? 10 : 28 }
  const lows = data.map(r => r[3]), highs = data.map(r => r[2])
  const lo = Math.min(...lows) * 0.995, top = Math.max(...highs) * 1.005
  const iw = Math.max(10, w - pad.l - pad.r), ih = h - pad.t - pad.b
  const step = iw / data.length
  const x = i => pad.l + step * i + step / 2
  const y = v => pad.t + ih * (1 - (v - lo) / (top - lo))
  const octHigh = Math.max(...data.filter(r => r[0] < '2026-11-01').map(r => r[4]))
  const decLow = (data.find(r => r[0] === '2026-12-15') || data[0])[4]
  const cw = Math.max(1.5, step * 0.62)
  const tstep = (top - lo) > 3000 ? 1000 : (top - lo) > 600 ? 200 : 100
  const ticks = []
  for (let t = Math.ceil(lo / tstep) * tstep; t < top; t += tstep) ticks.push(t)
  const months = data.map((r, i) => [r[0], i]).filter(([d], i) => i === 0 || d.slice(5, 7) !== data[i - 1][0].slice(5, 7))

  const move = e => {
    const r = box.current.getBoundingClientRect()
    const px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left
    const i = Math.max(0, Math.min(data.length - 1, Math.floor((px - pad.l) / step)))
    setHi(i)
  }
  const cur = hi != null ? data[hi] : data[data.length - 1]
  const chg = hi != null && hi > 0 ? (cur[4] / data[hi - 1][4] - 1) * 100 : (cur[4] / data[data.length - 2][4] - 1) * 100

  return (
    <div className={'chart-wrap' + (fill ? ' fill-wrap' : '')}>
      {legend && <div className="chart-legend" aria-live="polite">
        <span><b style={{ color: 'var(--ink)' }}>{day(cur[0])}</b> · close {fmt(cur[4])} <span>{chg >= 0 ? '+' : '−'}{Math.abs(chg).toFixed(2)}%</span></span>
      </div>}
      <div ref={box} className={(fill ? 'fill ' : '') + 'chart-focus'} tabIndex="0" aria-label={name + ' chart. Use the left and right arrow keys to step through the days.'}
        onKeyDown={e => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            setHi(v => Math.max(0, Math.min(data.length - 1, (v ?? data.length - 1) + (e.key === 'ArrowLeft' ? -1 : 1))))
          } else if (e.key === 'Escape') setHi(null)
        }}
        onBlur={() => setHi(null)} onMouseMove={move} onMouseLeave={() => setHi(null)} onTouchStart={move} onTouchMove={move}>
        {w > 0 && (
          <svg width={w} height={h} style={fill ? { position: 'absolute', inset: 0 } : undefined} role="img" aria-label={name + ' daily candles, ' + longDay(data[0][0]) + ' to ' + longDay(data.at(-1)[0])}>
            {!compact && ticks.map(t => (
              <g key={t}>
                <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className="s-line" />
                <text className="axis" x={w - pad.r + 8} y={y(t) + 4}>{tstep >= 1000 ? (t / 1000).toFixed(0) + 'k' : fmt(t)}</text>
              </g>
            ))}
            {!compact && months.map(([d, i]) => (
              <text key={d} className="axis" x={x(i)} y={h - 8}>{new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}</text>
            ))}
            {marks && <line x1={pad.l} x2={w - pad.r} y1={y(octHigh)} y2={y(octHigh)} className="s-mute" strokeDasharray="2 4" />}
            {marks && <line x1={pad.l} x2={w - pad.r} y1={y(decLow)} y2={y(decLow)} className="s-mute" strokeDasharray="7 5" />}
            {data.map((r, i) => {
              const upd = r[4] >= r[1]
              const yo = y(r[1]), yc = y(r[4])
              return (
                <g key={r[0]} opacity={hi == null || hi === i ? 1 : 0.55}>
                  <line x1={x(i)} x2={x(i)} y1={y(r[2])} y2={y(r[3])} className={upd ? 's-up' : 's-down'} strokeWidth="1.2" />
                  <rect x={x(i) - cw / 2} width={cw} y={Math.min(yo, yc)} height={Math.max(1, Math.abs(yc - yo))} rx="1" className={upd ? 'f-up' : 'f-down'} />
                </g>
              )
            })}
            {hi != null && <line x1={x(hi)} x2={x(hi)} y1={pad.t} y2={h - pad.b} className="s-ink" strokeOpacity="0.25" />}
          </svg>
        )}
      </div>
      {caption && <p className="note" style={{ margin: '8px 8px 2px' }}>{caption}</p>}
    </div>
  )
}
