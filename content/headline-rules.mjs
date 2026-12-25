// Rules for the daily home page headline. Change anything here and the next run uses it.
// The job (scripts/pick-headline.mjs) reads these feeds, throws out what doesn't fit,
// scores what's left and writes the winner to content/headline.md. The headline is shown
// exactly as the outlet wrote it, with the outlet's name and a link to its story.

export default {
  // News feeds to read. "weight" nudges one outlet up or down (1 = normal).
  feeds: [
    { outlet: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', weight: 1 },
    { outlet: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_marketpulse', weight: 1 },
    { outlet: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', weight: 1 },
    { outlet: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258', weight: 1 },
    { outlet: 'The Economic Times', url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms', weight: 1 },
    { outlet: 'Gulf News', url: 'https://gulfnews.com/feed', weight: 1 },
    { outlet: 'Federal Reserve', url: 'https://www.federalreserve.gov/feeds/press_monetary.xml', weight: 1.2 },
  ],

  // Only stories published in the last this-many hours count.
  maxAgeHours: 24,

  // A story is skipped if its headline, section or address contains any of these.
  // This keeps out opinion pieces, advice columns, sponsored posts and live blogs.
  skip: [
    'opinion', 'column', 'commentary', 'editorial', 'sponsored', 'partner content', 'advertorial',
    'live updates', 'live blog', 'as it happened', 'podcast', 'video', 'watch:', 'quiz', 'newsletter',
    'moneyist', 'ask ', 'am i ', 'do i ', 'should i', 'holiday table', 'my husband', 'my wife', 'my brother', 'my sister', 'my parents', 'retire',
    'gn reach', 'gn focus', 'gn-reach', 'gn-focus', 'best buys', 'bestbuys', 'company news', 'deal of', 'discount', 'tickets',
    '/opinion/', '/sponsored/', '/live/', '/video/', '/podcast/',
  ],

  // Headlines that read like buy or sell advice are skipped, since the site gives no verdicts on named stocks.
  noAdvice: [
    'stocks to buy', 'stock to buy', 'buy now', 'should you buy', 'time to buy', 'time to sell', 'top picks', 'best stocks',
    'undervalued', 'overvalued', 'could benefit', 'to own', 'price target', 'upgrade', 'downgrade',
  ],

  // What the blog covers. A headline earns the points of every topic it mentions.
  topics: [
    { name: 'Fed and interest rates', points: 5, words: ['fed', 'federal reserve', 'fomc', 'powell', 'rate hike', 'rate cut', 'interest rate', 'treasury yield', 'bond yield', 'yields', 'mortgage rate', 'ecb', 'bank of japan', 'central bank'] },
    { name: 'Inflation and jobs', points: 5, words: ['cpi', 'inflation', 'pce', 'jobs report', 'payrolls', 'unemployment', 'jobless claims', 'gdp', 'recession'] },
    { name: 'US stock indexes', points: 4, words: ['s&p 500', 's&p', 'nasdaq', 'dow', 'wall street', 'stocks', 'stock market', 'sell-off', 'rally'] },
    { name: 'AI and chips', points: 3, words: ['nvidia', 'chip', 'semiconductor', 'data center', 'data centre', 'micron', ' ai '] },
    { name: 'Oil', points: 4, words: ['oil', 'brent', 'crude', 'opec', 'tanker'] },
    { name: 'Gold and silver', points: 3, words: ['gold', 'silver'] },
    { name: 'Bitcoin', points: 3, words: ['bitcoin', 'crypto'] },
    { name: 'The Gulf', points: 4, words: ['uae', 'dubai', 'abu dhabi', 'saudi', 'tadawul', 'aramco', 'gulf', 'qatar', 'adx', 'dfm', 'eibor'] },
    { name: 'India', points: 4, words: ['india', 'nifty', 'sensex', 'rbi', 'rupee'] },
    { name: 'The dollar', points: 3, words: ['dollar', 'currency', 'yen', 'euro'] },
  ],

  // Extra points when more than one outlet runs the same story (a sign it's the day's big news).
  sameStoryPoints: 4,

  // A story needs at least this many points to replace the current headline.
  // If nothing gets there, or every feed fails, yesterday's headline stays up.
  minScore: 5,
}
