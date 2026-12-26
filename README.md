# Unpriced

Unpriced is a weekly market analysis blog. Every Sunday there's a new issue on what happened in markets in the US, the Gulf and India, the one story that mattered most, a valuation of one company and a short forecast for the week ahead. I'm a student at NYU Abu Dhabi, and I write it to get better at reading markets.

![Home page](docs/screenshots/home-dark.png)

## What's on the site

- **Home:** the day's top market headline, updated every morning from major news outlets, with the latest issue and Nasdaq 100 and S&P 500 charts below it.
- **Issues:** each issue has a full version and a 60-second version. You can make the text bigger or smaller, or press Listen to hear it read out.
- **Glossary:** finance terms in an issue are underlined, and tapping one shows a plain definition. All the terms are also on their own page.
- **Valuations:** one company a week, valued in the same eight steps. Each shows a likely value range, a bust-to-boom range and where the price sat on the day. These are estimates, not price targets or advice.
- **Data releases:** how gold, bitcoin, bond yields, the dollar, stocks and oil moved after US inflation reports, jobs reports and Fed decisions since 2021.
- **About:** who writes it and how to get in touch.

There are light and dark themes, and every page works on phones as well as laptops.

| An issue | A valuation |
|---|---|
| ![Issue page](docs/screenshots/issue.png) | ![Valuation board](docs/screenshots/valuations.png) |

| Data releases | On a phone |
|---|---|
| ![Data releases page](docs/screenshots/data-releases.png) | ![Home page on a phone](docs/screenshots/phone-home.png) |

## How a new issue goes up

Each issue is one Markdown file in `content/issues/`, named by number and date, for example `002-2026-12-27.md`. Its charts go in `public/img/`. A chart can also have a `.webp` copy with the same name, which is about a quarter of the size; the site uses it where the browser can and falls back to the `.png`. If a chart changes, remake both. Once the file is pushed to `main`, the site rebuilds and the issue appears on the home page and in the archive.

The home page headline lives in `content/headline.md`. A small job in `.github/workflows/` picks it each morning using the rules in `content/headline-rules.mjs`. Adding `pinned: yes` to that file keeps a headline I wrote myself in place.

The Nasdaq 100 and S&P 500 charts on the home page update on their own every weekday after New York closes. Another small job adds the day's candle to `src/data/ndx.json` and `src/data/spx.json`.

## Disclaimer

Unpriced is for education and discussion only. Nothing here is investment advice or a recommendation to buy or sell anything.
