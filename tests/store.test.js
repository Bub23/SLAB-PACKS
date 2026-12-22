const test = require("node:test");
const assert = require("node:assert/strict");
const store = require("../store.js");

class MemoryStorage {
  constructor() { this.values = new Map(); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

test("initial demo state persists locally and reset restores only sample credits", () => {
  const storage = new MemoryStorage();
  const first = store.load(storage);
  assert.equal(first.demoCredits, store.STARTING_CREDITS);
  assert.equal(first.vault.length, 0);
  assert.equal(first.stack.length, 0);
  assert.equal(store.load(storage).demoCredits, store.STARTING_CREDITS);

  first.vault.push({ color: "blue" });
  store.save(first, storage);
  const reset = store.reset(storage);
  assert.equal(reset.demoCredits, store.STARTING_CREDITS);
  assert.deepEqual(reset.vault, []);
  assert.deepEqual(reset.stack, []);
});

test("demo pack selection deducts only non-redeemable local credits and records activity", () => {
  const state = store.initialState();
  const result = store.buyDemoPack(state, "purple");
  assert.equal(result.ok, true);
  assert.equal(state.demoCredits, store.STARTING_CREDITS - store.PACK_COST);
  assert.equal(state.transactions[0].delta, -store.PACK_COST);
  assert.match(state.transactions[0].detail, /no payment/);
});

test("demo pack selection refuses an underfunded local balance without recording a purchase", () => {
  const state = store.initialState();
  state.demoCredits = store.PACK_COST - 1;
  const before = state.transactions.length;
  const result = store.buyDemoPack(state, "blue");
  assert.equal(result.ok, false);
  assert.equal(state.demoCredits, store.PACK_COST - 1);
  assert.equal(state.transactions.length, before);
});

test("Vault, Stack, capacity, and simulated sell-back update one local state", () => {
  const state = store.initialState();
  const pull = { color: "orange", serial: 3 };
  const saved = store.addToVault(state, pull);
  assert.equal(saved.ok, true);
  assert.equal(state.vault.length, 1);

  for (let i = 0; i < store.STACK_LIMIT; i++) assert.equal(store.addToStack(state, pull).ok, true);
  assert.equal(state.stack.length, store.STACK_LIMIT);
  assert.equal(store.addToStack(state, pull).ok, false);

  const sold = store.sellBackDemo(state, saved.card.id);
  assert.equal(sold.ok, true);
  assert.equal(state.vault.length, 0);
  assert.equal(state.demoCredits, store.STARTING_CREDITS + store.SELLBACK_CREDITS);
  assert.equal(state.transactions[0].label, "Simulated sell-back");

  const stackCard = state.stack[0];
  assert.equal(store.removeFromStack(state, stackCard.id).ok, true);
  assert.equal(state.stack.length, store.STACK_LIMIT - 1);
});
