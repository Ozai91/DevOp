import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const directory = mkdtempSync(join(tmpdir(), 'comic-smoke-'));
const child = spawn(process.execPath, ['server/main.mjs'], {
  env: { ...process.env, PORT: '0', COMIC_DATA_DIR: directory },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
child.stderr.on('data', chunk => { output += chunk; });
try {
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timed out. ' + output)), 10000);
    child.stdout.on('data', chunk => {
      const match = String(chunk).match(/listening on port (\d+)/);
      if (match) { clearTimeout(timer); resolve(Number(match[1])); }
    });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: ' + code + ' ' + output)); });
    child.once('error', error => { clearTimeout(timer); reject(error); });
  });
  const base = 'http://127.0.0.1:' + port;
  const page = await fetch(base + '/comic/1');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /id="root"/);
  const catalog = await (await fetch(base + '/api/catalog')).json();
  const comic = catalog[0];
  const post = (path, body) => fetch(base + '/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const order = {
    name: 'Sample Reader', email: 'reader@example.com', address: '1 Main Street',
    city: 'Portland', region: 'OR', postal: '97201', requestId: 'smoke-order',
    items: [{ id: comic.id, quantity: 1, priceCents: Math.round(comic.price * 100) }],
  };
  const first = await (await post('orders', order)).json();
  const retry = await (await post('orders', order)).json();
  assert.equal(first.reference, retry.reference);
  assert.equal((await (await fetch(base + '/api/catalog')).json())[0].stock, comic.stock - 1);
  assert.equal((await post('contact', { name: 'Reader', email: 'reader@example.com', subject: 'Question', message: 'Hello' })).status, 201);
  assert.equal((await post('newsletter', { email: 'reader@example.com' })).status, 201);
  console.log('Production server smoke check passed.');
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGTERM');
    await once(child, 'exit');
  }
  rmSync(directory, { recursive: true, force: true });
}
