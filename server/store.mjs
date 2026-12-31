import { openStore } from './database.mjs';

const clean = value => typeof value === 'string' ? value.trim() : '';
const emailValid = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

export function createApi(store) {
  return async function api(req, res) {
    const route = (req.url || '').split('?')[0];
    if (req.method === 'GET' && route === '/catalog') return reply(res, 200, store.listComics());
    if (req.method !== 'POST') return reply(res, 405, { error: 'Method unavailable.' });
    let body;
    try {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      body = JSON.parse(raw);
      if (!body || typeof body !== 'object') throw new Error();
    } catch { return reply(res, 400, { error: 'Please provide valid form details.' }); }
    const created = new Date().toISOString();
    try {
      if (route === '/newsletter') {
        const email = clean(body.email).toLowerCase();
        if (!emailValid(email)) return reply(res, 400, { error: 'Enter a valid email address.' });
        store.db.prepare('INSERT OR IGNORE INTO subscribers VALUES (?, ?)').run(email, created);
      } else if (route === '/contact') {
        const name = clean(body.name), email = clean(body.email), subject = clean(body.subject), message = clean(body.message);
        if (!name || !emailValid(email) || !subject || !message) return reply(res, 400, { error: 'Complete all contact fields.' });
        store.db.prepare('INSERT INTO messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(name, email, subject, message, created);
      } else if (route === '/orders') {
        const customer = Object.fromEntries(['name', 'email', 'address', 'city', 'region', 'postal'].map(key => [key, clean(body[key])]));
        if (Object.values(customer).some(value => !value) || !emailValid(customer.email) || !Array.isArray(body.items) || !body.items.length)
          return reply(res, 400, { error: 'Complete the shipping details and cart.' });
        if (body.requestId && (typeof body.requestId !== 'string' || body.requestId.length > 100))
          return reply(res, 400, { error: 'Invalid order reference.' });
        return reply(res, 201, store.placeOrder(customer, body.items, body.requestId));
      } else return reply(res, 404, { error: 'Unknown action.' });
      return reply(res, 201, { ok: true });
    } catch (error) {
      return reply(res, error.status || 500, { error: error.status ? error.message : 'Unable to save right now. Please try again.' });
    }
  };
}

export function storePlugin(catalog) {
  const install = server => {
    const store = openStore(catalog);
    const api = createApi(store);
    server.middlewares.use('/api', (req, res) => { void api(req, res); });
    server.httpServer?.once('close', () => store.close());
  };
  return { name: 'comic-central-store', configureServer: install, configurePreviewServer: install };
}
