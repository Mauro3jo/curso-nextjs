const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { cpSync } = require('node:fs');
const { createServer } = require('node:net');
const { once } = require('node:events');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const app = path.resolve(__dirname, '..');

test('offline production-mode build preserves static routes and local CSS', { timeout: 180_000 }, async (t) => {
  const result = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build', '--webpack'], {
    cwd: app,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(__dirname, 'google-font-fixture.cjs') },
    stdio: 'inherit',
  });
  assert.equal(result.status, 0, 'fixture build failed');

  const standalone = path.join(app, '.next', 'standalone');
  cpSync(path.join(app, '.next', 'static'), path.join(standalone, '.next', 'static'), { recursive: true });
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const child = spawn(process.execPath, [path.join(standalone, 'server.js')], {
    cwd: standalone, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', HOSTNAME: '127.0.0.1', PORT: String(port) },
    stdio: 'ignore', windowsHide: true,
  });
  t.after(() => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const done = once(child, 'exit');
    child.kill();
    return done;
  });
  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('standalone server exited');
    try { if ((await fetch(`${base}/`)).ok) break; } catch { /* wait for loopback bind */ }
    if (attempt === 99) throw new Error('standalone server did not start');
    await delay(100);
  }
  for (const [route, expected] of [['/', 'Hola Mundo'], ['/about', 'About Page'], ['/contact', 'Contact Page'], ['/pricing', 'Pricing Page']]) {
    const response = await fetch(`${base}${route}`);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.ok(html.includes(expected), `${route}: expected content`);
    const css = html.match(/href="([^" ]+\.css)"/);
    assert.ok(css, `${route}: stylesheet link`);
    assert.equal((await fetch(`${base}${css[1]}`)).status, 200, `${route}: CSS served`);
  }
  assert.equal((await fetch(`${base}/nonexistent`)).status, 404);
});
