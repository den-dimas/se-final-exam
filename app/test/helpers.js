const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');

const TSV_FILE = path.join(__dirname, '../../data/data.tsv');

/** Reads the source file, so tests can work out expected values without SQL. */
function readSource() {
  const [header, ...lines] = fs.readFileSync(TSV_FILE, 'utf8').trimEnd().split('\n');
  const names = header.split('\t');
  return lines.map((line) => Object.fromEntries(line.split('\t').map((v, i) => [names[i], v.trim()])));
}

/** Starts the app on a free port and returns a function that requests pages. */
async function startApp() {
  const db = openDb();
  const server = createApp(db).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const get = async (url, headers = {}) => {
    const res = await fetch(base + url, { headers });
    return { status: res.status, headers: res.headers, body: await res.text() };
  };
  const stop = () => {
    server.close();
    server.closeAllConnections();
    db.close();
  };
  return { get, stop };
}

/** Returns the text of each table row in the page, cells joined with "|". */
function tableRows(html) {
  const bodies = [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map((m) => m[1]).join('');
  return [...bodies.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((row) =>
    [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)]
      .map((cell) => cell[1].replace(/<[^>]+>/g, '').trim())
      .join('|'),
  );
}

module.exports = { readSource, startApp, tableRows };
