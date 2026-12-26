const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { buildBarChart } = require('../src/chart');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('gives one row per list, oldest first, with the system count', async () => {
  const source = readSource().filter((r) => r.Country === 'Taiwan');
  const id = (await app.get('/trends')).body.match(/value="(\d+)">Taiwan</)[1];
  const { body } = await app.get(`/trends?country=${id}`);
  const rows = tableRows(body).map((row) => row.split('|'));
  assert.equal(rows.length, 18);
  assert.equal(rows[0][0], 'June 2018 (list 60)');
  for (const [label, count] of rows) {
    const list = label.match(/list (\d+)/)[1];
    assert.equal(Number(count), source.filter((r) => r.List === list).length, label);
  }
  assert.equal((body.match(/<svg/g) || []).length, 2);
});

test('draws empty bars when every value is zero', () => {
  const { bars, base } = buildBarChart([{ value: 0 }, { value: 0 }]);
  assert.ok(bars.every((bar) => bar.top === base));
});

test('rejects bad countries', async () => {
  assert.equal((await app.get('/trends?country=1.5')).status, 400);
});
