import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS teachers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  subject_id INTEGER NOT NULL,
  created INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_subject ON sessions(kind, subject_id);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES teachers(id),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  settings TEXT NOT NULL,
  created INTEGER NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  pin TEXT NOT NULL,
  cash_cents INTEGER NOT NULL,
  contributed_cents INTEGER NOT NULL,
  benchmark_start REAL,
  created INTEGER NOT NULL,
  last_active INTEGER,
  UNIQUE(class_id, pin)
);
CREATE TABLE IF NOT EXISTS positions (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  shares REAL NOT NULL,
  cost_cents INTEGER NOT NULL,
  last_price REAL NOT NULL,
  opened_at INTEGER NOT NULL,
  PRIMARY KEY (student_id, symbol)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  side TEXT NOT NULL,
  type TEXT NOT NULL,
  shares REAL NOT NULL,
  trigger_price REAL,
  status TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  day TEXT NOT NULL,
  created INTEGER NOT NULL,
  reserved_cents INTEGER NOT NULL DEFAULT 0,
  filled_at INTEGER,
  fill_price REAL,
  commission_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER,
  realized_cents INTEGER
);
CREATE INDEX IF NOT EXISTS orders_student ON orders(student_id, created);
CREATE INDEX IF NOT EXISTS orders_open ON orders(status) WHERE status = 'open';
CREATE TABLE IF NOT EXISTS adjustments (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  note TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  value_cents INTEGER NOT NULL,
  contributed_cents INTEGER NOT NULL,
  benchmark REAL,
  PRIMARY KEY (student_id, day)
);
CREATE TABLE IF NOT EXISTS splits_applied (
  symbol TEXT NOT NULL,
  time INTEGER NOT NULL,
  ratio REAL NOT NULL,
  applied_at INTEGER NOT NULL,
  PRIMARY KEY (symbol, time)
);
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export function openDb(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const cache = new Map();
  const prep = (sql) => {
    let s = cache.get(sql);
    if (!s) { s = db.prepare(sql); cache.set(sql, s); }
    return s;
  };
  return {
    raw: db,
    get: (sql, ...args) => prep(sql).get(...args),
    all: (sql, ...args) => prep(sql).all(...args),
    run: (sql, ...args) => prep(sql).run(...args),
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const out = fn();
        db.exec('COMMIT');
        return out;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    kvGet(key) { return prep('SELECT value FROM kv WHERE key = ?').get(key)?.value ?? null; },
    kvSet(key, value) { prep('INSERT INTO kv(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value)); },
    close: () => db.close(),
  };
}
