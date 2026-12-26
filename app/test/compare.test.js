const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { readSource, startApp, tableRows } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('counts new, dropped and moved systems', async () => {
  const ranks = (list) =>
    new Map(readSource().filter((r) => r.List === list).map((r) => [r.SystemID, r.Rank]));
  const from = ranks('44');
  const to = ranks('43');
  const added = [...to.keys()].filter((id) => !from.has(id)).length;
  const dropped = [...from.keys()].filter((id) => !to.has(id)).length;
  const moved = [...to].filter(([id, rank]) => from.has(id) && from.get(id) !== rank).length;
  const { body } = await app.get('/compare');
  assert.match(body, new RegExp(`New systems \\(${added}\\)`));
  assert.match(body, new RegExp(`Dropped systems \\(${dropped}\\)`));
  assert.match(body, new RegExp(`Moved systems \\(${moved}\\)`));
  assert.equal(tableRows(body).length, added + dropped + moved);
});

test('asks for two different lists', async () => {
  assert.match((await app.get('/compare?from=43&to=43')).body, /two different lists/);
});

test('rejects bad and unknown lists', async () => {
  assert.equal((await app.get('/compare?from=abc')).status, 400);
  assert.equal((await app.get('/compare?to=99')).status, 404);
});
