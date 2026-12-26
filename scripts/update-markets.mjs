// Weekday market candles: adds each finished trading day's open, high, low and close for the
// Nasdaq 100 and S&P 500 to src/data/ndx.json and src/data/spx.json, which the home page charts read.
// Prices come from Yahoo Finance's public daily chart data (no key needed). It looks back a month,
// so a missed run or a long weekend is filled in by the next run. Days already saved are never rewritten.
// Run: node scripts/update-markets.mjs              (writes the files)
//      node scripts/update-markets.mjs --dry-run    (prints what it would add, writes nothing)
//      node scripts/update-markets.mjs --from dir/  (reads saved responses dir/ndx.json and dir/spx.json instead of fetching)
//      add --now 2026-12-28T22:00:00Z to pretend it is another time
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const dry = args.includes('--dry-run')
const fromDir = args.includes('--from') ? args[args.indexOf('--from') + 1] : null
const nowArg = args.includes('--now') ? args[args.indexOf('--now') + 1] : null
const now = nowArg ? new Date(nowArg) : new Date()

const INDEXES = [
  { key: 'ndx', name: 'Nasdaq 100', symbol: '^NDX', file: 'src/data/ndx.json', decimals: 0 },
  { key: 'spx', name: 'S&P 500', symbol: '^GSPC', file: 'src/data/spx.json', decimals: 2 },
]
const HOSTS = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function fetchChart(symbol) {
  let last
  for (let attempt = 0; attempt < 4; attempt++) {
    const host = HOSTS[attempt % HOSTS.length]
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d&includePrePost=false`
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', Accept: 'application/json' } })
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${host}`)
      return await res.json()
    } catch (e) {
      last = e
      console.log(`  ${symbol}: try ${attempt + 1} failed (${e.message})`)
      await sleep(5000 * (attempt + 1))
    }
  }
  throw last
}

// The day a bar belongs to, in the exchange's own time zone (New York)
const dayIn = (ts, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts * 1000))

export function barsFromChart(json, decimals, when = now) {
  const r = json?.chart?.result?.[0]
  if (!r) throw new Error('No chart data in the response' + (json?.chart?.error ? `: ${json.chart.error.description}` : ''))
  const tz = r.meta?.exchangeTimezoneName || 'America/New_York'
  const q = r.indicators?.quote?.[0] || {}
  const today = dayIn(when.getTime() / 1000, tz)
  const sessionEnd = r.meta?.currentTradingPeriod?.regular?.end
  const sessionDay = sessionEnd ? dayIn(sessionEnd, tz) : null
  const round = v => Math.round(v * 10 ** decimals) / 10 ** decimals
  const out = []
  for (let i = 0; i < (r.timestamp || []).length; i++) {
    const vals = [q.open?.[i], q.high?.[i], q.low?.[i], q.close?.[i]]
    if (vals.some(v => typeof v !== 'number' || !Number.isFinite(v) || v <= 0)) continue
    const d = dayIn(r.timestamp[i], tz)
    if (d > today) continue
    // Today's bar counts only once the session has closed, with 15 minutes to spare
    if (d === today) {
      const closed = sessionDay === d ? when.getTime() / 1000 > sessionEnd + 900 : false
      if (!closed) continue
    }
    out.push([d, ...vals.map(round)])
  }
  return out
}

function check(row, prev) {
  const [, o, h, l, c] = row
  if (h < Math.max(o, c) - 1e-6 || l > Math.min(o, c) + 1e-6) return 'high or low sits inside the open-close range'
  if (prev && Math.abs(c / prev[4] - 1) > 0.15) return `close moved more than 15% from ${prev[0]}`
  return null
}

let changed = 0
for (const ix of INDEXES) {
  const file = path.join(root, ix.file)
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const lastDay = data.at(-1)[0]
  const json = fromDir ? JSON.parse(fs.readFileSync(path.join(fromDir, ix.key + '.json'), 'utf8')) : await fetchChart(ix.symbol)
  const bars = barsFromChart(json, ix.decimals)
  console.log(`${ix.name}: saved up to ${lastDay}; source has ${bars.length} finished days, latest ${bars.at(-1)?.[0] ?? 'none'}`)

  // Days already saved: compare closes as a running check on the source
  for (const b of bars) {
    const saved = data.find(r => r[0] === b[0])
    if (saved && Math.abs(saved[4] / b[4] - 1) > 0.0005) console.log(`  warning: ${b[0]} close saved as ${saved[4]}, source now says ${b[4]}`)
  }

  const fresh = bars.filter(b => b[0] > lastDay)
  for (const b of fresh) {
    const problem = check(b, data.at(-1))
    if (problem) {
      console.log(`  skipped ${b[0]}: ${problem} (${b.slice(1).join(', ')})`)
      break
    }
    data.push(b)
    changed++
    console.log(`  added ${b[0]}: open ${b[1]}, high ${b[2]}, low ${b[3]}, close ${b[4]}`)
  }
  if (!fresh.length) console.log('  nothing new (weekend, US market holiday, or already up to date)')
  if (fresh.length && !dry) fs.writeFileSync(file, JSON.stringify(data))
}
console.log(dry ? `Dry run: ${changed} new candles, nothing written.` : `${changed} new candles written.`)
