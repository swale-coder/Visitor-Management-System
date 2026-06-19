/**
 * db.js
 * Lightweight JSON-file datastore that mirrors the MySQL schema
 * (users, visitors, visitor_passes, visit_logs) so the MVP runs
 * instantly with zero external services for the demo.
 *
 * For production, switch to MySQL using mysql-schema.sql + mysql2
 * (see backend/db.mysql.example.js for a ready reference implementation).
 */
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function defaultStore() {
  return {
    users: [],
    visitors: [],
    visitor_passes: [],
    visit_logs: [],
    _seq: { users: 0, visitors: 0, visitor_passes: 0, visit_logs: 0 },
  };
}

function load() {
  if (!fs.existsSync(DATA_FILE)) {
    const init = defaultStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(init, null, 2));
    return init;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function nextId(store, table) {
  store._seq[table] = (store._seq[table] || 0) + 1;
  return store._seq[table];
}

const db = {
  insert(table, row) {
    const store = load();
    const id = nextId(store, table);
    const record = { id, ...row, created_at: new Date().toISOString() };
    store[table].push(record);
    save(store);
    return record;
  },
  all(table) {
    return load()[table];
  },
  find(table, predicate) {
    return load()[table].find(predicate);
  },
  filter(table, predicate) {
    return load()[table].filter(predicate);
  },
  update(table, id, patch) {
    const store = load();
    const idx = store[table].findIndex((r) => r.id === Number(id));
    if (idx === -1) return null;
    store[table][idx] = { ...store[table][idx], ...patch, updated_at: new Date().toISOString() };
    save(store);
    return store[table][idx];
  },
  reset() {
    save(defaultStore());
  },
};

module.exports = db;
