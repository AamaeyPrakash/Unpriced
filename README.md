# Unpriced

The website for Unpriced, a weekly market analysis blog. Built with React and Vite. The build is a plain folder of static files (`dist/`), so it runs on any static host with no server code.

## Run it on your computer

```bash
npm install
npm run dev      # opens a local preview at http://localhost:5173
npm run build    # writes the finished site to dist/
npm run preview  # serves dist/ to check the build
```

Needs Node 20 or newer.

## Where things live

| What | File |
|---|---|
| Issues, one Markdown file each (text, tables, calls, valuation boxes) | `content/issues/` |
| Turns those files into pages | `src/lib/markdown.js`, loaded by `src/data/issues.js` (which also holds the author bio) |
| Glossary terms (from the research doc) | `src/data/glossary.json`, extra terms in `src/lib/glossary.js` |
| Release study data for the Data releases page (CPI, jobs, Fed, 2021 to 2026) | `src/data/lab.json` |
| The home page headline, and the rules that pick it each day | `content/headline.md`, `content/headline-rules.mjs`, `scripts/pick-headline.mjs` |
| Nasdaq 100 and S&P 500 candles for the home page | `src/data/ndx.json`, `src/data/spx.json` |
| Chart images | `public/img/` |
| Colours, glass effect, layout | `src/styles.css` (colour variables at the top) |
| Pages | `src/pages/` |

## Writing an issue

Each issue is one text file in `content/issues/`, written in Markdown. You never touch the code to post. Issue 1 is there as a working example: `content/issues/001-2026-12-18.md`.

### Your weekly steps

1. Copy last week's file and rename it, for example `002-2026-12-27.md`. The number at the front keeps the files in order.
2. Change the block between the two `---` lines at the top: the number, title, week, date, tags, the call and the five 60-second lines.
3. Write the issue below it. Leave a blank line between paragraphs.
4. In last week's file, fill in the last column of the `calls` block with `right`, `wrong` or `partly`. The results show at the top of the next issue.
5. Put new chart images in `public/img/`.
6. Run `npm run dev` to check it, then `npm run build`. The new issue is on the home page and in the archive.
7. Change `draft: yes` to `draft: no` when it goes public, and remove the "Private preview" line in `src/App.jsx` once the site launches.

### The home page headline

The big headline at the top of the home page comes from `content/headline.md`. A small job picks it from news feeds every morning, so you don't have to.

**How it picks the headline**

1. It reads the news feeds listed in `content/headline-rules.mjs` (MarketWatch, CNBC, The Economic Times, Gulf News and the Federal Reserve to start).
2. It keeps only stories from the last 24 hours.
3. It throws out opinion pieces, advice columns, sponsored posts, live blogs, videos and anything that reads like buy or sell advice.
4. It gives each story points for every topic the blog covers that its headline mentions: the Fed and rates, inflation and jobs, US stock indexes, AI and chips, oil, gold and silver, bitcoin, the Gulf, India and the dollar.
5. It adds points when two different outlets run the same story, since that usually means it's the day's big news.
6. The highest score wins. Its headline is shown exactly as the outlet wrote it, with the outlet's name and a link to the story. The site never rewrites it or adds a view on it.
7. If no story scores at least 5 points, or every feed fails, yesterday's headline stays up.

Everything in that list is in `content/headline-rules.mjs` in plain words: the feeds, the words that get a story skipped, the topics and their points, and the minimum score. Change it and the next run uses it.

**Writing your own headline:** put your own date, headline and a short paragraph in `content/headline.md` and add the line `pinned: yes`. The job leaves a pinned headline alone. Delete that line to hand it back.

**Checking it by hand:** `node scripts/pick-headline.mjs --dry-run` prints today's top stories and the one it would pick, without changing anything.

**When it runs:** the job is `.github/workflows/unpriced-headline.yml` at the top of the repository. It runs at 6:00 AM UAE time and commits the new headline, and the host rebuilds the site. GitHub only runs scheduled jobs from the main branch, and the site needs to be hosted for the new headline to show up. There's also a "Run workflow" button for it in the repository's Actions tab.

**About the feeds:** the site shows one headline, the outlet's name and a link, which is how most sites use news feeds. Some outlets say their feeds are for personal use, so check each outlet's feed terms before the site goes public, and remove any feed you're not comfortable with. The Federal Reserve's feed is US government work and free to use.

### The top of the file

```
---
number: 2
title: Your headline
week: Week of 21 to 24 December 2026
date: 2026-12-27
draft: yes
tags: Fed, Oil, Gulf
call: One or two sentences with this week's main call.
brief:
- First 60-second line.
- Second line.
- Third line.
---
```

### Writing the body

| You write | You get |
|---|---|
| `# The week in markets` | A section heading, also listed in the page's section links |
| `# Glossary {#terms}` | A heading with a fixed link name (optional) |
| A blank line | A new paragraph |
| `**bold**` and `*italic*` | Bold and italic |
| Lines starting with `- ` | A bullet list |
| A pipe table (`\| a \| b \|` rows with a `\|---\|` line under the first) | A table |
| `A short note. {.note}` | A small grey note |
| Two short lines, like `Until next week,` then `Aamaey` | The sign-off |
| `---` on its own line | Everything after it is the disclaimer |

Glossary words are underlined by themselves the first time they appear.

### Charts, tables and the valuation box

These are short tags, each on its own lines.

- **Nasdaq 100 chart:** `{{nasdaq-chart | caption}}` draws the interactive candle chart.
- **An image:** `{{figure img/file.png 2000x1000 | what the image shows | caption}}`. The size (width x height in pixels) is optional and stops the page jumping while it loads.
- **Markets table:** a block that starts with ` ```markets ` and ends with ` ``` `. Inside, `## Stocks` starts a group, and each row is `Name | level | week change | year change`, for example `S&P 500 | 7,301 | +3.3% | +6.7%`. Percentages are coloured up or down by themselves.
- **This week's calls:** a ` ```calls ` block, one call a line: `date | event | consensus or start | my call | confidence | result`. Confidence is `High`, `Medium-high` or `Medium`. Leave the result empty until the next issue.
- **Valuation box:** a ` ```valuation ` block of `key: value` lines: `id`, `ticker`, `name`, `date`, `price`, `bear`, `base` and `bull` (the three cases; older files may say `low`, `mid` and `high`), `likely-low` and `likely-high` (the likely range inside the bear-to-bull range), `method`, and `marks` such as `Wells Fargo target = 860; Average analyst target = 1299`. It feeds the issue, the valuation board and the home page.

Look at issue 1's file for each of these in use.

### Why plain files

I looked at a hosted editor (a CMS such as Decap, Sanity or Contentful) and at writing on Substack. A CMS gives you a web form, but it needs an account, a login and usually a paid plan once you grow, and it ties the site to that service. Substack would replace the site's own features (the valuation board, the Data releases page). A folder of Markdown files costs nothing, works offline, keeps every past issue as a file you own, and moves with the site to any host. If you later want a web form for writing, Decap CMS can sit on top of these same files.

## Hosting

All paths are relative and pages use `#` links (for example `/#issue-1`), so the site works on any of these with no extra settings:

- **Vercel**: import the repo, framework "Vite", build `npm run build`, output `dist`. Free tier is enough.
- **Netlify**: new site from Git, build `npm run build`, publish directory `dist`. Or drag the `dist` folder onto app.netlify.com/drop.
- **Cloudflare Pages**: connect the repo, build `npm run build`, output `dist`.
- **GitHub Pages**: build, then publish `dist` (for example with the `peaceiris/actions-gh-pages` action). Works in a subfolder too.

A custom domain can be added on any of them later.

Things still to decide:
- **Email sign-ups**: the subscribe box is a placeholder. Buttondown, Kit (ConvertKit), beehiiv and Substack all offer a form or embed that can replace it in `src/components/Subscribe.jsx`.
- **Links**: LinkedIn, email, RSS and newsletter links in the footer and about page are placeholders.
- **Share image**: `public/og.png` is the preview picture for links shared on LinkedIn, WhatsApp and X. Once the domain is known, change `og:image` in `index.html` to the full address, for example `https://yourdomain.com/og.png`, because those sites need a full address.
- **Search engines**: pages are drawn in the browser. If search traffic matters later, the site can be pre-rendered to plain HTML per page.

## Features

- Issue page: "The call" box, 60-second mode, reading progress bar, section links that follow you, text size, Listen (reads the issue aloud with the device's voice), copy link, tap-to-define glossary terms, interactive Nasdaq 100 candle chart, zoomable figures.
- Valuation board: each company's value range (likely range plus bear and bull cases) drawn against the price on the day. No buy or sell views on named stocks.
- Data releases: how gold, silver, bitcoin, yields, the dollar, stocks and oil moved after 161 CPI, jobs and Fed releases.
- Glossary with search and categories, archive with topic filters, about page.
- Light, dark or device theme. Works from 320px phones to wide desktops, respects reduced motion, has print styles.
- Accessibility: text colours meet WCAG AA contrast in both themes, everything works by keyboard (arrow keys step through the chart), skip link, focus returns after pop-ups. Heavier pages load only when opened.
