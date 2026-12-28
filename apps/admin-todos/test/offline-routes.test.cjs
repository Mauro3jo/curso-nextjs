const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { createServer } = require('node:net');
const { once } = require('node:events');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const app = path.resolve(__dirname, '..');
const next = require.resolve('next/dist/bin/next');

function stopChild(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const done = once(child, 'exit');
  child.kill();
  return done;
}

test('offline build and anonymous HTTP routes require neither DB nor OAuth', { timeout: 180_000 }, async (t) => {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const secret = randomBytes(32).toString('hex');
  const env = {
    ...process.env,
    DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:1/fixture',
    GITHUB_ID: 'fixture', GITHUB_SECRET: 'fixture', GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: 'fixture',
    NEXTAUTH_URL: base, NEXTAUTH_URL_INTERNAL: base, NEXTAUTH_SECRET: secret, AUTH_SECRET: secret,
    NEXT_TELEMETRY_DISABLED: '1', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(__dirname, 'google-font-fixture.cjs'),
    NODE_OPTIONS: `--require "${path.join(__dirname, 'no-external-fetch.cjs').replaceAll(path.sep, '/')}"`,
  };
  const build = spawn(process.execPath, [next, 'build', '--webpack'], { cwd: app, env, stdio: 'inherit', windowsHide: true });
  t.after(() => stopChild(build));
  const [status] = await once(build, 'exit');
  assert.equal(status, 0, 'fixture build failed');
  const child = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', String(port)], { cwd: app, env, stdio: 'inherit', windowsHide: true });
  t.after(() => stopChild(child));
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('server exited');
    try { if ((await fetch(`${base}/api/hello`)).ok) break; } catch { /* wait for loopback */ }
    if (attempt === 99) throw new Error('server did not start');
    await delay(100);
  }
  const hello = await fetch(`${base}/api/hello`);
  assert.deepEqual(await hello.json(), { hola: 'mundo' });
  const providers = await fetch(`${base}/api/auth/providers`);
  assert.equal(providers.status, 200);
  assert.deepEqual(Object.keys(await providers.json()).sort(), ['credentials', 'github', 'google']);
  const session = await fetch(`${base}/api/auth/session`);
  assert.equal(session.status, 200);
  assert.ok(!(await session.json()).user);
  assert.equal((await fetch(`${base}/api/todos`)).status, 401);
  assert.equal((await fetch(`${base}/api/todos/fixture`)).status, 404);
  assert.equal((await fetch(`${base}/api/seed`)).status, 404);
  for (const route of ['/dashboard', '/dashboard/rest-todos', '/dashboard/server-todos']) {
    const response = await fetch(`${base}${route}`, { redirect: 'manual' });
    assert.equal(response.status, 307, route);
    assert.match(response.headers.get('location'), /\/api\/auth\/signin/);
  }
  for (const [route, expected] of [['/dashboard/cookies', 'Tabs'], ['/dashboard/cart', 'Productos en el carrito']]) {
    const response = await fetch(`${base}${route}`, { headers: { cookie: 'selectedTab=2' } });
    assert.equal(response.status, 200, route);
    assert.ok((await response.text()).includes(expected), route);
  }
  assert.equal((await fetch(`${base}/nonexistent`)).status, 404);
});
