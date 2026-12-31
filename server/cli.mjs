import { readFileSync } from 'node:fs';
import { openStore } from './database.mjs';
const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const store = openStore(catalog);
const [command, value, next] = process.argv.slice(2);
try {
  if (command === 'inventory') console.table(store.listComics(true).map(({ id, title, price, stock, active }) => ({ id, title, price, stock, active })));
  else if (command === 'add-comic' || command === 'edit-comic') {
    const details = JSON.parse(readFileSync(command === 'add-comic' ? value : next, 'utf8'));
    for (const field of ['title', 'publisher', 'author', 'issue', 'description', 'image'])
      if (typeof details[field] !== 'string' || !details[field].trim()) throw new Error('Missing comic field: ' + field);
    if (command === 'add-comic') {
      const price = Math.round(Number(details.price) * 100), stock = Number(details.stock);
      if (!Number.isSafeInteger(price) || price < 1 || !Number.isSafeInteger(stock) || stock < 0) throw new Error('Provide a positive price and nonnegative stock.');
      const result = store.db.prepare('INSERT INTO comics (details, price_cents, stock) VALUES (?, ?, ?)').run(JSON.stringify(details), price, stock);
      console.log('Comic added with ID ' + result.lastInsertRowid);
    } else {
      const id = Number(value);
      if (!Number.isInteger(id) || !store.listComics(true).some(c => c.id === id)) throw new Error('Provide an existing comic ID.');
      store.db.prepare('UPDATE comics SET details = ? WHERE id = ?').run(JSON.stringify(details), id);
      console.log('Comic details updated. Price and stock can be updated separately.');
    }
  } else if (command === 'archive' || command === 'restore') {
    const id = Number(value);
    if (!Number.isInteger(id) || !store.listComics(true).some(c => c.id === id)) throw new Error('Provide an existing comic ID.');
    store.db.prepare('UPDATE comics SET active = ? WHERE id = ?').run(command === 'restore' ? 1 : 0, id);
    console.log('Catalog visibility updated.');
  }
  else if (command === 'stock') {
    const id = Number(value), stock = Number(next);
    if (!Number.isInteger(id) || !Number.isInteger(stock) || stock < 0 || !store.listComics().some(c => c.id === id)) throw new Error('Provide an existing comic ID and a nonnegative stock count.');
    store.db.prepare('UPDATE comics SET stock = ? WHERE id = ?').run(stock, id);
    console.log('Stock updated.');
  } else if (command === 'price') {
    const id = Number(value), cents = Math.round(Number(next) * 100);
    if (!Number.isInteger(id) || !Number.isSafeInteger(cents) || cents < 1 || !store.listComics().some(c => c.id === id)) throw new Error('Provide an existing comic ID and a positive price.');
    store.db.prepare('UPDATE comics SET price_cents = ? WHERE id = ?').run(cents, id);
    console.log('Price updated.');
  } else if (command === 'orders') {
    const rows = value ? store.db.prepare('SELECT * FROM orders WHERE reference = ?').all(value) : store.db.prepare('SELECT reference, status, total, created_at FROM orders ORDER BY created_at DESC').all();
    console.table(rows);
  } else if (command === 'order-status') {
    store.updateOrder(value, next);
    console.log('Order updated.');
  } else if (command === 'messages') console.table(store.db.prepare('SELECT * FROM messages ORDER BY id DESC').all());
  else if (command === 'message-read') {
    store.db.prepare("UPDATE messages SET status = 'read' WHERE id = ?").run(Number(value));
    console.log('Message marked read.');
  } else if (command === 'subscribers') console.table(store.db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all());
  else if (command === 'unsubscribe') {
    store.db.prepare('DELETE FROM subscribers WHERE email = ?').run((value || '').trim().toLowerCase());
    console.log('Subscription removed.');
  } else {
    console.log('Commands: inventory | add-comic FILE | edit-comic ID FILE | archive ID | restore ID | stock ID COUNT | price ID AMOUNT | orders [REFERENCE] | order-status REFERENCE STATUS | messages | message-read ID | subscribers | unsubscribe EMAIL');
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { store.close(); }
