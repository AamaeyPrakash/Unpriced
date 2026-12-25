// Every issue comes from a Markdown file in content/issues/. Add a file there and the
// build picks it up: nothing in this file needs editing. See README.md, "Writing an issue".
import { parseIssue } from '../lib/markdown.js'

const files = import.meta.glob('../../content/issues/*.md', { query: '?raw', import: 'default', eager: true })

const parsed = Object.entries(files)
  .map(([path, src]) => parseIssue(src, path.split('/').pop()))
  .filter(p => Number.isFinite(p.issue.number))
  .sort((a, b) => b.issue.number - a.issue.number)

// Newest first
export const issues = parsed.map(p => p.issue)
// Forecast calls from every issue's ```calls block. result: null (open), 'right', 'wrong', 'partly'
export const calls = parsed.slice().reverse().flatMap(p => p.calls)
// Valuation calls from every issue's ```valuation block
export const valuations = parsed.slice().reverse().flatMap(p => p.valuations)

export const author = {
  name: 'Aamaey Prakash',
  linkedin: 'https://www.linkedin.com/in/aamaey-prakash',
  email: 'aamaey.prakash@nyu.edu',
  bio: 'A student at NYU Abu Dhabi with an interest in finance, writing one careful look at markets in the US, the Gulf and India every Sunday.',
}
