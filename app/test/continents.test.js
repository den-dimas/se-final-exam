const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('counts systems per continent, largest first, newest list by default', async () => {
  const groups = Map.groupBy(readSource().filter((r) => r.List === '43'), (r) => r.Continent);
  const expected = [...groups]
    .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b))
    .map(([name, rows]) => `${name}|${rows.length}`);
  const { body } = await app.get('/continents');
  assert.deepEqual(tableRows(body), expected);
});

test('rejects an unknown list', async () => {
  assert.equal((await app.get('/continents?list=99')).status, 404);
});
