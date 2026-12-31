import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { openStore } from './database.mjs';
import { createApi } from './store.mjs';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const customer = { name: 'Sample Reader', email: 'reader@example.com', address: '1 Main Street', city: 'Portland', region: 'OR', postal: '97201' };

test('orders reserve stock and cancellation restores it', () => {
  const directory = mkdtempSync(join(tmpdir(), 'comic-store-'));
  const store = openStore(catalog, directory);
  try {
    const comic = store.listComics()[0];
    const order = store.placeOrder(customer, [{ id: comic.id, quantity: 2 }]);
    assert.equal(store.listComics()[0].stock, comic.stock - 2);
    assert.equal(order.total, (Math.round(comic.price * 100) * 2 + 599 + Math.round(Math.round(comic.price * 100) * 2 * .08)) / 100);
    store.updateOrder(order.reference, 'cancelled');
    assert.equal(store.listComics()[0].stock, comic.stock);
    assert.throws(() => store.updateOrder(order.reference, 'cancelled'));
    assert.throws(() => store.placeOrder(customer, [{ id: comic.id, quantity: 99 }]));
    assert.equal(store.listComics()[0].stock, comic.stock);
  } finally { store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('retries reuse the original order and changed prices leave stock untouched', () => {
  const directory = mkdtempSync(join(tmpdir(), 'comic-retry-'));
  const store = openStore(catalog, directory);
  try {
    const comic = store.listComics()[0];
    const items = [{ id: comic.id, quantity: 1, priceCents: Math.round(comic.price * 100) }];
    const first = store.placeOrder(customer, items, 'same-attempt');
    assert.deepEqual(store.placeOrder(customer, items, 'same-attempt'), first);
    assert.equal(store.listComics()[0].stock, comic.stock - 1);
    assert.throws(() => store.placeOrder(customer, [{ ...items[0], priceCents: 1 }]));
    assert.equal(store.listComics()[0].stock, comic.stock - 1);
  } finally { store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('API serves catalog and persists contact and subscription submissions', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'comic-api-'));
  const store = openStore(catalog, directory);
  const api = createApi(store);
  const request = async (method, url, body) => {
    const req = Readable.from(body === undefined ? [] : [JSON.stringify(body)]);
    Object.assign(req, { method, url });
    const result = {};
    const res = {
      writeHead(status) { result.status = status; },
      end(data) { result.body = JSON.parse(data); },
    };
    await api(req, res);
    return result;
  };
  const post = (path, body) => request('POST', path, body);
  try {
    const response = await request('GET', '/catalog');
    assert.equal(response.body.length, catalog.length);
    assert.equal((await post('/newsletter', { email: 'reader@example.com' })).status, 201);
    await post('/newsletter', { email: 'reader@example.com' });
    assert.equal(store.db.prepare('SELECT count(*) AS count FROM subscribers').get().count, 1);
    assert.equal((await post('/contact', { name: 'Reader', email: 'reader@example.com', subject: 'Question', message: 'Hello' })).status, 201);
    assert.equal(store.db.prepare('SELECT count(*) AS count FROM messages').get().count, 1);
    assert.equal((await post('/orders', { ...customer, items: [{ id: -1, quantity: 1 }] })).status, 409);
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
