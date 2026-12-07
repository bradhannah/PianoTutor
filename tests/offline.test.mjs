// Checks Piano Tutor's offline worker (sw.js) without a browser: the real file runs against a stand-in cache, network and clock.
// A browser only starts the worker on an https page, so this is where its rules are tested.
// Run from the project folder: node tests/offline.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const BASE = 'https://someone.github.io/repo/';
function world() {
  const listeners = {};
  const stores = {};
  const timers = [];
  const net = { mode: 'ok', calls: [], bodies: {} };
  class Req {
    constructor(input, init) {
      const from = typeof input === 'string' ? null : input;
      this.url = from ? from.url : new URL(input, BASE + 'sw.js').href;
      this.method = 'GET';
      this.mode = from ? (init && from.mode === 'navigate' ? 'same-origin' : from.mode) : 'cors';
      this.cache = (init && init.cache) || (from ? from.cache : 'default');
    }
  }
  const res = (status, body, extra) => Object.assign({ status, ok: status >= 200 && status < 300, body, clone() { return res(status, body, extra); } }, extra || {});
  const keyOf = (r) => (typeof r === 'string' ? new URL(r, BASE + 'sw.js').href : r.url);
  const cacheApi = { broken: false };
  const caches = {
    open: (name) => (cacheApi.broken ? Promise.reject(new Error('cache storage broken')) : Promise.resolve({
      addAll: (list) => { stores[name] = stores[name] || new Map(); list.forEach((r) => { net.calls.push(['install', keyOf(r), r.cache]); stores[name].set(keyOf(r), res(200, 'installed ' + keyOf(r))); }); return Promise.resolve(); },
      match: (r, opt) => { const m = stores[name] || new Map(); const k = keyOf(r); if (opt && opt.ignoreSearch) { const bare = k.split('?')[0]; for (const [kk, v] of m) if (kk.split('?')[0] === bare) return Promise.resolve(v); return Promise.resolve(undefined); } return Promise.resolve(m.get(k)); },
      put: (r, v) => { stores[name] = stores[name] || new Map(); stores[name].set(keyOf(r), v); return Promise.resolve(); },
    })),
    keys: () => Promise.resolve(Object.keys(stores)),
    delete: (k) => { delete stores[k]; return Promise.resolve(true); },
  };
  const fetch = (r) => {
    const url = keyOf(r);
    net.calls.push(['fetch', url, r.cache, r.mode]);
    if (net.mode === 'offline') return Promise.reject(new TypeError('offline'));
    if (net.mode === 'stall') return new Promise(() => {});
    if (net.mode === 'late') return new Promise((resolve) => { net.release = () => resolve(res(200, 'late ' + url)); });
    if (net.mode === '404') return Promise.resolve(res(404, 'not found'));
    if (net.mode === 'redirect') return Promise.resolve(res(0, '', { type: 'opaqueredirect' }));
    return Promise.resolve(res(200, 'fresh ' + url));
  };
  const self = { location: new URL(BASE + 'sw.js'), addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting: () => Promise.resolve(), clients: { claim: () => Promise.resolve() } };
  const ctx = vm.createContext({ self, caches, fetch, Request: Req, URL, Promise, setTimeout: (f, ms) => { timers.push({ f, ms, on: true }); return timers.length - 1; }, clearTimeout: (i) => { if (timers[i]) timers[i].on = false; }, console });
  vm.runInContext(src, ctx);
  const fire = async (type, init) => {
    const waits = []; let answer;
    const ev = Object.assign({ waitUntil: (p) => waits.push(p), respondWith: (p) => { answer = p; } }, init);
    listeners[type](ev);
    return { answer, waits };
  };
  const get = (path, mode) => { const r = new Req(path); r.mode = mode || 'no-cors'; return fire('fetch', { request: r }); };
  const tick = () => new Promise((r) => setImmediate(r));
  return { fire, get, net, stores, timers, cacheApi, tick, Req };
}
const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, e }; } };
let n = 0;
async function test(name, fn) { try { await fn(); n += 1; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; } }

await test('install stores every app file, asked for straight from the server', async () => {
  const w = world(); const r = await w.fire('install', {}); await Promise.all(r.waits);
  const got = w.net.calls.filter((c) => c[0] === 'install');
  assert.equal(got.length, 7); assert.ok(got.every((c) => c[2] === 'reload'));
  assert.deepEqual([...w.stores['pianotutor-shell-v1'].keys()].slice(0, 2), [BASE, BASE + 'index.html']);
});
await test('a page with a connection gets the fresh copy, and the cache is brought up to date under the plain address', async () => {
  const w = world(); await w.fire('install', {});
  const r = await w.get('./?from=somewhere', 'navigate'); const a = await r.answer;
  assert.equal(a.body, 'fresh ' + BASE + '?from=somewhere');
  assert.equal(w.stores['pianotutor-shell-v1'].get(BASE).body, 'fresh ' + BASE + '?from=somewhere');
  assert.equal(w.stores['pianotutor-shell-v1'].size, 7, 'no extra entry for the address with a question mark');
  const f = w.net.calls.filter((c) => c[0] === 'fetch')[0]; assert.equal(f[2], 'no-cache');
  assert.ok(w.timers.every((t) => !t.on), 'no timer left running');
});
await test('with no connection the cached copy is shown at once', async () => {
  const w = world(); await w.fire('install', {}); w.net.mode = 'offline';
  const r = await w.get('index.html', 'navigate'); const a = await r.answer;
  assert.equal(a.body, 'installed ' + BASE + 'index.html'); await Promise.all(r.waits);
});
await test('a stalled connection: the cached copy after the patience runs out, and the late answer is still kept', async () => {
  const w = world(); await w.fire('install', {}); w.net.mode = 'late';
  const r = await w.get('./', 'navigate'); await w.tick();
  let done = false; r.answer.then(() => { done = true; }); await w.tick(); assert.equal(done, false, 'still waiting');
  const t = w.timers.find((x) => x.on); assert.equal(t.ms, 3000); t.f();
  const a = await r.answer; assert.equal(a.body, 'installed ' + BASE);
  w.net.release(); await Promise.all(r.waits);
  assert.equal(w.stores['pianotutor-shell-v1'].get(BASE).body, 'late ' + BASE);
});
await test('a server error or a missing file never replaces a good cached copy', async () => {
  const w = world(); await w.fire('install', {}); w.net.mode = '404';
  const r = await w.get('icon.svg'); const a = await r.answer;
  assert.equal(a.body, 'installed ' + BASE + 'icon.svg'); assert.equal(w.stores['pianotutor-shell-v1'].get(BASE + 'icon.svg').body, 'installed ' + BASE + 'icon.svg');
});
await test('anything that is not one of the app files goes to the server untouched and is not kept', async () => {
  const w = world(); await w.fire('install', {});
  let r = await w.get('design/wireframes/build.mjs', 'navigate'); let a = await r.answer;
  assert.equal(a.body, 'fresh ' + BASE + 'design/wireframes/build.mjs'); assert.equal(w.stores['pianotutor-shell-v1'].size, 7);
  assert.equal(w.net.calls.filter((c) => c[0] === 'fetch').pop()[3], 'navigate', 'the request itself is passed on');
  w.net.mode = 'redirect'; r = await w.get('design', 'navigate'); a = await r.answer; assert.equal(a.type, 'opaqueredirect', 'a redirect is handed back to the browser');
  w.net.mode = '404'; r = await w.get('nothing-here', 'navigate'); a = await r.answer; assert.equal(a.status, 404);
  w.net.mode = 'offline'; r = await w.get('design/', 'navigate'); const s = await settle(r.answer); assert.equal(s.ok, false, 'offline, a page that is not the app fails as it would without the worker');
});
await test('a cache that cannot be opened does not stop the page loading', async () => {
  const w = world(); await w.fire('install', {}); w.cacheApi.broken = true;
  const r = await w.get('./', 'navigate'); const a = await r.answer; assert.equal(a.body, 'fresh ' + BASE);
});
await test('other sites are left alone, and so is anything that is not a GET', async () => {
  const w = world(); await w.fire('install', {});
  const req = new w.Req('https://example.com/x.js'); let r = await w.fire('fetch', { request: req }); assert.equal(r.answer, undefined);
  const post = new w.Req('./'); post.method = 'POST'; r = await w.fire('fetch', { request: post }); assert.equal(r.answer, undefined);
});
await test('fonts come from the cache first and are kept after the first fetch', async () => {
  const w = world();
  const req = new w.Req('https://fonts.gstatic.com/s/font.woff2'); let r = await w.fire('fetch', { request: req }); let a = await r.answer; await w.tick();
  assert.equal(a.body, 'fresh https://fonts.gstatic.com/s/font.woff2');
  w.net.mode = 'offline'; r = await w.fire('fetch', { request: req }); a = await r.answer; assert.equal(a.body, 'fresh https://fonts.gstatic.com/s/font.woff2');
});
console.log(process.exitCode ? '\nSome checks failed.' : `\nAll ${n} checks passed.`);
