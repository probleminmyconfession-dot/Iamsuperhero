// Runs once a day (GitHub Action). One request per country, saved as news/<country>.json
// The site reads these static files, so visitors never call the news API and no key is exposed.
import { mkdirSync, writeFileSync } from 'node:fs';

const KEY = process.env.GNEWS_KEY;
if (!KEY) { console.error('Missing GNEWS_KEY'); process.exit(1); }

const COUNTRIES = {
  'India':'in','United States':'us','United Kingdom':'gb','Canada':'ca','Australia':'au','Germany':'de',
  'France':'fr','Spain':'es','Italy':'it','Netherlands':'nl','Sweden':'se','Russia':'ru','Turkey':'tr',
  'Brazil':'br','Argentina':'ar','Mexico':'mx','Japan':'jp','South Korea':'kr','China':'cn','Singapore':'sg',
  'Indonesia':'id','Philippines':'ph','Pakistan':'pk','Bangladesh':'bd','Nepal':'np','Sri Lanka':'lk',
  'UAE':'ae','Saudi Arabia':'sa','Egypt':'eg','Nigeria':'ng','Kenya':'ke','South Africa':'za'
};
const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);

mkdirSync('news', { recursive: true });
for (const [name, cc] of Object.entries(COUNTRIES)) {
  try {
    const res = await fetch(`https://gnews.io/api/v4/top-headlines?country=${cc}&max=5&apikey=${KEY}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    // Headline + source + link only. Never copy article text.
    const items = (j.articles || []).slice(0, 5).map(a => ({
      title: a.title, source: a.source && a.source.name, url: a.url, date: (a.publishedAt || '').slice(0, 10)
    }));
    if (items.length) writeFileSync(`news/${slug(name)}.json`, JSON.stringify({ updated: today, items }, null, 1));
    console.log(name, items.length);
  } catch (e) { console.log('skip', name, e.message); }   // site falls back to demo headlines
  await sleep(1200);                                        // free plan: max 1 request per second
}
