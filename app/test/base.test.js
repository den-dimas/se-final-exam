const assert = require('node:assert');
const { after, before, test } = require('node:test');
const { formatPflops, listLabel } = require('../src/format');
const { parseInteger } = require('../src/validation');
const { readSource, startApp } = require('./helpers');

let app;
before(async () => (app = await startApp()));
after(() => app.stop());

test('home page shows totals from the source file', async () => {
  const systems = new Set(readSource().map((row) => row.SystemID)).size;
  const { status, body } = await app.get('/');
  assert.equal(status, 200);
  assert.match(body, new RegExp(`<dd>${systems.toLocaleString('en-US')}</dd>`));
});

test('unknown page gives a 404 without server details', async () => {
  const { status, body } = await app.get('/nope');
  assert.equal(status, 404);
  assert.match(body, /No page at \/nope\./);
  assert.doesNotMatch(body, /node_modules/);
});

test('htmx error reply holds only the message', async () => {
  const { body } = await app.get('/nope', { 'HX-Request': 'true' });
  assert.doesNotMatch(body, /<html/);
});

test('pages send a strict content policy and serve htmx locally', async () => {
  const { headers } = await app.get('/');
  assert.match(headers.get('content-security-policy'), /default-src 'self'/);
  assert.doesNotMatch(headers.get('content-security-policy'), /unsafe/);
  assert.match(headers.get('content-security-policy'), /img-src 'self' data:/);
  assert.equal((await app.get('/htmx.min.js')).status, 200);
});

test('parseInteger accepts whole numbers in range only', () => {
  const rule = { name: 'Rank', min: 1, max: 500 };
  assert.equal(parseInteger('500', rule), 500);
  for (const bad of ['0', '501', '1.5', '-1', '1e2', ' 1', '', undefined, ['1']]) {
    assert.throws(() => parseInteger(bad, rule), { status: 400 });
  }
});

test('formats speed and list names', () => {
  assert.equal(formatPflops(122300000), '122.30');
  assert.equal(listLabel({ id: 60, year: 2018, month: 6 }), 'June 2018 (list 60)');
});
