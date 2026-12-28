const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:http');
const { once } = require('node:events');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const app = path.resolve(__dirname, '..');
const next = require.resolve('next/dist/bin/next');

function fixtureResponse(url) {
  const key = url.pathname.split('/').at(-1);
  if (key === 'pokemon') {
    return { count: 2, next: null, previous: null, results: [1, 2].map(id => ({ name: `fixture-mon-${id}`, url: `https://pokeapi.co/api/v2/pokemon/${id}/` })) };
  }
  const id = Number(key.replace('fixture-mon-', ''));
  if (!Number.isInteger(id) || id < 1 || id > 151) return null;
  const pic = '/next.svg';
  return { id, name: `fixture-mon-${id}`, weight: 42, moves: [{ move: { name: 'fixture-move' } }], types: [{ slot: 1, type: { name: 'fixture-type' } }], sprites: { front_default: pic, back_default: pic, front_shiny: pic, back_shiny: pic, other: { dream_world: { front_default: pic } } } };
}

function spawnNext(args, env, stdio = 'inherit') {
  return spawn(process.execPath, [next, ...args], { cwd: app, env, stdio, windowsHide: true });
}

function stopChild(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const done = once(child, 'exit');
  child.kill();
  return done;
}

test('offline Next build and dashboard routes use a synthetic PokeAPI only', { timeout: 240_000 }, async (t) => {
  let requests = 0;
  const fixture = createServer((req, res) => {
    requests++;
    const data = fixtureResponse(new URL(req.url, 'http://127.0.0.1'));
    res.writeHead(data ? 200 : 404, { 'content-type': 'application/json' });
    res.end(JSON.stringify(data || { error: 'fixture not found' }));
  }).listen(0, '127.0.0.1');
  await once(fixture, 'listening');
  t.after(() => new Promise(resolve => fixture.close(resolve)));
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(__dirname, 'google-font-fixture.cjs'), DASHBOARD_POKEAPI_FIXTURE: `http://127.0.0.1:${fixture.address().port}`, NODE_OPTIONS: `--require "${path.join(__dirname, 'pokeapi-preload.cjs').replaceAll(path.sep, '/')}"` };
  const build = spawnNext(['build', '--webpack'], env);
  t.after(() => stopChild(build));
  const [status] = await once(build, 'exit');
  assert.equal(status, 0, 'offline build failed');
  assert.ok(requests > 0, 'build used the local PokeAPI fixture');

  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const child = spawnNext(['start', '-H', '127.0.0.1', '-p', String(port)], env, 'ignore');
  t.after(() => stopChild(child));
  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('dashboard server exited');
    try { if ((await fetch(`${base}/dashboard/main`)).ok) break; } catch { /* wait for loopback bind */ }
    if (attempt === 99) throw new Error('dashboard server did not start');
    await delay(100);
  }
  const root = await fetch(base, { redirect: 'manual' });
  assert.equal(root.status, 307);
  assert.equal(root.headers.get('location'), '/dashboard/main');
  const routes = [['/dashboard/main', 'Dashboard'], ['/dashboard/counter', 'Productos en el carrito'], ['/dashboard/favorites', 'No hay favoritos'], ['/dashboard/pokemons', 'fixture-mon-1'], ['/dashboard/pokemon/1', 'fixture-move'], ['/dashboard/pokemons/fixture-mon-1', 'fixture-type']];
  for (const [route, expected] of routes) {
    const response = await fetch(`${base}${route}`);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.ok(html.includes(expected), `${route}: expected content`);
    if (route === '/dashboard/pokemons') assert.ok(html.includes('href="/dashboard/pokemons/fixture-mon-1"'));
    if (route === '/dashboard/main') {
      const css = html.match(/href="([^" ]+\.css)"/);
      assert.ok(css);
      assert.equal((await fetch(`${base}${css[1]}`)).status, 200);
    }
  }
  const counter = await fetch(`${base}/api/counter`);
  assert.deepEqual(await counter.json(), { method: 'GET', count: 100 });
  assert.equal((await fetch(`${base}/nonexistent`)).status, 404);
});
