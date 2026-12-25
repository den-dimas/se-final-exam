const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

const OLD_CODES = { 1: 'Academic', 3: 'Government', 4: 'Industry', 5: 'Others', 6: 'Research', 7: 'Vendor' };

let app;
let countryId;
before(async () => {
  app = await startApp();
  countryId = (await app.get('/segments')).body.match(/value="(\d+)">United States</)[1];
});
after(() => app.stop());

for (const list of ['60', '43']) {
  test(`totals cores by segment for list ${list}, largest first`, async () => {
    const rows = readSource().filter((r) => r.List === list && r.Country === 'United States');
    const groups = Map.groupBy(rows, (r) => OLD_CODES[r.Segment] ?? r.Segment);
    const expected = [...groups]
      .map(([name, items]) => [name, items.length, items.reduce((s, r) => s + Number(r.TotalCores), 0)])
      .sort((a, b) => b[2] - a[2])
      .map(([name, count, cores]) => `${name}|${count}|${cores.toLocaleString('en-US')}`);
    const { body } = await app.get(`/segments?country=${countryId}&list=${list}`);
    assert.deepEqual(tableRows(body), expected);
  });
}

test('asks for a country before showing results', async () => {
  assert.match((await app.get('/segments')).body, /Choose a country/);
});

test('rejects bad input', async () => {
  assert.equal((await app.get('/segments?country=-1')).status, 400);
  assert.equal((await app.get(`/segments?country=${countryId}&list=x`)).status, 400);
});
