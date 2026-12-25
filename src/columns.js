import feeds from '../feeds.json';
import { updateArchive } from './archive.js';
import { loadFeed } from './feeds.js';

const fetched = await Promise.all(
  Object.entries(feeds).map(async ([name, url]) => {
    try {
      return { name, url, articles: await loadFeed(url) };
    } catch (error) {
      console.warn(`${name}: ${error.message}`);
      return { name, url };
    }
  }),
);

// A failed build leaves the last published page online, which beats publishing an empty one.
if (!fetched.some((column) => column.articles)) throw new Error('No feed could be loaded');

const archive = updateArchive('archive', fetched);
export const columns = fetched.map((column) => ({
  ...column,
  months: Object.keys(archive).filter((month) => archive[month][column.url]).sort().reverse().map((month) => ({ month, articles: archive[month][column.url] })),
}));
