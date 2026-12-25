import { extract } from '@extractus/feed-extractor';

function findImage(entry) {
  const media = [entry['media:thumbnail'], entry['media:content'], entry.enclosure]
    .flat()
    .find((m) => m?.['@_url'] && !/audio|video/.test(`${m['@_type']} ${m['@_medium']}`));
  if (media) return media['@_url'];
  const html = [entry['content:encoded'], entry.content?.['#text'], entry.description].join();
  return html.match(/<img[^>]+src="([^"]+)"/)?.[1].replace(/&(amp|#038);/g, '&');
}

function findTags(entry) {
  const tags = [entry.category].flat().map((c) => c?.['#text'] ?? c?.['@_term'] ?? c).filter((tag) => tag && typeof tag === 'string');
  if (tags.length) return [...new Set(tags)].slice(0, 3);
  // The Economist sends no tags, but its links start with the section: /united-states/2026/...
  const section = String(entry.link).match(/^https?:\/\/[^/]+\/([a-z-]+)\/\d{4}\//)?.[1];
  return section ? [section.replaceAll('-', ' ').replace(/\b(?!and\b)[a-z]/g, (letter) => letter.toUpperCase())] : [];
}

export async function loadFeed(url) {
  const { entries } = await extract(
    url,
    { getExtraEntryFields: (entry) => ({ image: findImage(entry), tags: findTags(entry) }) },
    (feedUrl) => fetch(feedUrl, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'rss-reader' } }),
  );
  return entries
    .filter(({ link }) => /^https?:\/\//.test(link)) // feeds are untrusted: no javascript: links
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 40);
}
