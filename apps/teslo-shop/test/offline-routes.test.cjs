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

test('offline storefront build uses fake Prisma and anonymous routes without providers', { timeout: 240_000 }, async (t) => {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const secret = randomBytes(32).toString('hex');
  const env = {
    ...process.env,
    DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:1/fixture',
    AUTH_SECRET: secret, NEXTAUTH_SECRET: secret, AUTH_TRUST_HOST: 'true', AUTH_URL: base, NEXTAUTH_URL: base,
    NEXT_PUBLIC_PAYPAL_CLIENT_ID: 'fixture', PAYPAL_SECRET: 'fixture', PAYPAL_MERCHANT_ID: 'fixture',
    PAYPAL_OAUTH_URL: 'http://127.0.0.1:1/fixture', PAYPAL_ORDERS_URL: 'http://127.0.0.1:1/fixture', CLOUDINARY_URL: 'cloudinary://fixture:fixture@fixture',
    NEXT_TELEMETRY_DISABLED: '1', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(__dirname, 'google-font-fixture.cjs'),
    NODE_OPTIONS: `--require "${path.join(__dirname, 'fixture-preload.cjs').replaceAll(path.sep, '/')}"`,
  };
  const build = spawn(process.execPath, [next, 'build', '--webpack'], { cwd: app, env, stdio: 'inherit', windowsHide: true });
  t.after(() => stopChild(build));
  const [status] = await once(build, 'exit');
  assert.equal(status, 0, 'offline build failed');
  const child = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', String(port)], { cwd: app, env, stdio: 'inherit', windowsHide: true });
  t.after(() => stopChild(child));
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('server exited');
    try { if ((await fetch(`${base}/products`)).ok) break; } catch { /* wait for loopback */ }
    if (attempt === 99) throw new Error('server did not start');
    await delay(100);
  }
  for (const [route, expected] of [['/', 'Fixture product'], ['/gender/men', 'Fixture product'], ['/product/fixture-product', 'Synthetic course product'], ['/auth/login', 'Ingresar'], ['/auth/new-account', 'Nueva cuenta'], ['/products', 'Products Page'], ['/cart', 'Carrito'], ['/empty', 'Regresar']]) {
    const response = await fetch(`${base}${route}`);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.ok(html.includes(expected), `${route}: expected synthetic content`);
    if (route === '/product/fixture-product') {
      assert.ok(html.includes('swiper'));
      const stylesheetLinks = Array.from(html.matchAll(/href="([^" ]+\.css)"/g), match => match[1]);
      assert.ok(stylesheetLinks.length > 0);
      let hasSwiperStyles = false;
      for (const href of stylesheetLinks) {
        const css = await fetch(`${base}${href}`);
        assert.equal(css.status, 200);
        if ((await css.text()).includes('.swiper-slide')) hasSwiperStyles = true;
      }
      assert.ok(hasSwiperStyles, 'Swiper stylesheet served');
    }
  }
  for (const [route, destination] of [['/admin', '/auth/login'], ['/orders', '/auth/login'], ['/profile', '/'], ['/checkout/address', '/auth/login?redirectTo=/checkout/address']]) {
    const response = await fetch(`${base}${route}`, { redirect: 'manual' });
    assert.equal(response.status, 307, route);
    assert.equal(response.headers.get('location'), destination, route);
  }
  const providers = await fetch(`${base}/api/auth/providers`);
  assert.equal(providers.status, 200);
  assert.deepEqual(Object.keys(await providers.json()), ['credentials']);
  const session = await fetch(`${base}/api/auth/session`);
  assert.equal(session.status, 200);
  assert.ok(!(await session.json())?.user);
  assert.equal((await fetch(`${base}/nonexistent`)).status, 404);
});
