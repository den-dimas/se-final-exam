const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, '../../top500.db');
const QUERY_DIR = path.join(__dirname, 'queries');

/** Opens the database for reading only. Throws when the file is missing. */
function openDb(file = process.env.DB_PATH || DEFAULT_DB_PATH) {
  return new Database(file, { readonly: true, fileMustExist: true });
}

/** Prepares the SQL statement stored in queries/<name>.sql. */
function prepare(db, name) {
  return db.prepare(fs.readFileSync(path.join(QUERY_DIR, `${name}.sql`), 'utf8'));
}

module.exports = { openDb, prepare };
