// The big headline at the top of the home page comes from content/headline.md.
// The daily job (scripts/pick-headline.mjs) writes it from the news feeds; you can also
// write it yourself and add "pinned: yes" so the job leaves it alone.
import { frontMatter } from '../lib/markdown.js'
import src from '../../content/headline.md?raw'

const [meta, body] = frontMatter(src)
const unq = v => { const s = (v || '').trim(); if (s.startsWith('"')) { try { return JSON.parse(s) } catch { /* fall through */ } } return s }
export const headline = {
  date: unq(meta.date),
  title: unq(meta.headline),
  link: unq(meta.link),
  source: unq(meta.source),
  url: unq(meta.url),
  text: body.trim() ? body.trim().split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ')) : [],
}
