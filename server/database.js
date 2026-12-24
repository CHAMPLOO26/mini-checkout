import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const migrations = new URL('../migrations/', import.meta.url);

// No awaits inside a transaction. Acquire the write lock before reading stock.
export function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(filename = process.env.DB_PATH || 'data/outpost.sqlite') {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    transaction(db, () => {
      db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY) STRICT');
      const applied = db.prepare('SELECT 1 FROM migrations WHERE name = ?');
      const record = db.prepare('INSERT INTO migrations (name) VALUES (?)');
      for (const name of readdirSync(migrations).filter(file => file.endsWith('.sql')).sort()) {
        if (applied.get(name)) continue;
        db.exec(readFileSync(new URL(name, migrations), 'utf8'));
        record.run(name);
      }
    });
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
