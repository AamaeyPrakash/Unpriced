// Daily home page headline: reads the feeds in content/headline-rules.mjs, picks the
// best story for the blog and writes it to content/headline.md.
// Run: node scripts/pick-headline.mjs            (writes the file)
//      node scripts/pick-headline.mjs --dry-run  (prints the top stories, writes nothing)
//      node scripts/pick-headline.mjs --from items.json --dry-run  (scores saved items instead of fetching)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { default: rules } = await import(path.join(root, 'content/headline-rules.mjs'))
const outFile = path.join(root, 'content/headline.md')
const args = process.argv.slice(2)
const dry = args.includes('--dry-run')
const fromFile = args.includes('--from') ? args[args.indexOf('--from') + 1] : null
const nowArg = args.includes('--now') ? args[args.indexOf('--now') + 1] : null
const now = nowArg ? new Date(nowArg) : new Date()

const decode = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim()
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? decode(m[1]) : '' }

export function parseFeed(xml, feed) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []
  return blocks.map(b => {
    const atomLink = b.match(/<link[^>]*href="([^"]+)"/i)
    const cats = [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(m => decode(m[1]))
    return {
      title: tag(b, 'title'),
      link: tag(b, 'link') || (atomLink ? atomLink[1] : ''),
      date: tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'),
      categories: cats,
      outlet: feed.outlet,
      weight: feed.weight ?? 1,
    }
  }).filter(i => i.title && i.link)
}

async function fetchFeed(feed) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 20000)
  try {
    const r = await fetch(feed.url, { signal: ctl.signal, headers: { 'User-Agent': 'UnpricedHeadline/1.0 (RSS reader)', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return parseFeed(await r.text(), feed)
  } finally { clearTimeout(t) }
}

const STOP = new Set('the a an and or of to in on for at by with from as is are was were be its it this that after over into up down amid new says say than more most how why what who'.split(' '))
const words = s => new Set(s.toLowerCase().replace(/[^a-z0-9&$% ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)))
const overlap = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)) }

export function score(items) {
  const cutoff = now.getTime() - rules.maxAgeHours * 3600e3
  const has = (text, list) => list.find(w => text.includes(w.toLowerCase()))
  const fresh = []
  const dropped = []
  for (const it of items) {
    const t = Date.parse(it.date)
    const hay = ` ${it.title} ${it.categories.join(' ')} ${it.link} `.toLowerCase()
    if (!Number.isFinite(t) || t < cutoff || t > now.getTime() + 3600e3) { dropped.push([it, 'too old or undated']); continue }
    const s = has(hay, rules.skip); if (s) { dropped.push([it, `skipped: "${s.trim()}"`]); continue }
    const a = has(hay, rules.noAdvice); if (a) { dropped.push([it, `reads like advice: "${a}"`]); continue }
    fresh.push({ ...it, time: t, w: words(it.title) })
  }
  for (const it of fresh) {
    const text = ` ${it.title.toLowerCase()} `
    const hits = rules.topics.filter(tp => tp.words.some(w => text.includes(w.toLowerCase())))
    const others = new Set(fresh.filter(o => o !== it && o.outlet !== it.outlet && overlap(it.w, o.w) >= 0.4).map(o => o.outlet))
    const ageHours = (now.getTime() - it.time) / 3600e3
    it.topics = hits.map(h => h.name)
    it.sameStory = [...others]
    it.score = Math.round((hits.reduce((s, h) => s + h.points, 0) + (others.size ? rules.sameStoryPoints : 0) + Math.max(0, 2 - ageHours / 6)) * it.weight * 10) / 10
  }
  fresh.sort((a, b) => b.score - a.score || b.time - a.time)
  return { ranked: fresh, dropped }
}

function readCurrent() {
  try { return fs.readFileSync(outFile, 'utf8') } catch { return '' }
}

const yaml = s => JSON.stringify(s) // quoted, so colons and quotes in headlines are safe

async function main() {
  const current = readCurrent()
  if (/^pinned:\s*(yes|true)\s*$/mi.test(current) && !dry) { console.log('Headline is pinned by hand, leaving it.'); return }

  let items = []
  if (fromFile) items = JSON.parse(fs.readFileSync(fromFile, 'utf8'))
  else {
    const results = await Promise.allSettled(rules.feeds.map(fetchFeed))
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') { items.push(...r.value); console.log(`ok    ${rules.feeds[i].outlet}: ${r.value.length} stories`) }
      else console.log(`fail  ${rules.feeds[i].outlet}: ${r.reason?.message || r.reason}`)
    })
  }
  const { ranked, dropped } = score(items)
  console.log(`\n${items.length} stories read, ${ranked.length} kept, ${dropped.length} dropped.\n`)
  ranked.slice(0, 8).forEach((it, i) => console.log(`${i + 1}. [${it.score}] ${it.title} (${it.outlet})${it.topics.length ? ' · ' + it.topics.join(', ') : ''}${it.sameStory.length ? ' · also in ' + it.sameStory.join(', ') : ''}`))
  const win = ranked[0]
  if (!win || win.score < rules.minScore) { console.log(`\nNo story reached ${rules.minScore} points, so the current headline stays.`); return }
  console.log(`\nPicked: ${win.title} (${win.outlet})`)
  if (dry) return
  const day = now.toISOString().slice(0, 10)
  const md = `---\ndate: ${day}\nheadline: ${yaml(win.title)}\nsource: ${yaml(win.outlet)}\nurl: ${win.link}\nkind: news\n---\n`
  fs.writeFileSync(outFile, md)
  console.log('Wrote content/headline.md')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch(e => { console.error(e); process.exit(0) })
