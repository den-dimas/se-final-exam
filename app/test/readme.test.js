const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '../..');
const SQL_DIRS = ['db', 'app/src/queries'];

test('README holds every SQL file as it is', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  for (const dir of SQL_DIRS) {
    for (const file of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.sql'))) {
      const sql = fs.readFileSync(path.join(ROOT, dir, file), 'utf8');
      assert.ok(readme.includes(sql), `README is missing ${dir}/${file}`);
    }
  }
});
