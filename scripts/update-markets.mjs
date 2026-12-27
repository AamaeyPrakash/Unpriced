// Weekday market candles: adds each finished trading day's open, high, low and close for the
// Nasdaq 100 and S&P 500 to src/data/ndx.json and src/data/spx.json, which the home page charts read.
// Prices come first from EODHD (free plan, key kept as a GitHub secret), then from free public quote
// pages with no key: Yahoo Finance, Nasdaq and Cboe, a month of days each. These pages don't always
// answer GitHub's servers, so the job runs again through the night, and the first run that gets an
// answer fills in every missing day.
// A day is added only if every source that has it agrees on the close.
// Looking back a month means a missed run or a long weekend is filled in by the next run.
// Days already saved are never rewritten.
// Run: node scripts/update-markets.mjs              (writes the files)
//      node scripts/update-markets.mjs --dry-run    (prints what it would add, writes nothing)
//      node scripts/update-markets.mjs --from dir/  (reads saved Yahoo responses dir/ndx.json and dir/spx.json instead of fetching)
//      add --now 2026-12-28T22:00:00Z to pretend it is another time
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const dry = args.includes('--dry-run')
const fromDir = args.includes('--from') ? args[args.indexOf('--from') + 1] : null
const nowArg = args.includes('--now') ? args[args.indexOf('--now') + 1] : null
const now = nowArg ? new Date(nowArg) : new Date()

const INDEXES = [
  { key: 'ndx', name: 'Nasdaq 100', yahoo: '^NDX', nasdaq: 'NDX', eodhd: 'NDX.INDX', file: 'src/data/ndx.json', decimals: 0 },
  { key: 'spx', name: 'S&P 500', yahoo: '^GSPC', nasdaq: 'SPX', eodhd: 'GSPC.INDX', file: 'src/data/spx.json', decimals: 2 },
]
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const num = v => typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[$,\s]/g, ''))

// Node's own fetch first; if a site turns it away, the same request through curl
async function get(url, headers = {}, type = 'json', wait = 25) {
  const h = { 'User-Agent': UA, Accept: 'application/json, text/plain, */*', 'Accept-Language': 'en-US,en;q=0.9', ...headers }
  let body
  try {
    const res = await fetch(url, { headers: h, signal: AbortSignal.timeout(wait * 1000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    body = await res.text()
  } catch (e) {
    const argv = ['-sSL', '--compressed', '--max-time', String(wait), '-w', '\n%{http_code}', ...Object.entries(h).flatMap(([k, v]) => ['-H', `${k}: ${v}`]), url]
    const out = await new Promise(resolve => execFile('curl', argv, { maxBuffer: 1 << 24 }, (err, stdout) => resolve(err ? null : stdout)))
    const code = out && out.slice(out.lastIndexOf('\n') + 1)
    if (!out || code !== '200') throw new Error(`${e.message}; curl ${code || 'failed'}`)
    body = out.slice(0, out.lastIndexOf('\n'))
  }
  return type === 'json' ? JSON.parse(body) : body
}

async function tries(label, fn, n = 3) {
  let last
  for (let i = 0; i < n; i++) {
    try { return await fn() } catch (e) { last = e; console.log(`  ${label}: try ${i + 1} failed (${e.message})`); await sleep(3000 * (i + 1)) }
  }
  throw last
}

// Yahoo Finance daily chart. Asks for a session cookie and crumb first, which Yahoo wants from servers.
let yahooAuth
async function yahooSession() {
  if (yahooAuth !== undefined) return yahooAuth
  yahooAuth = null
  try {
    let cookie = ''
    for (const page of ['https://fc.yahoo.com/', 'https://finance.yahoo.com/quote/%5EGSPC/']) {
      const res = await fetch(page, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, redirect: 'manual', signal: AbortSignal.timeout(20000) })
      cookie = (res.headers.getSetCookie?.() || []).map(c => c.split(';')[0]).filter(c => /^A[13]S?=/.test(c)).join('; ')
      if (cookie) break
    }
    if (cookie) {
      const crumb = await get('https://query2.finance.yahoo.com/v1/test/getcrumb', { Cookie: cookie }, 'text')
      if (crumb && !crumb.includes('<')) yahooAuth = { cookie, crumb: crumb.trim() }
    }
  } catch (e) { console.log(`  Yahoo session: ${e.message}`) }
  return yahooAuth
}
async function fromYahoo(ix) {
  const auth = await yahooSession()
  const json = await tries('Yahoo', () => {
    const host = Math.random() < 0.5 ? 'query1' : 'query2'
    const q = `range=1mo&interval=1d&includePrePost=false${auth ? '&crumb=' + encodeURIComponent(auth.crumb) : ''}`
    return get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ix.yahoo)}?${q}`, auth ? { Cookie: auth.cookie } : {})
  })
  return barsFromChart(json, ix.decimals)
}

// Nasdaq's own historical prices for its indexes and the S&P 500
async function fromNasdaq(ix) {
  const from = new Date(now.getTime() - 35 * 864e5).toISOString().slice(0, 10)
  const json = await tries('Nasdaq', () => get(`https://api.nasdaq.com/api/quote/${ix.nasdaq}/historical?assetclass=index&fromdate=${from}&limit=40`,
    { Origin: 'https://www.nasdaq.com', Referer: 'https://www.nasdaq.com/' }, 'json', 40))
  const rows = json?.data?.tradesTable?.rows
  if (!Array.isArray(rows)) throw new Error('no price table in the response')
  const today = dayIn(now.getTime() / 1000, 'America/New_York')
  const nyHour = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(now)
  return rows.map(r => {
    const [m, d, y] = String(r.date).split('/')
    return [`${y}-${m}-${d}`, num(r.open), num(r.high), num(r.low), num(r.close)]
  }).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && r.slice(1).every(v => v > 0) && (r[0] < today || nyHour >= 17))
    .sort((a, b) => a[0] < b[0] ? -1 : 1)
}

// Cboe's free delayed daily history for the index
async function fromCboe(ix) {
  const json = await tries('Cboe', () => get(`https://cdn.cboe.com/api/global/delayed_quotes/charts/historical/_${ix.nasdaq}.json`, { Origin: 'https://www.cboe.com', Referer: 'https://www.cboe.com/' }))
  const rows = Array.isArray(json?.data) ? json.data : null
  if (!rows) throw new Error('no price list in the response (keys: ' + Object.keys(json || {}).join(', ') + ')')
  const today = dayIn(now.getTime() / 1000, 'America/New_York')
  const nyHour = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(now)
  const out = rows.map(r => [String(r.date).slice(0, 10), num(r.open), num(r.high), num(r.low), num(r.close)])
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && r.slice(1).every(v => v > 0) && (r[0] < today || nyHour >= 17))
    .sort((x, y) => x[0] < y[0] ? -1 : 1)
  if (!out.length && rows.length) throw new Error('could not read the rows (first row keys: ' + Object.keys(rows[0]).join(', ') + ')')
  return out.slice(-30)
}

// EODHD's end-of-day prices, with the free key saved in GitHub as EODHD_API_KEY. The free plan
// allows 20 calls a day, so only the first five runs after the close use it (two calls each).
async function fromEodhd(ix) {
  const key = process.env.EODHD_API_KEY
  const hour = now.getUTCHours()
  if (!key) throw new Error('no key saved')
  if (!fromDir && !nowArg && process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch' && ![22, 23, 0, 1, 2].includes(hour)) throw new Error('saved for the first runs of the night')
  const from = new Date(now.getTime() - 35 * 864e5).toISOString().slice(0, 10)
  const rows = await tries('EODHD', () => get(`https://eodhd.com/api/eod/${ix.eodhd}?api_token=${encodeURIComponent(key)}&fmt=json&period=d&from=${from}`), 2)
  if (!Array.isArray(rows)) throw new Error('no price list in the response')
  const today = dayIn(now.getTime() / 1000, 'America/New_York')
  const nyHour = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(now)
  return rows.map(r => [String(r.date).slice(0, 10), num(r.open), num(r.high), num(r.low), num(r.close)])
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && r.slice(1).every(v => v > 0) && (r[0] < today || nyHour >= 17))
    .sort((x, y) => x[0] < y[0] ? -1 : 1)
}

const SOURCES = [['EODHD', fromEodhd], ['Yahoo', fromYahoo], ['Nasdaq', fromNasdaq], ['Cboe', fromCboe]]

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

// Skip the fetch when both charts already have the latest finished weekday
const nyToday = dayIn(now.getTime() / 1000, 'America/New_York')
const nyHourNow = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(now)
let expect = Date.parse(nyToday + 'T12:00:00Z') - (nyHourNow >= 17 ? 0 : 864e5)
while ([0, 6].includes(new Date(expect).getUTCDay())) expect -= 864e5
const expectDay = new Date(expect).toISOString().slice(0, 10)
if (!fromDir && INDEXES.every(ix => JSON.parse(fs.readFileSync(path.join(root, ix.file), 'utf8')).at(-1)[0] >= expectDay)) {
  console.log(`Both charts already run to ${expectDay}, the latest finished weekday. Nothing to fetch.`)
  process.exit(0)
}

const round = (v, dp) => Math.round(v * 10 ** dp) / 10 ** dp
let changed = 0, failed = 0
for (const ix of INDEXES) {
  const file = path.join(root, ix.file)
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const lastSaved = data.at(-1)
  console.log(`${ix.name}: saved up to ${lastSaved[0]}`)

  // Gather each source's finished days
  const got = {}
  if (fromDir) got.Saved = barsFromChart(JSON.parse(fs.readFileSync(path.join(fromDir, ix.key + '.json'), 'utf8')), 4)
  else for (const [label, fn] of SOURCES) {
    try {
      got[label] = (await fn(ix)).map(r => [r[0], ...r.slice(1).map(v => round(v, 4))])
      console.log(`  ${label}: ${got[label].length} days, latest ${got[label].at(-1)?.[0] ?? 'none'}`)
    } catch (e) { console.log(`  ${label}: not available (${e.message})`) }
  }
  const labels = Object.keys(got)
  if (!labels.length) { console.log('  no source answered, trying again on the next run'); failed++; continue }

  // Running check on the last saved day
  for (const l of labels) {
    const b = got[l].find(r => r[0] === lastSaved[0])
    if (b) console.log(`  ${l} close for ${b[0]}: ${b[4]} (saved ${lastSaved[4]})${Math.abs(lastSaved[4] / b[4] - 1) > 0.0005 ? ' MISMATCH' : ''}`)
  }

  const days = [...new Set(labels.flatMap(l => got[l].map(r => r[0])))].filter(d => d > lastSaved[0]).sort()
  for (const d of days) {
    const seen = labels.map(l => [l, got[l].find(r => r[0] === d)]).filter(([, r]) => r)
    const [first, row] = seen[0]
    const differs = seen.filter(([, r]) => Math.abs(r[4] / row[4] - 1) > 0.001)
    if (differs.length) {
      console.log(`  skipped ${d}: sources disagree on the close (${seen.map(([l, r]) => l + ' ' + r[4]).join(', ')})`)
      break
    }
    const bar = [d, ...row.slice(1).map(v => round(v, ix.decimals))]
    const problem = check(bar, data.at(-1))
    if (problem) {
      console.log(`  skipped ${d}: ${problem} (${bar.slice(1).join(', ')})`)
      break
    }
    data.push(bar)
    changed++
    console.log(`  added ${d} from ${first}${seen.length > 1 ? ', close confirmed by ' + seen.slice(1).map(([l]) => l).join(' and ') : ', no second source for this day'}: open ${bar[1]}, high ${bar[2]}, low ${bar[3]}, close ${bar[4]}`)
  }
  if (!days.length) console.log('  nothing new (weekend, US market holiday, or already up to date)')
  if (data.at(-1) !== lastSaved && !dry) fs.writeFileSync(file, JSON.stringify(data))
}
console.log(dry ? `Dry run: ${changed} new candles, nothing written.` : `${changed} new candles written.`)
// A miss is retried by the next run. Only flag the run as failed once a chart is several weekdays behind.
const behind = INDEXES.map(ix => {
  const last = JSON.parse(fs.readFileSync(path.join(root, ix.file), 'utf8')).at(-1)[0]
  let n = 0
  for (let t = Date.parse(last + 'T12:00:00Z') + 864e5; t < Date.parse(dayIn(now.getTime() / 1000, 'America/New_York') + 'T12:00:00Z'); t += 864e5) if (![0, 6].includes(new Date(t).getUTCDay())) n++
  return n
})
if (failed) console.log(`::warning::No price source answered for ${failed} of the indexes this run.`)
if (!dry && Math.max(...behind) > 3) { console.log('::error::The charts are more than three weekdays behind.'); process.exit(1) }
