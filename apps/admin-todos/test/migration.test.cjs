const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('../../../scripts/load-ts.cjs');

const fakeEnv = { process: { env: { GITHUB_ID: 'fixture', GITHUB_SECRET: 'fixture', GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: 'fixture' } } };

test('stable NextAuth v4 adapter delegates to a supplied Prisma interface', async () => {
  const calls = [];
  const user = { id: 'fixture-user', email: 'fixture@example.test' };
  const prisma = { user: { findUnique: async ({ where }) => { calls.push(where.id); return user; } } };
  const { authOptions } = loadTs('admin-todos', 'src/auth/auth-options.ts', { '@/lib/prisma': prisma, '@/auth/actions/auth-actions': { signInEmailPassword: async () => null } }, fakeEnv);
  assert.equal(authOptions.session.strategy, 'jwt');
  assert.deepEqual(Array.from(authOptions.providers, p => p.id), ['google', 'github', 'credentials']);
  assert.equal((await authOptions.adapter.getUser(user.id)).email, user.email);
  assert.deepEqual(calls, [user.id]);
});

function itemFixture(userId) {
  const writes = [];
  const records = [{ id: 'a', userId: 'alice', description: 'one', complete: false }, { id: 'b', userId: 'bob', description: 'two', complete: false }];
  const prisma = {
    todo: {
      findFirst: async ({ where }) => records.find(record => record.id === where.id) || null,
      update: async ({ where, data }) => { writes.push(where.id); return { ...records.find(record => record.id === where.id), ...data }; },
    },
  };
  return {
    writes,
    handlers: loadTs('admin-todos', 'src/app/api/todos/[id]/route.ts', { '@/lib/prisma': prisma, '@/auth/actions/auth-actions': { getUserSessionServer: async () => userId ? { id: userId } : null } }),
  };
}

function put(id) {
  return new Request(`http://127.0.0.1/api/todos/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ complete: true }) });
}

test('async route params retain owner isolation for reads and writes', async () => {
  const { handlers, writes } = itemFixture('alice');
  const segment = id => ({ params: Promise.resolve({ id }) });
  assert.equal((await handlers.GET(new Request('http://127.0.0.1/api/todos/b'), segment('b'))).status, 404);
  assert.equal((await handlers.PUT(put('b'), segment('b'))).status, 404);
  assert.deepEqual(writes, []);
  const own = await handlers.GET(new Request('http://127.0.0.1/api/todos/a'), segment('a'));
  assert.equal(own.status, 200);
  assert.equal((await own.json()).userId, 'alice');
  const updated = await handlers.PUT(put('a'), segment('a'));
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).complete, true);
  assert.deepEqual(writes, ['a']);
  const anonymous = itemFixture(null);
  assert.equal((await anonymous.handlers.PUT(put('a'), segment('a'))).status, 404);
  assert.deepEqual(anonymous.writes, []);
});

test('cart cookie client APIs preserve add, decrement, and remove behavior', () => {
  const store = new Map();
  const actions = loadTs('admin-todos', 'src/shopping-cart/actions/actions.ts', {
    'cookies-next/client': { getCookie: key => store.get(key), hasCookie: key => store.has(key), setCookie: (key, value) => store.set(key, value) },
  });
  actions.addProductToCart('fixture');
  actions.addProductToCart('fixture');
  assert.equal(actions.getCookieCart().fixture, 2);
  actions.removeSingleItemFromCart('fixture');
  assert.equal(actions.getCookieCart().fixture, 1);
  actions.removeProductFromCart('fixture');
  assert.equal(Object.keys(actions.getCookieCart()).length, 0);
});
