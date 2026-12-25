import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { updateArchive } from './archive.js';

const article = (link, published, title = link) => ({ link, published, title });

test('articles stay after leaving the feed, and updates replace the old version', () => {
  const dir = mkdtempSync(`${tmpdir()}/archive-`);
  updateArchive(dir, [{ url: 'a', articles: [article('new', '2026-12-02T00:00:00.000Z'), article('old', '2026-11-30T00:00:00.000Z'), article('undated', '')] }]);
  updateArchive(dir, [{ url: 'a', articles: [article('newer', '2026-12-03T00:00:00.000Z'), article('new', '2026-12-02T00:00:00.000Z', 'edited')] }]);
  const archive = updateArchive(dir, [{ url: 'a' }]); // the feed is down

  assert.deepEqual(Object.keys(archive).sort(), ['2026-11', '2026-12']);
  assert.deepEqual(archive['2026-12'].a.map(({ title }) => title), ['newer', 'edited']);
  assert.deepEqual(JSON.parse(readFileSync(`${dir}/2026-11.json`, 'utf8')).a.map(({ title }) => title), ['old']);
});

test('a damaged archive file stops the build and is left untouched', () => {
  const dir = mkdtempSync(`${tmpdir()}/archive-`);
  writeFileSync(`${dir}/2026-12.json`, '{"a": [');
  assert.throws(() => updateArchive(dir, [{ url: 'a', articles: [article('new', '2026-12-02T00:00:00.000Z')] }]));
  assert.equal(readFileSync(`${dir}/2026-12.json`, 'utf8'), '{"a": [');
});
