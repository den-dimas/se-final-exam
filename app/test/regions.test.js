const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('averages Rpeak by region for one list, fastest first', async () => {
  const groups = Map.groupBy(readSource().filter((r) => r.List === '60'), (r) => r.Region);
  const expected = [...groups]
    .map(([region, rows]) => ({
      region,
      count: rows.length,
      avg: rows.reduce((sum, r) => sum + Number(r['Rpeak [TFlop/s]']), 0) / rows.length,
    }))
    .sort((a, b) => b.avg - a.avg)
    .map((g) => `June 2018 (list 60)|${g.region}|${g.count}|${(g.avg / 1e6).toFixed(2)}`);
  const { body } = await app.get('/regions?list=60');
  assert.deepEqual(tableRows(body), expected);
});

test('shows every list when no list is chosen', async () => {
  const pairs = new Set(readSource().map((r) => `${r.List}|${r.Region}`));
  const { body } = await app.get('/regions?list=');
  assert.equal(tableRows(body).length, pairs.size);
});

test('htmx request gets the results only', async () => {
  const { body, headers } = await app.get('/regions?list=60', { 'HX-Request': 'true' });
  assert.doesNotMatch(body, /<html|<form/);
  assert.match(body, /<table>/);
  assert.match(headers.get('vary'), /HX-Request/);
});

test('rejects bad and unknown lists', async () => {
  assert.equal((await app.get('/regions?list=1%20OR%201=1')).status, 400);
  assert.equal((await app.get('/regions?list=60&list=59')).status, 400);
  assert.equal((await app.get('/regions?list=7')).status, 404);
});
