const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('lists the countries of the chosen continent', async () => {
  const africa = readSource().filter((r) => r.Continent === 'Africa');
  const expected = [...new Set(africa.map((r) => `${r.Country}|${r.Region}`))].sort();
  const id = (await app.get('/countries')).body.match(/value="(\d+)">Africa</)[1];
  const { body } = await app.get(`/countries?continent=${id}`);
  assert.deepEqual(tableRows(body), expected);
});

test('asks for a continent before showing results', async () => {
  const { status, body } = await app.get('/countries');
  assert.equal(status, 200);
  assert.match(body, /Choose a continent/);
});

test('rejects bad and unknown continents', async () => {
  assert.equal((await app.get('/countries?continent=abc')).status, 400);
  assert.equal((await app.get('/countries?continent=999')).status, 404);
});
