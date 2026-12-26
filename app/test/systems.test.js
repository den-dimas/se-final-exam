const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('shows one row for each list the system is in', async () => {
  const rows = readSource().filter((r) => r.SystemID === '179397');
  const { body } = await app.get('/systems/179397');
  const actual = tableRows(body).map((row) => row.split('|').slice(0, 2).join('|'));
  assert.equal(actual.length, rows.length);
  assert.equal(actual.at(-1), 'June 2018 (list 60)|1');
});

test('search results link to the system page', async () => {
  assert.match((await app.get('/search?list=60&min=1&max=1')).body, /href="\/systems\/179397"/);
});

test('rejects bad and unknown systems', async () => {
  assert.equal((await app.get('/systems/abc')).status, 400);
  assert.equal((await app.get('/systems/1')).status, 404);
});
