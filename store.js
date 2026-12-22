(function (root, factory) {
  const store = factory();
  if (typeof module === "object" && module.exports) module.exports = store;
  if (root) root.SlabDemoStore = store;
})(typeof globalThis === "undefined" ? this : globalThis, function () {
  const KEY = "slab-packs-local-demo-v1";
  const STARTING_CREDITS = 500;
  const PACK_COST = 25;
  const SELLBACK_CREDITS = 40;
  const STACK_LIMIT = 5;

  function initialState() {
    return {
      version: 1,
      demoCredits: STARTING_CREDITS,
      vault: [],
      stack: [],
      transactions: [{
        id: 1,
        label: "Demo balance initialized",
        detail: "Sample credits · no cash value",
        delta: STARTING_CREDITS,
        createdAt: new Date().toISOString(),
      }],
      nextId: 2,
    };
  }

  function normalize(value) {
    if (!value || value.version !== 1) return initialState();
    return {
      version: 1,
      demoCredits: Number.isFinite(value.demoCredits) ? Math.max(0, value.demoCredits) : STARTING_CREDITS,
      vault: Array.isArray(value.vault) ? value.vault : [],
      stack: Array.isArray(value.stack) ? value.stack.slice(0, STACK_LIMIT) : [],
      transactions: Array.isArray(value.transactions) ? value.transactions : [],
      nextId: Number.isInteger(value.nextId) && value.nextId > 0 ? value.nextId : 1,
    };
  }

  function load(storage) {
    if (!storage) return initialState();
    try {
      const raw = storage.getItem(KEY);
      if (!raw) {
        const fresh = initialState();
        save(fresh, storage);
        return fresh;
      }
      return normalize(JSON.parse(raw));
    } catch (_) {
      return initialState();
    }
  }

  function save(state, storage) {
    if (storage) storage.setItem(KEY, JSON.stringify(state));
    return state;
  }

  function transaction(state, label, detail, delta) {
    state.transactions.unshift({
      id: state.nextId++,
      label,
      detail,
      delta,
      createdAt: new Date().toISOString(),
    });
  }

  function buyDemoPack(state, color) {
    if (state.demoCredits < PACK_COST) return { ok: false, message: "Not enough demo credits. Reset the local demo to restore its sample balance." };
    state.demoCredits -= PACK_COST;
    transaction(state, "Demo pack opened", color.toUpperCase() + " wrapper · no payment", -PACK_COST);
    return { ok: true, message: "Demo pack selected. No payment was made." };
  }

  function addToVault(state, pull) {
    if (!pull) return { ok: false, message: "Open a demo card first." };
    const card = { ...pull, id: "demo-card-" + state.nextId++ };
    state.vault.unshift(card);
    transaction(state, "Sample saved to demo Vault", card.color.toUpperCase() + " sample · local only", 0);
    return { ok: true, card, message: "Sample saved in this browser’s demo Vault." };
  }

  function addToStack(state, pull) {
    if (!pull) return { ok: false, message: "Open a demo card first." };
    if (state.stack.length >= STACK_LIMIT) return { ok: false, message: "Slab Stack demo is full (5/5)." };
    const card = { ...pull, id: "stack-card-" + state.nextId++ };
    state.stack.push(card);
    transaction(state, "Sample added to Slab Stack", card.color.toUpperCase() + " sample · local only", 0);
    return { ok: true, card, message: "Added to Slab Stack demo (" + state.stack.length + "/5)." };
  }

  function removeFromStack(state, id) {
    const index = state.stack.findIndex((card) => card.id === id);
    if (index < 0) return { ok: false, message: "That sample is no longer in the demo Stack." };
    const [card] = state.stack.splice(index, 1);
    transaction(state, "Sample removed from Slab Stack", card.color.toUpperCase() + " sample · local only", 0);
    return { ok: true, message: "Sample removed from Slab Stack." };
  }

  function sellBackDemo(state, id) {
    const index = state.vault.findIndex((card) => card.id === id);
    if (index < 0) return { ok: false, message: "That sample is no longer in the demo Vault." };
    const [card] = state.vault.splice(index, 1);
    state.demoCredits += SELLBACK_CREDITS;
    transaction(state, "Simulated sell-back", card.color.toUpperCase() + " sample · demo credits only", SELLBACK_CREDITS);
    return { ok: true, message: "Simulated sell-back complete. No money changed hands." };
  }

  function reset(storage) {
    const fresh = initialState();
    save(fresh, storage);
    return fresh;
  }

  return {
    KEY,
    STARTING_CREDITS,
    PACK_COST,
    SELLBACK_CREDITS,
    STACK_LIMIT,
    initialState,
    normalize,
    load,
    save,
    buyDemoPack,
    addToVault,
    addToStack,
    removeFromStack,
    sellBackDemo,
    reset,
  };
});
