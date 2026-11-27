const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

// File-backed SQLite database in the project root
const dbPath = path.join(__dirname, 'workshops.sqlite');
const schemaPath = path.join(__dirname, 'schema.sql');

const db = new Database(dbPath);

// Enforce foreign keys and safe write lock waiting
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

function initDatabase() {
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  console.log('SQLite database initialized at:', dbPath);
}

initDatabase();

module.exports = db;
