#!/usr/bin/env node
// Fills Sentry with a realistic error history for the workshop.
//
// The script starts a real Plosia server in “seed mode” and runs
// scenarios of hundreds of virtual customers through it. The errors happen in the real shop code,
// so Sentry gets real stack traces, routes and users.
// Event times are spread over the last few days, and releases follow the 2.5.0 rollout date.
//
//   npm run seed:sentry                 # standard volume (~500 events)
//   npm run seed:sentry -- --scale=0.5  # half as much
//
// Run it on the morning of the workshop so that “last day/week” queries return meaningful data.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

if (!process.env.SENTRY_DSN) {
  console.error('SENTRY_DSN is required in .env: without it the events have nowhere to go.');
  process.exit(1);
}

const scale = Number(process.argv.find((a) => a.startsWith('--scale='))?.split('=')[1] ?? 1);
const DAY = 24 * 60 * 60;
const now = Math.floor(Date.now() / 1000);
const WINDOW_START = now - 10 * DAY; // 10 days of history
const RELEASE_25 = now - 7 * DAY; // 2.5.0 was rolled out a week ago
const OLD_RELEASE = 'plosia@2.4.0';
const NEW_RELEASE = 'plosia@2.5.0';

// ---------- randomness (deterministic, so that runs are similar) ----------
let seed = 20261022;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
const n = (count) => Math.max(1, Math.round(count * scale));

// Visit time: people buy more in the afternoon and evening Moscow time, rarely at night.
function visitTime(from, to = now - 15 * 60) {
  for (;;) {
    const ts = from + Math.floor(rand() * (to - from));
    const hourMsk = new Date((ts + 3 * 3600) * 1000).getUTCHours();
    const weight = hourMsk < 7 ? 0.15 : hourMsk < 10 ? 0.6 : hourMsk < 19 ? 0.9 : 1;
    if (rand() < weight) return ts;
  }
}

const FIRST = ['anna', 'ivan', 'olga', 'pavel', 'maria', 'dmitry', 'elena', 'sergey', 'nastya', 'artem', 'ksenia', 'egor', 'vera', 'kirill', 'alina', 'roman', 'daria', 'nikita', 'polina', 'gleb'];
const LAST = ['koshkina', 'murzin', 'pushkova', 'barsikov', 'kotov', 'usova', 'hvostov', 'lapkina', 'mirkin', 'sokolova', 'tigrov', 'ryzhova'];
const NAMES = ['Anna', 'Ivan', 'Olga', 'Pavel', 'Maria', 'Dmitry', 'Elena', 'Sergey', 'Nastya', 'Artyom', 'Ksenia', 'Egor'];

// ---------- server in seed mode ----------
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['--import', './src/instrument.mjs', 'src/server.mjs'], {
  cwd: root,
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', PLOSIA_SEED_MODE: '1', SENTRY_ENVIRONMENT: 'production' },
  stdio: ['ignore', 'ignore', 'pipe'],
});
let serverErr = '';
server.stderr.on('data', (d) => (serverErr += d));
await waitForServer();

// ---------- “customer” HTTP client with cookies ----------
class Visitor {
  constructor(ts) {
    this.ts = ts;
    this.cookies = {};
  }

  release() {
    return this.ts < RELEASE_25 ? OLD_RELEASE : NEW_RELEASE;
  }

  async req(method, url, body) {
    this.ts = Math.min(this.ts + int(2, 25), now - 60); // a little time passes between actions, but never into the future
    const res = await fetch(base + url, {
      method,
      headers: {
        'content-type': 'application/json',
        cookie: Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '),
        'x-seed-ts': String(this.ts),
        'x-seed-release': this.release(),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const eq = pair.indexOf('=');
      const value = pair.slice(eq + 1);
      if (value) this.cookies[pair.slice(0, eq)] = value;
      else delete this.cookies[pair.slice(0, eq)];
    }
    const data = await res.json().catch(() => ({}));
    stats.requests++;
    if (res.status >= 500) stats.errors5xx++;
    return { status: res.status, data };
  }

  async register() {
    const first = pick(FIRST);
    const email = `${first}.${pick(LAST)}${int(1, 999)}@example.com`;
    const r = await this.req('POST', '/api/auth/register', { email, password: 'meow-meow-1', name: pick(NAMES) });
    if (r.status !== 201) return this.req('POST', '/api/auth/login', { email, password: 'meow-meow-1' });
    return r;
  }

  login(email, password = 'meow1234') {
    return this.req('POST', '/api/auth/login', { email, password });
  }
}

const stats = { requests: 0, errors5xx: 0 };

// ---------- catalog: for picking products ----------
const catalog = {
  cats: (await (await fetch(`${base}/api/catalog/cats`)).json()).items,
  food: (await (await fetch(`${base}/api/catalog/food`)).json()).items,
};
const filters = await (await fetch(`${base}/api/catalog/filters`)).json();

async function browse(v, kind, params) {
  const qs = new URLSearchParams(params).toString();
  return v.req('GET', `/api/catalog/${kind}${qs ? `?${qs}` : ''}`);
}

// Browsing the catalog with filters that exist in only one section.
async function browseSafely(v) {
  if (chance(0.5)) await browse(v, 'cats', { breed: pick(filters.cats.breeds).id });
  else await browse(v, 'food', { kind: pick(filters.food.kinds).id });
}

async function fillCart(v, { foodCount = int(1, 3), withCat = chance(0.25) } = {}) {
  for (let i = 0; i < foodCount; i++) await v.req('POST', '/api/cart/items', { productId: pick(catalog.food).id, qty: int(1, 3) });
  if (withCat) await v.req('POST', '/api/cart/items', { productId: pick(catalog.cats).id });
  return (await v.req('GET', '/api/cart')).data;
}

const CONTACTS = () => ({ name: pick(NAMES), phone: `+7 9${int(10, 99)} ${int(100, 999)}-${int(10, 99)}-${int(10, 99)}`, email: `buyer${int(1, 9999)}@example.com` });
const CARD = { number: '4242 4242 4242 4242', expiry: '12/29', cvc: '123' };

async function checkoutCourier(v) {
  const order = await v.req('POST', '/api/checkout', {
    contacts: CONTACTS(),
    delivery: { type: 'courier', city: pick(['Moscow', 'Saint Petersburg', 'Yekaterinburg']), address: `${int(1, 99)} Cat St.` },
  });
  if (order.status !== 201) return order;
  return v.req('POST', '/api/checkout/pay', { orderId: order.data.order.id, card: CARD });
}

// ---------- scenarios ----------
const scenarios = {
  // A regular purchase with courier delivery. Sometimes the payment gateway does not respond in time, sometimes the mail fails.
  // Before 2.5.0 we do not run payments: the gateway timeout was different back then, and the error messages would not match.
  async purchase(ts) {
    const v = new Visitor(ts);
    await browseSafely(v);
    await v.register();
    await fillCart(v);
    if (ts >= RELEASE_25) await checkoutCourier(v);
  },

  // A promo code entered in lowercase, and a quantity change in the cart.
  async promoLowercaseQty(ts) {
    const v = new Visitor(ts);
    const cart = await fillCart(v, { foodCount: int(2, 3), withCat: chance(0.3) });
    await v.req('POST', '/api/cart/promo', { code: pick(['meow10', 'Meow10', 'kitten50', 'murr15', 'fish300']) });
    const food = cart.items.find((i) => i.type === 'food');
    if (!food) return;
    for (let i = 0, tries = int(1, 3); i < tries; i++) {
      await v.req('PATCH', `/api/cart/items/${food.id}`, { qty: Math.min(food.qty + i + 1, 20) });
    }
  },

  // The same path with the code in uppercase: no errors, needed as a realistic background.
  async promoUppercaseQty(ts) {
    const v = new Visitor(ts);
    const cart = await fillCart(v, { foodCount: 2, withCat: false });
    await v.req('POST', '/api/cart/promo', { code: pick(['MEOW10', 'KITTEN50']) });
    const food = cart.items.find((i) => i.type === 'food');
    if (food) await v.req('PATCH', `/api/cart/items/${food.id}`, { qty: food.qty + 1 });
  },

  // Promo codes with typos: the 4xx that marketing asked us to send to Sentry.
  async promoRejected(ts) {
    const v = new Visitor(ts);
    await fillCart(v, { foodCount: 1, withCat: false });
    await v.req('POST', '/api/cart/promo', { code: pick(['AUTUMN25', 'AUTUMN25', 'MURR15', 'FISH300', 'CATS2026', 'MEOW100']) });
  },

  // Pickup: Kazan and Novosibirsk.
  async pickupBroken(ts) {
    const v = new Visitor(ts);
    await v.register();
    await fillCart(v, { foodCount: int(1, 2) });
    const city = pick(['Kazan', 'Kazan', 'Novosibirsk']);
    for (let i = 0, tries = int(1, 2); i < tries; i++) {
      await v.req('GET', `/api/checkout/pickup-points?city=${encodeURIComponent(city)}`);
    }
    if (chance(0.5)) await checkoutCourier(v); // some people give up and choose courier delivery
  },

  // Pickup where everything works.
  async pickupOk(ts) {
    const v = new Visitor(ts);
    await v.register();
    await fillCart(v, { foodCount: 1 });
    const city = pick(['Moscow', 'Saint Petersburg', 'Yekaterinburg']);
    const points = await v.req('GET', `/api/checkout/pickup-points?city=${encodeURIComponent(city)}`);
    const point = points.data.items?.[0];
    if (!point) return;
    const order = await v.req('POST', '/api/checkout', { contacts: CONTACTS(), delivery: { type: 'pickup', city, pointId: point.id } });
    if (order.status === 201) await v.req('POST', '/api/checkout/pay', { orderId: order.data.order.id, card: CARD });
  },

  // A filter shared by cats and food, used in both sections within one minute.
  async sharedFilter(ts) {
    const v = new Visitor(ts);
    const params = chance(0.6) ? { age: pick(['kitten', 'adult', 'senior']) } : { price_max: pick(['3000', '5000', '50000']) };
    const [first, second] = chance(0.65) ? ['food', 'cats'] : ['cats', 'food'];
    await browse(v, first, params);
    await browse(v, second, params);
  },

  // A customer who signed in before the 2.5.0 rollout: an old refresh token.
  async staleSession(ts) {
    const v = new Visitor(ts);
    v.cookies.plosia_rt = legacyRefreshToken(`u-${int(2000, 2400)}`);
    await v.req('POST', '/api/auth/refresh');
    if (chance(0.2)) await v.req('POST', '/api/auth/refresh');
    await browseSafely(v);
  },

  // Customers whose old orders contain discontinued food open the receipt.
  async oldReceipt(ts) {
    const v = new Visitor(ts);
    const [email, orderId] = pick([
      ['murka@plosia.dev', 'PL-10412'],
      ['barsik@plosia.dev', 'PL-10398'],
      ['sonya@plosia.dev', 'PL-10377'],
    ]);
    await v.login(email);
    await v.req('GET', '/api/orders');
    await v.req('GET', `/api/orders/${orderId}/receipt`);
  },
};

// Old refresh tokens were issued without a kid in the header and signed with JWT_SECRET.
function legacyRefreshToken(sub) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = RELEASE_25 - int(1, 20) * DAY;
  const data = `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ sub, type: 'refresh', iat, exp: iat + 30 * DAY })}`;
  const secret = process.env.JWT_SECRET || 'plosia-dev-secret';
  return `${data}.${crypto.createHmac('sha256', secret).update(data).digest('base64url')}`;
}

// ---------- run plan ----------
// [scenario, number of visits, period]
const plan = [
  ['purchase', n(40), 'before'],
  ['oldReceipt', n(4), 'before'],
  ['purchase', n(170), 'after'],
  ['promoLowercaseQty', n(72), 'after'],
  ['promoUppercaseQty', n(30), 'after'],
  ['promoRejected', n(45), 'after'],
  ['pickupBroken', n(42), 'after'],
  ['pickupOk', n(25), 'after'],
  ['sharedFilter', n(28), 'after'],
  ['staleSession', n(80), 'after'],
  ['oldReceipt', n(6), 'after'],
];

const jobs = [];
for (const [name, count, period] of plan) {
  for (let i = 0; i < count; i++) {
    const ts = period === 'before' ? visitTime(WINDOW_START, RELEASE_25 - 600) : visitTime(RELEASE_25 + 1800);
    jobs.push({ name, ts });
  }
}
// sharedFilter relies on the shared cache, so we run it separately, one at a time.
const sequential = jobs.filter((j) => j.name === 'sharedFilter');
const parallel = jobs.filter((j) => j.name !== 'sharedFilter').sort(() => rand() - 0.5);

console.log(`Plosia → Sentry: ${jobs.length} visits, ~10 days of history, release 2.5.0 at ${new Date(RELEASE_25 * 1000).toLocaleString('en-US')}`);

const started = Date.now();
let done = 0;
const progress = () => process.stdout.write(`\r  visits: ${done}/${jobs.length}, requests: ${stats.requests}, 5xx: ${stats.errors5xx}`);

await runPool(parallel, 6, async (job) => {
  await scenarios[job.name](job.ts);
  done++;
  progress();
});
for (const job of sequential) {
  await scenarios[job.name](job.ts);
  done++;
  progress();
}

console.log('\n  Sending events to Sentry...');
const { flushed } = await (await fetch(`${base}/__seed/flush`, { method: 'POST' })).json();
server.kill();
if (!flushed) console.warn('  Not all events reached Sentry: check your internet connection and run again.');
console.log(`Done in ${Math.round((Date.now() - started) / 1000)} s. 5xx responses: ${stats.errors5xx}.`);
console.log('Events will show up in Sentry within a minute.');
process.exit(0);

// ---------- utilities ----------
async function runPool(items, size, worker) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) await worker(queue.shift());
    }),
  );
}

function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port: p } = srv.address();
      srv.close(() => resolve(p));
    });
  });
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${base}/healthz`);
      if (res.ok) return;
    } catch {
      // still starting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  console.error('The server did not start:\n' + serverErr);
  server.kill();
  process.exit(1);
}
