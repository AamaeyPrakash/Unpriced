import base from '../data/glossary.json'

// Terms used in issues that the research glossary does not cover. Definitions in plain words.
const extra = [
  { term: 'Memory cycle', cat: 'Valuation and company analysis', def: 'Memory chips are close to a commodity, so prices rise sharply when supply is short and fall sharply when new factories come online. Profits swing with them.' },
  { term: 'EIBOR', cat: 'Emerging markets: India and the Gulf', def: 'The rate at which UAE banks lend to each other. Many floating-rate mortgages in the UAE reset on it, so it passes Fed moves on to borrowers.' },
  { term: 'Beta', cat: 'Valuation and company analysis', def: 'How much a share tends to swing when the whole market moves. A beta of 2 means it has moved about twice as much as the market.' },
  { term: 'CAPM', cat: 'Valuation and company analysis', def: 'Capital asset pricing model: the textbook way to set a required return, the risk-free rate plus beta times the extra return investors want for owning stocks.' },
  { term: 'Cost of equity', cat: 'Valuation and company analysis', def: 'The yearly return shareholders need to be paid for the risk of owning a company. It is the rate used to discount future cash flows back to today.' },
  { term: 'Oversold', cat: 'Markets and trading', def: 'Said of a stock that has fallen so far and so fast that traders expect at least a short bounce, even if nothing has changed about the business.' },
  { term: 'Non-GAAP', cat: 'Valuation and company analysis', def: 'Profit figures a company adjusts itself, usually leaving out one-off or non-cash costs. GAAP figures follow the official accounting rules.' },
  { term: 'DRAM', cat: 'Valuation and company analysis', def: 'Working memory chips that hold data while a computer or AI server runs. NAND is the storage kind that keeps data when the power is off.' },
  { term: 'CME FedWatch', cat: 'Macro and central banks', def: 'A tool that turns prices of fed funds futures into the market’s implied odds of each possible Fed decision.' },
  { term: 'Hit rate', cat: 'Markets and trading', def: 'The share of calls that turned out right. On Unpriced it is checked against each call’s stated confidence.' },
]

export const glossary = [...base, ...extra]
  .map((g, i) => ({ ...g, id: 'g' + i }))
  .sort((a, b) => a.term.localeCompare(b.term))

// Aliases for spotting terms in text
const manual = {
  'Basis points (bps)': ['basis points', 'basis point'],
  'PCE / core PCE': ['core PCE'],
  'Forward P/E': ['forward P/E'],
  'Free cash flow (FCF)': ['free cash flow'],
  'Enterprise value (EV)': ['enterprise value'],
  'Consensus estimate': ['consensus'],
  'Currency peg': ['dollar pegs', 'peg'],
  'RBI repo rate': ['repo rate'],
  'Cost of equity': ['cost of equity'],
  'Rate cut / hike': ['Fed hike', 'rate hike'],
  'DRAM': ['DRAM'],
  'Non-GAAP': ['non-GAAP'],
  'CAPM': ['CAPM'],
  'Beta': ['beta'],
  'Oversold': ['oversold'],
  'Memory cycle': ['memory cycle'],
  'EIBOR': ['EIBOR'],
  'CME FedWatch': ['CME FedWatch'],
  'Sell-off / rout': ['sell-off'],
  'Priced in': ['priced in'],
  'Rally / relief rally': ['rally'],
  'Yield curve': ['yield curve'],
  'OPEC+': ['OPEC+'],
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const byTerm = Object.fromEntries(glossary.map(g => [g.term, g]))
const pairs = []
for (const [t, al] of Object.entries(manual)) if (byTerm[t]) for (const a of al) pairs.push([a, byTerm[t]])
pairs.sort((a, b) => b[0].length - a[0].length)
const caseSensitive = new Set(['DRAM', 'CAPM', 'EIBOR', 'OPEC+'])
export const termRe = new RegExp(pairs.map(([a]) => `(?<![\\w-])${esc(a)}(?![\\w])`).join('|'), 'gi')
export function lookup(match) {
  const m = match.toLowerCase()
  const hit = pairs.find(([a]) => a.toLowerCase() === m)
  if (!hit) return null
  if (caseSensitive.has(hit[0]) && hit[0] !== match) return null
  return hit[1]
}
export const categories = [...new Set(glossary.map(g => g.cat))].sort()
