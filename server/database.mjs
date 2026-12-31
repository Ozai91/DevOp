import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { calculateTotals } from '../src/data/pricing.mjs';

export const dataDirectory = process.env.COMIC_DATA_DIR || join(homedir(), '.comic-central');
export function openStore(catalog, directory = dataDirectory) {
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, 'store.sqlite'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS comics (
      id INTEGER PRIMARY KEY, details TEXT NOT NULL, price_cents INTEGER NOT NULL, stock INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS orders (
      reference TEXT PRIMARY KEY, customer TEXT NOT NULL, items TEXT NOT NULL,
      subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, tax INTEGER NOT NULL,
      total INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
      subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'unread', created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscribers (
      email TEXT PRIMARY KEY, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY);
  `);
  if (!db.prepare('PRAGMA table_info(comics)').all().some(column => column.name === 'active'))
    db.exec('ALTER TABLE comics ADD COLUMN active INTEGER NOT NULL DEFAULT 1');
  if (!db.prepare('PRAGMA table_info(orders)').all().some(column => column.name === 'request_id'))
    db.exec('ALTER TABLE orders ADD COLUMN request_id TEXT');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS orders_request_id ON orders(request_id)');
  const seed = db.prepare('INSERT OR IGNORE INTO comics (id, details, price_cents, stock) VALUES (?, ?, ?, ?)');
  for (const comic of catalog) seed.run(comic.id, JSON.stringify(comic), Math.round(comic.price * 100), 25);

  if (!db.prepare('SELECT name FROM migrations WHERE name = ?').get('jsonl-import')) {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const collection of ['orders', 'messages', 'newsletter']) {
        const file = join(directory, collection + '.jsonl');
        if (!existsSync(file)) continue;
        for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
          const row = JSON.parse(line);
          if (collection === 'newsletter') {
            db.prepare('INSERT OR IGNORE INTO subscribers VALUES (?, ?)').run(row.email.toLowerCase(), row.createdAt);
          } else if (collection === 'messages') {
            db.prepare('INSERT INTO messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)')
              .run(row.name, row.email, row.subject, row.message, row.createdAt);
          } else {
            const cents = value => Math.round(value * 100);
            const customer = Object.fromEntries(['name', 'email', 'address', 'city', 'region', 'postal'].map(key => [key, row[key]]));
            db.prepare('INSERT OR IGNORE INTO orders (reference, customer, items, subtotal, shipping, tax, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
              .run(row.reference, JSON.stringify(customer), JSON.stringify(row.items), cents(row.subtotal),
                cents(row.shipping), cents(row.tax), cents(row.total), row.status || 'pending', row.createdAt);
          }
        }
      }
      db.prepare('INSERT INTO migrations VALUES (?)').run('jsonl-import');
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }

  function listComics(includeInactive = false) {
    return db.prepare('SELECT * FROM comics WHERE active = 1 OR ? = 1 ORDER BY id').all(includeInactive ? 1 : 0).map(row => ({
      ...JSON.parse(row.details), id: row.id, price: row.price_cents / 100, stock: row.stock, active: !!row.active,
    }));
  }
  function placeOrder(customer, requested, requestId) {
    db.exec('BEGIN IMMEDIATE');
    try {
      if (requestId) {
        const existing = db.prepare('SELECT reference, total FROM orders WHERE request_id = ?').get(requestId);
        if (existing) {
          db.exec('COMMIT');
          return { reference: existing.reference, total: existing.total / 100 };
        }
      }
      const lookup = db.prepare('SELECT * FROM comics WHERE id = ?');
      const decrement = db.prepare('UPDATE comics SET stock = stock - ? WHERE id = ?');
      const seen = new Set();
      const items = [];
      for (const entry of requested) {
        if (!entry || !Number.isInteger(entry.id) || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 99 || seen.has(entry.id))
          throw Object.assign(new Error('The cart contains an invalid item.'), { status: 400 });
        seen.add(entry.id);
        const comic = lookup.get(entry.id);
        if (!comic || !comic.active || comic.stock < entry.quantity)
          throw Object.assign(new Error('An item is no longer available in the requested quantity. Refresh your cart and try again.'), { status: 409 });
        if (entry.priceCents !== undefined && entry.priceCents !== comic.price_cents)
          throw Object.assign(new Error('A price has changed. Review your updated cart before placing the order.'), { status: 409 });
        items.push({ id: comic.id, title: JSON.parse(comic.details).title, price: comic.price_cents / 100, quantity: entry.quantity });
        decrement.run(entry.quantity, entry.id);
      }
      const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
      const { shipping, tax, total } = calculateTotals(subtotal);
      const reference = randomUUID().slice(0, 8).toUpperCase();
      db.prepare('INSERT INTO orders (reference, customer, items, subtotal, shipping, tax, total, status, created_at, request_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(reference, JSON.stringify(customer), JSON.stringify(items), subtotal, shipping, tax, total, 'pending', new Date().toISOString(), requestId || null);
      db.exec('COMMIT');
      return { reference, total: total / 100 };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function updateOrder(reference, status) {
    const transitions = { pending: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: [], cancelled: [] };
    db.exec('BEGIN IMMEDIATE');
    try {
      const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(reference);
      if (!order || !transitions[order.status]?.includes(status)) throw new Error('Order or status transition is invalid.');
      if (status === 'cancelled') {
        const restore = db.prepare('UPDATE comics SET stock = stock + ? WHERE id = ?');
        for (const item of JSON.parse(order.items)) restore.run(item.quantity, item.id);
      }
      db.prepare('UPDATE orders SET status = ? WHERE reference = ?').run(status, reference);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  return { db, listComics, placeOrder, updateOrder, close: () => db.close() };
}
