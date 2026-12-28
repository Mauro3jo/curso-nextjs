// This preload is only enabled by the offline test child processes. No real Prisma client is constructed.
const Module = require('node:module');
const originalLoad = Module._load;
const product = {
  id: '11111111-1111-4111-8111-111111111111', title: 'Fixture product', description: 'Synthetic course product',
  inStock: 5, price: 10, sizes: ['S', 'M'], slug: 'fixture-product', tags: ['fixture'], gender: 'men',
  categoryId: '22222222-2222-4222-8222-222222222222',
  ProductImage: [{ id: 1, url: '100042301_0_2000.jpg' }, { id: 2, url: '100042301_alt.jpg' }],
};
class FixturePrismaClient {
  product = {
    findMany: async ({ where, skip = 0, take = 12 } = {}) => (!where?.gender || where.gender === 'men' ? [product] : []).slice(skip, skip + take),
    count: async ({ where } = {}) => (!where?.gender || where.gender === 'men' ? 1 : 0),
    findFirst: async ({ where } = {}) => where?.slug === product.slug ? product : null,
    findUnique: async ({ where } = {}) => where?.slug === product.slug ? product : null,
  };
  country = { findMany: async () => [{ id: 'XX', name: 'Fixture country' }] };
  category = { findMany: async () => [{ id: product.categoryId, name: 'Fixture category' }] };
}
Module._load = function offlineLoad(request, parent, isMain) {
  const loaded = originalLoad.apply(this, arguments);
  if (request === '@prisma/client') return { ...loaded, PrismaClient: FixturePrismaClient };
  return loaded;
};
const originalFetch = globalThis.fetch;
globalThis.fetch = function offlineFetch(input, init) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error(`External fetch prohibited in fixture tests: ${url.hostname}`);
  }
  return originalFetch(input, init);
};
