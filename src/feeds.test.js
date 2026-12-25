import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, test } from 'node:test';
import { loadFeed } from './feeds.js';

const rss = `<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>T</title>
<item><title>Old</title><link>https://a.test/middle-east-and-africa/2026/12/24/old</link><pubDate>Thu, 24 Dec 2026 10:00:00 GMT</pubDate>
  <description><![CDATA[<p>Short <b>summary</b></p><img src="https://a.test/html.jpg?a=1&#038;b=2">]]></description></item>
<item><title><![CDATA[It&#8217;s new]]></title><link>https://a.test/new</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate>
  <category domain="geo">USA</category><category>Politics</category><category>USA</category><category/><category>Law</category><category>Fourth</category>
  <media:content url="https://a.test/clip.mp4" medium="video"/><media:content url="https://a.test/media.jpg" medium="image"/></item>
<item><title>Podcast</title><link>https://a.test/pod</link><pubDate>Wed, 23 Dec 2026 10:00:00 GMT</pubDate>
  <enclosure url="https://a.test/pod.mp3" type="audio/mpeg" length="1"/></item>
<item><title>Bad</title><link>javascript:alert(1)</link><guid isPermaLink="false">x</guid></item>
</channel></rss>`;

const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>T</title>
<entry><title>Atom</title><link href="https://a.test/atom"/><id>1</id><category term="Tech"/><published>2026-12-25T10:00:00Z</published>
  <summary>Sum</summary><content type="html"><![CDATA[<img alt="" src="https://a.test/atom.jpg">]]></content></entry>
</feed>`;

const server = createServer(({ url }, res) => {
  res.writeHead(url === '/down' ? 500 : 200, { 'content-type': 'text/xml' });
  res.end(url === '/atom' ? atom : rss);
});
await new Promise((resolve) => server.listen(0, resolve));
after(() => server.close());
const base = `http://localhost:${server.address().port}`;

test('RSS: newest first, clean text, images found, unsafe links dropped', async () => {
  const articles = await loadFeed(`${base}/rss`);
  assert.deepEqual(articles.map(({ title, image }) => [title, image]), [
    ['It’s new', 'https://a.test/media.jpg'],
    ['Old', 'https://a.test/html.jpg?a=1&b=2'],
    ['Podcast', undefined],
  ]);
  assert.equal(articles[1].description, 'Short summary');
  assert.deepEqual(articles.map(({ tags }) => tags), [['USA', 'Politics', 'Law'], ['Middle East and Africa'], []]);
});

test('Atom: image comes from the article body', async () => {
  const [article] = await loadFeed(`${base}/atom`);
  assert.equal(article.image, 'https://a.test/atom.jpg');
  assert.equal(article.description, 'Sum');
  assert.deepEqual(article.tags, ['Tech']);
  assert.equal(article.published, '2026-12-25T10:00:00.000Z');
});

test('a failing feed throws', () => assert.rejects(loadFeed(`${base}/down`)));
