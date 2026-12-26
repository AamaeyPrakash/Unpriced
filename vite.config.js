import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { parseIssue } from './src/lib/markdown.js'
import { readingMinutes } from './src/lib/minutes.js'

// base './' keeps every path relative, so the build works on any static host or in a subfolder.
// TEST_BUNDLE=1 makes a single-file build used only by the automated tests.
const test = !!process.env.TEST_BUNDLE

// Issues are read at build time. Each Markdown file becomes two small modules:
// "?issue-meta" (title, call, brief, calls, valuations, reading time), which every page needs,
// and "?issue-body" (the full text), which only loads when someone opens that issue.
// This keeps the first download the same size however many issues there are.
function issues() {
  const parse = id => {
    const file = id.split('?')[0]
    return parseIssue(readFileSync(file, 'utf8'), file.split('/').pop())
  }
  return {
    name: 'unpriced-issues',
    load(id) {
      if (id.endsWith('?issue-meta')) {
        const { issue, calls, valuations } = parse(id)
        const meta = { ...issue, minutes: readingMinutes(issue) }
        delete meta.blocks
        delete meta.markets
        return `export default ${JSON.stringify({ issue: meta, calls, valuations })}`
      }
      if (id.endsWith('?issue-body')) {
        const { blocks, markets } = parse(id).issue
        return `export default ${JSON.stringify({ blocks, markets })}`
      }
    },
  }
}

// Charts can have a .webp copy next to the .png in public/img/ (same name). The site uses the
// smaller .webp where the browser supports it and falls back to the .png.
function webpList() {
  const id = '\0unpriced-webp'
  const list = () => (existsSync('public/img') ? readdirSync('public/img').filter(f => f.endsWith('.webp')) : [])
  return {
    name: 'unpriced-webp',
    resolveId: s => (s === 'virtual:webp' ? id : undefined),
    load: i => (i === id ? `export default new Set(${JSON.stringify(list())})` : undefined),
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), issues(), webpList()],
  build: {
    outDir: test ? 'dist-test' : 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: test ? { output: { inlineDynamicImports: true } } : {},
  },
})
