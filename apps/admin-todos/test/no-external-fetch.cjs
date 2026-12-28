const originalFetch = globalThis.fetch;
globalThis.fetch = function offlineFetch(input, init) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error(`External fetch prohibited in offline tests: ${url.hostname}`);
  }
  return originalFetch(input, init);
};
