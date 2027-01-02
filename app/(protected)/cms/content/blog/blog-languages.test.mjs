import test from 'node:test';
import assert from 'node:assert/strict';
import { groupPosts, availableLocales, languages } from './blog-languages.mjs';

test('only missing translations can be added, regardless of status or matching slugs', () => {
  const groups = groupPosts([
    { articleId: 'one', slug: 'test', locale: 'tr', status: 'draft' },
    { articleId: 'one', slug: 'test', locale: 'en', status: 'published' },
    { articleId: 'two', slug: 'test', locale: 'fr', status: 'draft' },
  ]);
  assert.equal(groups.get('one').tr.status, 'draft');
  assert.equal(groups.get('one').en.status, 'published');
  assert.deepEqual(availableLocales(groups.get('one')), ['de', 'fr', 'es', 'it', 'el', 'ru', 'ar']);
  assert.equal(availableLocales(groups.get('two'))[0], 'tr');
  assert.equal(availableLocales().length, 9);
  assert.deepEqual(availableLocales(languages), []);
});
