const fixture = process.env.DASHBOARD_POKEAPI_FIXTURE;
if (!fixture || !/^http:\/\/127\.0\.0\.1:\d+$/.test(fixture)) {
  throw new Error('Offline dashboard requires an explicit loopback fixture');
}
const originalFetch = globalThis.fetch;
globalThis.fetch = function offlineFetch(input, init) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === 'pokeapi.co' && url.protocol === 'https:' && url.pathname.startsWith('/api/v2/pokemon')) {
    return originalFetch(`${fixture}${url.pathname}${url.search}`, init);
  }
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error(`External requests are prohibited in offline tests: ${url.hostname}`);
  }
  return originalFetch(input, init);
};
