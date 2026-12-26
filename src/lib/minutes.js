// Reading time for an issue, about 230 words a minute. Worked out when the site is built,
// so the home page and archive can show it without loading the whole issue.
export function readingMinutes(issue) {
  const words = [issue.call, ...issue.blocks.flatMap(b => [b.text || '', ...(b.items || [])])].join(' ').split(/\s+/).length
  return Math.max(1, Math.round(words / 230))
}
