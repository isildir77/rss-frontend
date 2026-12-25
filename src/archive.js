import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Adds the columns' articles to dir, one file per month, and returns everything kept: { '2026-12': { [feed url]: articles } }
// shortcut: months are cut in UTC, so an article from a month's first or last hours can land next door; group in the browser if that matters
export function updateArchive(dir, columns) {
  mkdirSync(dir, { recursive: true });
  const archive = {};
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    archive[file.slice(0, -5)] = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
  }
  for (const { url, articles = [] } of columns) {
    const dated = articles.filter(({ published }) => published);
    for (const [month, fresh] of Object.entries(Object.groupBy(dated, ({ published }) => published.slice(0, 7)))) {
      const kept = (archive[month] ??= {});
      const byLink = new Map([...(kept[url] ?? []), ...fresh].map((article) => [article.link, article]));
      kept[url] = [...byLink.values()].sort((a, b) => b.published.localeCompare(a.published));
    }
  }
  for (const [month, feeds] of Object.entries(archive)) writeFileSync(`${dir}/${month}.json`, JSON.stringify(feeds, null, 1));
  return archive;
}
