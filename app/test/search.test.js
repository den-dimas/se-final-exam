const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('returns the ranks inside the range', async () => {
  const expected = readSource()
    .filter((r) => r.List === '60' && Number(r.Rank) >= 5 && Number(r.Rank) <= 12)
    .map((r) => `${r.Rank}|${Number(r.TotalCores).toLocaleString('en-US')}`);
  const { body } = await app.get('/search?list=60&min=5&max=12');
  const actual = tableRows(body).map((row) => row.split('|')).map((c) => `${c[0]}|${c[5]}`);
  assert.equal(actual.length, 8);
  assert.deepEqual(actual, expected);
});

test('shows the first ten ranks by default', async () => {
  assert.equal(tableRows((await app.get('/search')).body).length, 10);
});

test('rank form sends one request for each submit', async () => {
  assert.match((await app.get('/search')).body, /hx-trigger="submit"/);
});

test('explains a swapped range', async () => {
  const { status, body } = await app.get('/search?min=20&max=10', { 'HX-Request': 'true' });
  assert.equal(status, 400);
  assert.match(body, /Swap the two numbers/);
});

test('rejects ranks outside 1 to 500', async () => {
  for (const query of ['min=0', 'max=501', 'min=abc', 'min=1&max=', "min=1';DROP TABLE entries;--"]) {
    assert.equal((await app.get(`/search?${query}`)).status, 400, query);
  }
});

test('escapes site names', async () => {
  const { body } = await app.get('/search?list=60&min=1&max=500');
  assert.doesNotMatch(body, /<td>[^<]*"[^<]*<\/td>/);
});
