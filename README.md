# Reader

RSS feeds side by side, one column each. A GitHub Action fetches the feeds every 30 minutes, builds a static page with [Astro](https://astro.build) and publishes it to GitHub Pages.

## Add a feed

Add a line to `feeds.json` (the "Add a feed" link on the site opens it) and commit. The new column appears once the Action finishes.

```json
"Column name": "https://example.com/rss.xml"
```

## Old articles

Each update saves new articles to the `archive` branch, one file per month, so they stay available in the month filter after leaving the feed. Articles are kept per feed URL: changing a feed's URL starts a new history. Deleting the branch deletes the archive and stops updates.

## Publish

1. Push to a **public** GitHub repository, on the `master` branch.
2. Create an `archive` branch. It can be empty.
3. In Settings → Pages, set Source to **GitHub Actions**.
4. In the Actions tab, run "Refresh and deploy".

GitHub pauses scheduled Actions after 60 days without a commit. Re-enable it from the Actions tab.

## Run locally

Needs Node 22.23.4 or later: `npm install`, then `npm run dev`. Tests: `npm test`.
