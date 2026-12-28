const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('../../../scripts/load-ts.cjs');

test('Redux counter preserves initial value, update, and zero floor', () => {
  const counter = loadTs('my-dashboard', 'src/store/counter/counterSlice.ts');
  let state = counter.default(undefined, { type: '@@init' });
  assert.equal(state.count, 5);
  state = counter.default(state, counter.initCounterState(100));
  assert.equal(state.count, 100);
  state = counter.default(state, counter.initCounterState(20));
  assert.equal(state.count, 100);
  state = counter.default(state, counter.addOne());
  assert.equal(state.count, 101);
  state = counter.default(state, counter.substractOne());
  assert.equal(state.count, 100);
  state = counter.default(state, counter.resetCount(-1));
  assert.equal(state.count, 0);
  assert.equal(counter.default(state, counter.substractOne()).count, 0);
});

test('favorites toggle and restore without using real browser storage', () => {
  const storage = new Map();
  const pokemons = loadTs('my-dashboard', 'src/store/pokemons/pokemons.ts', {}, {
    localStorage: { setItem: (key, value) => storage.set(key, value) },
  });
  const pokemon = { id: '1', name: 'fixture-mon-1' };
  let state = pokemons.default(undefined, { type: '@@init' });
  state = pokemons.default(state, pokemons.toggleFavorite(pokemon));
  assert.equal(state.favorites['1'].name, pokemon.name);
  assert.deepEqual(JSON.parse(storage.get('favorite-pokemons')), { '1': pokemon });
  state = pokemons.default(state, pokemons.toggleFavorite(pokemon));
  assert.equal(Object.keys(state.favorites).length, 0);
  state = pokemons.default(state, pokemons.setFavoritePokemons({ '1': pokemon }));
  assert.equal(state.favorites['1'].name, pokemon.name);
});
