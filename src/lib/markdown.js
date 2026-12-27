// Turns one issue file (content/issues/*.md) into the issue object the site uses.
// The format is described in README.md, under "Writing an issue".

const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const confP = { high: 0.85, 'medium-high': 0.72, medium: 0.6, 'medium-low': 0.4, low: 0.25 }
const results = ['right', 'wrong', 'partly']

export function frontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return [{}, src]
  const meta = {}
  let listKey = null
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue
    const item = line.match(/^\s*-\s+(.*)$/)
    if (item && listKey) { meta[listKey].push(item[1].trim()); continue }
    const kv = line.match(/^([A-Za-z][\w-]*)\s*:\s*(.*)$/)
    if (!kv) continue
    const [, k, v] = kv
    if (v.trim() === '') { listKey = k; meta[k] = [] } else { listKey = null; meta[k] = v.trim() }
  }
  return [meta, src.slice(m[0].length)]
}

const cells = line => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())
const num = v => (/^[+-−]?\d+(\.\d+)?%$/.test(v) ? parseFloat(v.replace('−', '-')) : v)

function parseMarkets(body) {
  const groups = []
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim()) continue
    const g = line.match(/^#+\s*(.+)$/)
    if (g) { groups.push({ group: g[1].trim(), rows: [] }); continue }
    if (!groups.length) groups.push({ group: '', rows: [] })
    const [name, level, week, ytd] = cells(line)
    groups.at(-1).rows.push([name, level, num(week), num(ytd)])
  }
  return groups
}

function parseCalls(body, issue) {
  return body.split(/\r?\n/).filter(l => l.trim()).map(line => {
    const [date, event, start, call, conf = '', result = ''] = cells(line)
    const r = result.toLowerCase()
    return { issue, date, event, start, call, conf, p: confP[conf.toLowerCase()] ?? 0.6, result: results.includes(r) ? r : null }
  })
}

function parseKeyValues(body) {
  const o = {}
  for (const line of body.split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+)\s*:\s*(.*)$/)
    if (kv) o[kv[1]] = kv[2].trim()
  }
  return o
}

function parseValuation(body, issue) {
  const o = parseKeyValues(body)
  const n = k => parseFloat(String(o[k] || '').replace(/[$,]/g, ''))
  return {
    id: o.id, issue, ticker: o.ticker, name: o.name, date: o.date,
    // bear/base/bull are the case names; low/mid/high still work for older files
    price: n('price'), low: n(o.bear ? 'bear' : 'low'), mid: n(o.base ? 'base' : 'mid'), high: n(o.bull ? 'bull' : 'high'),
    likelyLow: o['likely-low'] ? n('likely-low') : null, likelyHigh: o['likely-high'] ? n('likely-high') : null,
    method: o.method || '',
    check: o.check || '',
    marks: (o.marks || '').split(';').map(s => s.split('=')).filter(p => p.length === 2)
      .map(([t, v]) => ({ t: t.trim(), v: parseFloat(v.replace(/[$,]/g, '')) })),
  }
}

// {{nasdaq-chart | caption}}  or  {{figure img/file.png 2000x1000 | alt text | caption}}
function parseTag(inner) {
  const parts = inner.split('|').map(s => s.trim())
  const head = parts[0].split(/\s+/)
  if (head[0] === 'nasdaq-chart') return { type: 'candles', caption: parts[1] || '' }
  if (head[0] === 'figure') {
    const size = (head[2] || '').match(/^(\d+)x(\d+)$/)
    return { type: 'figure', src: head[1], w: size ? +size[1] : undefined, h: size ? +size[2] : undefined, alt: parts[1] || '', caption: parts[2] || '' }
  }
  return { type: 'p', text: `[Unknown tag: ${head[0]}]` }
}

export function parseIssue(src, file = '') {
  const [meta, body] = frontMatter(src.replace(/\r\n/g, '\n'))
  const number = parseInt(meta.number, 10)
  const issue = {
    id: `issue-${number}`,
    number,
    file,
    draft: /^(yes|true)$/i.test(meta.draft || ''),
    title: meta.title || 'Untitled',
    week: meta.week || '',
    closes: meta.closes || '',
    published: meta.date || '',
    tags: (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean),
    call: meta.call || '',
    brief: Array.isArray(meta.brief) ? meta.brief : [],
    markets: [],
    blocks: [],
  }
  const calls = []
  const valuations = []

  // Split into chunks: fenced blocks stay whole, everything else splits on blank lines.
  const chunks = []
  const lines = body.split('\n')
  let buf = []
  const flush = () => { if (buf.join('').trim()) chunks.push({ text: buf.join('\n') }); buf = [] }
  for (let i = 0; i < lines.length; i++) {
    const fence = lines[i].match(/^```\s*([\w-]+)?\s*$/)
    if (fence) {
      flush()
      const inner = []
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) inner.push(lines[i])
      chunks.push({ fence: (fence[1] || '').toLowerCase(), text: inner.join('\n') })
    } else if (!lines[i].trim()) flush()
    else buf.push(lines[i])
  }
  flush()

  let afterRule = false
  for (const c of chunks) {
    const B = issue.blocks
    if (c.fence === 'markets') { issue.markets = parseMarkets(c.text); B.push({ type: 'markets' }); continue }
    if (c.fence === 'calls') { calls.push(...parseCalls(c.text, number)); B.push({ type: 'calls', issue: number }); continue }
    if (c.fence === 'valuation') { const v = parseValuation(c.text, number); valuations.push(v); B.push({ type: 'valuation', ref: v.id }); continue }
    if (c.fence !== undefined) { B.push({ type: 'p', text: c.text }); continue }

    const t = c.text.trim()
    const ls = t.split('\n')
    let m
    if (/^-{3,}$/.test(t)) { afterRule = true; continue }
    if ((m = t.match(/^#{1,3}\s+(.+?)(?:\s*\{#([\w-]+)\})?$/)) && ls.length === 1) {
      B.push({ type: 'h2', id: m[2] || slug(m[1]), text: m[1] }); continue
    }
    if ((m = t.match(/^\{\{([\s\S]+)\}\}$/))) { B.push(parseTag(m[1].replace(/\s*\n\s*/g, ' '))); continue }
    if (ls.every(l => /^\s*[-*]\s+/.test(l) || /^\s{2,}\S/.test(l))) {
      const items = []
      for (const l of ls) /^\s*[-*]\s+/.test(l) ? items.push(l.replace(/^\s*[-*]\s+/, '')) : (items[items.length - 1] += ' ' + l.trim())
      B.push({ type: 'list', items }); continue
    }
    if (ls.length >= 2 && ls.every(l => l.trim().startsWith('|')) && /^\|?\s*:?-{2,}/.test(ls[1].trim())) {
      const head = cells(ls[0])
      B.push({ type: 'table', cls: 'num', head, rows: ls.slice(2).map(cells) }); continue
    }
    if (afterRule) { B.push({ type: 'disclaimer', text: ls.join(' ') }); continue }
    if ((m = t.match(/^([\s\S]*?)\s*\{\.note\}$/))) { B.push({ type: 'note', text: m[1].replace(/\n/g, ' ') }); continue }
    if (ls.length === 2 && ls[0].length < 40 && ls[1].length < 40 && !/[.!?]$/.test(ls[1])) {
      B.push({ type: 'signoff', text: ls[0], name: ls[1] }); continue
    }
    B.push({ type: 'p', text: ls.join(' ') })
  }
  return { issue, calls, valuations }
}
