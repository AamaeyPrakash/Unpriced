import { memo, use } from 'react'
import Issue from './Issue.jsx'
import { termRe, lookup } from '../lib/glossary.js'
import { setTermMatcher } from '../lib/ui.jsx'
import { loadIssue } from '../data/issues.js'

// Loads with the first issue page someone opens: the issue view, the glossary for the
// dotted terms, and that issue's text.
setTermMatcher({ termRe, lookup })

// memo: the article doesn't redraw when something elsewhere changes, like a glossary pop-up opening
const Page = memo(Issue)

export default function IssueRoute({ issue, ...props }) {
  const full = use(loadIssue(issue))
  return <Page issue={full} {...props} />
}
