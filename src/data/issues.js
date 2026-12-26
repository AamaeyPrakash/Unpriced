// Every issue comes from a Markdown file in content/issues/. Add a file there and the
// build picks it up: nothing in this file needs editing. See README.md, "Writing an issue".
// The build splits each file in two (see vite.config.js): the summary every page needs is
// loaded up front, and the full text loads only when someone opens that issue.
const metas = import.meta.glob('../../content/issues/*.md', { query: '?issue-meta', import: 'default', eager: true })
const bodies = import.meta.glob('../../content/issues/*.md', { query: '?issue-body', import: 'default' })

const parsed = Object.entries(metas)
  .map(([path, m]) => ({ ...m, body: bodies[path] }))
  .filter(p => Number.isFinite(p.issue.number))
  .sort((a, b) => b.issue.number - a.issue.number)

// Newest first. Each issue has its summary fields; the full text comes from loadIssue.
export const issues = parsed.map(p => p.issue)
// Forecast calls from every issue's ```calls block. result: null (open), 'right', 'wrong', 'partly'
export const calls = parsed.slice().reverse().flatMap(p => p.calls)
// Valuation calls from every issue's ```valuation block
export const valuations = parsed.slice().reverse().flatMap(p => p.valuations)

// The whole issue (summary plus text). The same promise is kept, so each issue loads once.
// status/value let React read a promise that has already finished without waiting.
const cache = new Map()
export function loadIssue(issue) {
  let p = cache.get(issue.id)
  if (!p) {
    const load = parsed.find(x => x.issue.id === issue.id)?.body
    p = (load ? load() : Promise.resolve({ blocks: [], markets: [] })).then(body => {
      const full = { ...issue, ...body }
      p.status = 'fulfilled'
      p.value = full
      return full
    })
    cache.set(issue.id, p)
  }
  return p
}

export const author = {
  name: 'Aamaey Prakash',
  linkedin: 'https://www.linkedin.com/in/aamaey-prakash',
  email: 'aamaey.prakash@nyu.edu',
  bio: 'A student at NYU Abu Dhabi with an interest in finance, writing one careful look at markets in the US, the Gulf and India every Sunday.',
}
