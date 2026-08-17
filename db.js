const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, 'report.db');

// Single shared connection, opened lazily and reused for the life of the
// process — server.js's routes all go through the same handle instead of
// each opening its own.
let instance = null;

function getDb() {
  if (instance) return instance;

  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      customer   TEXT NOT NULL,
      product    TEXT NOT NULL,
      amount     REAL NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      path       TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  instance = db;
  return instance;
}

module.exports = { getDb, DB_PATH };
