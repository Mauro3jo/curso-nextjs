const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const loadTs = require('../../../scripts/load-ts.cjs');

test('hydration gate preserves a matching server snapshot and enables client rendering', () => {
  let snapshots;
  const { useIsHydrated } = loadTs('teslo-shop', 'src/hooks/useIsHydrated.ts', { react: { useSyncExternalStore: (subscribe, client, server) => { snapshots = { subscribe, client, server }; return server(); } } });
  assert.equal(useIsHydrated(), false);
  assert.equal(snapshots.client(), true);
  assert.equal(snapshots.server(), false);
  assert.equal(typeof snapshots.subscribe(), 'function');
});

test('PayPal button retains capture/USD payload and ignores a capture without an ID', async () => {
  const file = path.resolve(__dirname, '../src/components/paypal/PayPalButton.tsx');
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX }, fileName: file,
  }).outputText;
  const sandboxModule = { exports: {} };
  const transactions = [], checks = [];
  vm.runInNewContext(code, { module: sandboxModule, exports: sandboxModule.exports, require(id) {
    if (id === '@paypal/react-paypal-js') return { PayPalButtons() {}, usePayPalScriptReducer: () => [{ isPending: false }] };
    if (id === '@/actions') return { setTransactionId: async (...args) => { transactions.push(args); return { ok: true }; }, paypalCheckPayment: async id => { checks.push(id); } };
    return require(id);
  } }, { filename: file });
  const { props } = sandboxModule.exports.PayPalButton({ orderId: 'fixture-order', amount: 12.345 }).props.children;
  let payload;
  const transaction = await props.createOrder({}, { order: { create: async body => { payload = JSON.parse(JSON.stringify(body)); return 'fixture-transaction'; } } });
  assert.equal(transaction, 'fixture-transaction');
  assert.deepEqual(payload, { intent: 'CAPTURE', purchase_units: [{ invoice_id: 'fixture-order', amount: { currency_code: 'USD', value: '12.35' } }] });
  assert.deepEqual(transactions, [['fixture-order', 'fixture-transaction']]);
  await props.onApprove({}, { order: { capture: async () => ({}) } });
  assert.deepEqual(checks, []);
  await props.onApprove({}, { order: { capture: async () => ({ id: 'fixture-transaction' }) } });
  assert.deepEqual(checks, ['fixture-transaction']);
});
