import { extract } from '@extractus/feed-extractor';

function findImage(entry) {
  const media = [entry['media:thumbnail'], entry['media:content'], entry.enclosure]
    .flat()
    .find((m) => m?.['@_url'] && !/audio|video/.test(`${m['@_type']} ${m['@_medium']}`));
  if (media) return media['@_url'];
  const html = [entry['content:encoded'], entry.content?.['#text'], entry.description].join();
  return html.match(/<img[^>]+src="([^"]+)"/)?.[1].replace(/&(amp|#038);/g, '&');
}

export async function loadFeed(url) {
  const { entries } = await extract(
    url,
    { getExtraEntryFields: (entry) => ({ image: findImage(entry) }) },
    (feedUrl) => fetch(feedUrl, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'rss-reader' } }),
  );
  return entries
    .filter(({ link }) => /^https?:\/\//.test(link)) // feeds are untrusted: no javascript: links
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 40);
}
