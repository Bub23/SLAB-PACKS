document.querySelector("#help").onclick = () =>
  document.querySelector("dialog").showModal();
const $ = (selector) => document.querySelector(selector);
const demoStore = window.SlabDemoStore;
let demoStorage = null;
try { demoStorage = window.localStorage; } catch (_) {}
let demoState = demoStore.load(demoStorage);
function persistDemoState() {
  try { demoStore.save(demoState, demoStorage); return true; }
  catch (_) { return false; }
}
const colors = ["blue", "purple", "orange"];
const glows = ["#146aff", "#a139ff", "#ff5715"];
let current = 0;
let revealed = false;
let entrance = "";
let tearing = false;
let tearPoints = [];
let lockedPull = null;
let selectedCard = null;
let soundOn = false;
let audioContext = null;
let canceledPointer = false;
const entrances = ["spiral", "tumble", "swoop", "meteor"];
const previews = {
  home: ["HOME", "Slab Packs · interactive demo", "Rip. Collect. Explore. Choose a demo pack to open, then try the connected Slab Stack and product previews. All pulls and actions are simulated."],
  labs: ["SLAB LABS", "Product preview", "A future space for pack battles and direct collector trades. These concepts are not active in this demo."],
  grab: ["SLAB GRAB", "Giveaway concept preview", "A future destination for giveaway visibility. No live giveaway or entry is available here."],
  vault: ["MY VAULT", "Session demo vault", "Save a revealed sample using the demo vault action. Nothing is an account asset and this preview resets when the page reloads."],
};
document.querySelectorAll(".destinations button").forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    document.querySelectorAll(".destinations button").forEach((item) => item.removeAttribute("aria-current"));
    button.setAttribute("aria-current", "page");
    const preview = $("#preview-view");
    const isPreview = view !== "packs";
    $("main").hidden = isPreview;
    preview.hidden = !isPreview;
    if (!isPreview) { preview.replaceChildren(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (view === "home") {
      renderDashboard(preview);
    } else if (view === "stack") {
      renderStack(preview);
    } else if (view === "vault") {
      renderVault(preview);
    } else {
      const [title, eyebrow, description] = previews[view];
      preview.innerHTML = '<p class="eyebrow">'+eyebrow.toUpperCase()+'</p><h1>'+title+'</h1><p>'+description+'</p><button class="back-packs">Explore Slab Packs</button>';
    }
    preview.querySelectorAll(".back-packs").forEach((button) => button.onclick = () => document.querySelector('[data-view="packs"]').click());
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});
const cardArt = {
  blue: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 490"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#073c83"/><stop offset="1" stop-color="#12d8f0"/></linearGradient><radialGradient id="r"><stop stop-color="#7cf7ff"/><stop offset="1" stop-color="#3465dc"/></radialGradient></defs><rect width="360" height="490" fill="url(#g)"/><path d="M0 350 125 95l65 135 67-110 103 230v140H0" fill="#071a48"/><circle cx="180" cy="198" r="83" fill="url(#r)" stroke="#fff" stroke-width="5"/><path d="M114 202q66-101 132 0l-15 82h-102z" fill="#14214e" stroke="#d5fbff" stroke-width="5"/><path d="m145 170 35-53 35 53-35 32z" fill="#d9fbff"/><path d="M150 246q30 25 60 0" fill="none" stroke="#fff" stroke-width="7"/><path d="m45 62 18 40 44 6-34 28 10 44-38-24-38 24 10-44-34-28 44-6z" fill="#d9faff" opacity=".8"/></svg>',
  purple: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 490"><defs><linearGradient id="g" x2=".8" y2="1"><stop stop-color="#55218e"/><stop offset="1" stop-color="#f09aff"/></linearGradient></defs><rect width="360" height="490" fill="url(#g)"/><circle cx="182" cy="210" r="135" fill="none" stroke="#f8d779" stroke-width="3"/><path d="m0 315 110-220 70 125 72-145 108 240v175H0" fill="#27113f"/><path d="M120 215q-8-93 64-97 70 5 57 97l40 86-98 50-102-50z" fill="#ac62d1" stroke="#ffe7ff" stroke-width="5"/><path d="m134 171 47-71 47 71-47 42z" fill="#ffd9fa"/><path d="M157 251q27 21 54 0" fill="none" stroke="#fff" stroke-width="6"/><path d="M30 75h72M66 39v72M274 91h55M301 64v55" stroke="#ffe186" stroke-width="5"/></svg>',
  orange: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 490"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#9d280b"/><stop offset="1" stop-color="#ffb236"/></linearGradient></defs><rect width="360" height="490" fill="url(#g)"/><path d="m0 355 93-135 66 56 83-172 118 183v203H0" fill="#301316"/><circle cx="180" cy="190" r="102" fill="#ffd076" opacity=".9"/><path d="M117 208q-10-92 63-95 70 5 62 95l29 91-91 50-92-50z" fill="#b44824" stroke="#fff0c4" stroke-width="5"/><path d="m132 164 48-70 48 70-48 44z" fill="#fff0c4"/><path d="M154 251q27 22 54 0" fill="none" stroke="#fff" stroke-width="6"/><path d="m51 66 16 34 37 5-27 26 7 38-33-18-34 18 7-38-27-26 37-5z" fill="#fff0c4"/><path d="M274 325h65M306 293v64" stroke="#ffda78" stroke-width="6"/></svg>'
};
const embers = '<path d="M30 490q10-75 45-118-5 50 20 65-2-50 40-94-8 66 22 90 18-45 48-68-9 55 12 72 26-58 57-82-9 65 17 81 12-55 40-76-4 62 29 79 24-43 50-58-14 47 25 72 19-46 47-64-4 68 28 101z" fill="#ff631e" opacity=".86"/><path d="M45 490q31-83 64-109-4 45 27 63 20-52 47-68 2 61 28 74 29-68 61-82-12 69 41 87 20-39 49-52-3 49 27 87z" fill="#ffd44f"/><g fill="#fff3a0"><circle cx="52" cy="315" r="5"/><circle cx="302" cy="278" r="4"/><circle cx="80" cy="365" r="3"/><circle cx="270" cy="344" r="6"/></g>';
const artUri = (color) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(cardArt[color].replace('</svg>', embers + '</svg>'));
const formatDemoCredits = (amount) => Math.round(amount).toLocaleString() + " demo credits";
const formatActivityDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Local demo activity" : date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};
function renderDashboard(target) {
  target.className = "dashboard-view";
  const activity = demoState.transactions.map((item) =>
    '<li><span><strong>' + item.label + '</strong><small>' + item.detail + ' · ' + formatActivityDate(item.createdAt) + '</small></span><b class="delta">' + (item.delta ? (item.delta > 0 ? "+" : "−") + Math.abs(item.delta) + " demo credits" : "—") + '</b></li>'
  ).join("") || '<li class="empty-copy">No demo activity yet. Open a sample pack to begin.</li>';
  const collection = demoState.vault.slice(0, 3).map((card) =>
    '<article class="mini-collectible"><img src="' + artUri(card.color) + '" alt="Original ' + card.color + ' demo card artwork"><strong>' + card.color.toUpperCase() + ' SAMPLE</strong><small>Demo Vault</small></article>'
  ).join("") || '<p class="empty-copy">Your local demo Vault is empty. Save a sample pull after opening it.</p>';
  target.innerHTML = '<div class="dashboard-head"><div><p class="eyebrow">SLAB PACKS · LOCAL DEMO DASHBOARD</p><h1>Welcome to your <span>vault</span></h1><p class="dashboard-lead">Explore the pack opener, collect sample cards, and try the connected demo areas.</p></div><button class="gold-cta" data-destination="packs">Open demo packs</button></div>' +
    '<p class="local-disclosure"><strong>DEMO DATA · THIS BROWSER ONLY</strong> Credits and activity are simulated and stored in this browser. They have no cash value and are not shared with the operator.</p>' +
    '<section class="metric-grid" aria-label="Demo account summary"><article><small>DEMO BALANCE · NO CASH VALUE</small><strong>' + formatDemoCredits(demoState.demoCredits) + '</strong><span>Sample credits for testing buttons</span></article><article><small>CARDS IN DEMO VAULT</small><strong>' + demoState.vault.length + '</strong><span>Local sample collection</span></article><article><small>SLAB STACK</small><strong>' + demoState.stack.length + ' / 5</strong><span>Illustrative bundled-card preview</span></article><article><small>LOCAL DEMO EVENTS</small><strong>' + demoState.transactions.length + '</strong><span>Stored only in this browser</span></article></section>' +
    '<div class="dashboard-columns"><section class="dashboard-panel featured-panel"><div class="panel-heading"><div><p class="eyebrow">THE MAIN EVENT</p><h2>Choose a sealed demo pack</h2></div><span class="demo-tag">NO PAYMENT</span></div><div class="dashboard-packs">' + colors.map((color, index) => '<button class="dashboard-pack" data-pack-index="' + index + '"><img src="assets/' + color + '.webp" alt="' + color + ' demo wrapper"><span>' + color.toUpperCase() + ' FOIL</span><small>' + formatDemoCredits(demoStore.PACK_COST) + ' · simulated</small></button>').join("") + '</div><p class="panel-note">A demo pack click records a simulated credit change only. No checkout, cash, or physical cards.</p></section><section class="dashboard-panel"><div class="panel-heading"><div><p class="eyebrow">YOUR LOCAL COLLECTION</p><h2>Recent sample pulls</h2></div><button class="quiet-cta" data-destination="vault">Manage Vault</button></div><div class="mini-collection">' + collection + '</div><button class="quiet-cta" data-destination="stack">View five-slot Stack</button></section></div>' +
    '<div class="dashboard-columns lower-columns"><section class="dashboard-panel"><div class="panel-heading"><div><p class="eyebrow">SIMULATED LEDGER</p><h2>Transaction history</h2></div><span class="demo-tag">LOCAL ONLY</span></div><ul class="activity-list">' + activity + '</ul><p class="panel-note">Entries are local demo records. They are not payment receipts or operator-visible account activity.</p></section><section class="dashboard-panel account-panel"><p class="eyebrow">SAFE DEMO CONTROLS</p><h2>Reset this browser</h2><p>Clear this browser’s sample credits, Vault, Stack, and demo transactions, then start with a clean sample balance.</p><button class="reset-demo" data-reset-demo>Reset local demo state</button></section></div>';
  target.querySelectorAll("[data-destination]").forEach((button) => button.addEventListener("click", () => {
    const destination = button.dataset.destination;
    document.querySelector('[data-view="' + destination + '"]').click();
  }));
  target.querySelectorAll("[data-pack-index]").forEach((button) => button.addEventListener("click", () => {
    const destination = document.querySelector('[data-view="packs"]');
    destination.click();
    choose(Number(button.dataset.packIndex));
  }));
  target.querySelector("[data-reset-demo]").onclick = resetLocalDemo;
}
function renderStack(target) {
  target.className = "stack-view";
  target.innerHTML = '<div class="destination-head"><div><p class="eyebrow">DEMO ONLY · LOCAL BROWSER STATE</p><h1>SLAB <span>STACK</span></h1><p>Five numbered spaces for sample slabs. No shipment is created or requested.</p></div><button class="gold-cta" data-destination="packs">Open demo packs</button></div><p class="local-disclosure"><strong>LOCAL DEMO</strong> This Stack is stored only in this browser and is not shared with the operator.</p><div class="stack-slots">' + Array.from({ length: demoStore.STACK_LIMIT }, (_, index) => {
    const card = demoState.stack[index];
    return '<article class="stack-slot"><b>' + String(index + 1).padStart(2, "0") + '</b>' + (card ? '<img src="' + artUri(card.color) + '" alt="Original ' + card.color + ' demo card art"><span>' + card.color.toUpperCase() + ' · DEMO</span><button data-remove-stack="' + card.id + '">Remove sample</button>' : '<span class="empty-slot">EMPTY SLOT</span>') + '</article>';
  }).join("") + '</div><p class="panel-note">Demo Stack items are local samples. This prototype does not request shipping.</p>';
  target.querySelectorAll("[data-destination]").forEach((button) => button.onclick = () => document.querySelector('[data-view="' + button.dataset.destination + '"]').click());
  target.querySelectorAll("[data-remove-stack]").forEach((button) => button.onclick = () => {
    demoStore.removeFromStack(demoState, button.dataset.removeStack);
    persistDemoState();
    updateStackStrip();
    renderStack(target);
  });
}
function renderVault(target, query = "") {
  target.className = "vault-view";
  const cards = demoState.vault.filter((card) => card.color.includes(query.trim().toLowerCase()));
  target.innerHTML = '<div class="destination-head"><div><p class="eyebrow">MY VAULT · DEMO COLLECTION</p><h1>Sample <span>Vault</span></h1><p>Manage the demo pulls saved in this browser.</p></div><button class="gold-cta" data-destination="packs">Open demo packs</button></div><p class="local-disclosure"><strong>DEMO ONLY · NO OWNERSHIP CLAIMS</strong> Sample cards are not physical inventory. This browser’s demo data is not shared with the operator and resets when you choose.</p><div class="vault-toolbar"><label>Find a sample card <input id="vault-search" type="search" placeholder="Filter by color" value="' + query.replace(/[&<>"']/g, "") + '"></label><span>' + demoState.vault.length + ' local demo samples</span></div><div class="vault-grid">' + (cards.map((card) => '<article class="vault-card"><img src="' + artUri(card.color) + '" alt="Original ' + card.color + ' demo card artwork"><div><p class="eyebrow">SAMPLE PULL · DEMO</p><h2>' + card.color.toUpperCase() + ' SERIES</h2><p>Illustrative card · no verified valuation</p><div class="vault-card-actions"><button data-stack-card="' + card.id + '">Add to Stack</button><button class="sellback-button" data-sell-card="' + card.id + '">Simulate sell-back</button></div></div></article>').join("") || '<p class="empty-copy">No sample cards match. Open a demo pack and save its pull to add one here.</p>') + '</div>';
  target.querySelectorAll("[data-destination]").forEach((button) => button.onclick = () => document.querySelector('[data-view="' + button.dataset.destination + '"]').click());
  target.querySelector("#vault-search").addEventListener("input", (event) => {
    const query = event.currentTarget.value;
    const caret = event.currentTarget.selectionStart;
    renderVault(target, query);
    const search = target.querySelector("#vault-search");
    search.focus();
    search.setSelectionRange(caret, caret);
  });
  target.querySelectorAll("[data-stack-card]").forEach((button) => button.onclick = () => {
    const card = demoState.vault.find((item) => item.id === button.dataset.stackCard);
    const result = demoStore.addToStack(demoState, card);
    persistDemoState();
    updateStackStrip();
    renderVault(target, query);
    showToast(target, result.message);
  });
  target.querySelectorAll("[data-sell-card]").forEach((button) => button.onclick = () => {
    const result = demoStore.sellBackDemo(demoState, button.dataset.sellCard);
    persistDemoState();
    renderVault(target, query);
    showToast(target, result.message);
  });
}
function showToast(target, message) {
  const note = document.createElement("p");
  note.className = "local-disclosure action-feedback";
  note.setAttribute("role", "status");
  note.textContent = message;
  target.prepend(note);
}
function resetLocalDemo() {
  if (!window.confirm("Reset this browser’s Slab Packs demo credits, collection, Stack, and activity?")) return;
  demoState = demoStore.reset(demoStorage);
  document.querySelector('[data-view="home"]').click();
}
const packs = colors.map((color, index) => {
  const button = document.createElement("button");
  button.innerHTML =
    '<img draggable="false" alt="' +
    color +
    ' demo pack" src="assets/' +
    color +
    '.webp"><span class="pack-fallback" aria-hidden="true"><img alt="" src="' + artUri(color) + '"><b>DEMO PACK</b></span>';
  const wrapper = button.querySelector("img");
  wrapper.onerror = () => { wrapper.hidden = true; button.querySelector(".pack-fallback").classList.add("visible"); };
  wrapper.onload = () => { if (!wrapper.naturalWidth) wrapper.onerror(); };
  $("#packs").append(button);
  $("#dots").append(document.createElement("div"));
  button.onclick = () => {
    if (index !== current) choose(index);
  };
  return button;
});
function choose(index) {
  if (revealed || lockedPull) return;
  current = (index + 3) % 3;
  const choices = entrances.filter((path) => path !== entrance);
  entrance = choices[Math.floor(Math.random() * choices.length)];
  $("main").dataset.entrance = entrance;
  $("main").classList.remove("arrive");
  void $("main").offsetWidth;
  $("main").classList.add("arrive");
  packs.forEach((button, i) => {
    button.className =
      "pack " + ["active", "right", "left"][(i - current + 3) % 3];
    button.setAttribute("aria-pressed", i === current);
    $("#dots").children[i].className = i === current ? "current" : "";
  });
  document.documentElement.style.setProperty("--glow", glows[current]);
  $("output").textContent =
    "Selected demo pack " + (current + 1) + " of 3 · " + colors[current] + " foil. " + demoStore.PACK_COST + " demo credits · no cash value.";
  $("#open").textContent = "Buy demo pack";
}
function openPack() {
  if (revealed || $("#reveal-panel").hidden === false) return;
  const purchase = demoStore.buyDemoPack(demoState, colors[current]);
  if (!purchase.ok) {
    $("output").textContent = purchase.message;
    return;
  }
  persistDemoState();
  // The sample result is fixed here, before any wrapper or card animation.
  lockedPull = { color: colors[current], serial: current + 1 };
  selectedCard = null;
  $("main").classList.add("opening-flow");
  $("#reveal-panel").hidden = false;
  $("#opening-stage").hidden = false;
  $("#opening-stage").classList.remove("wrapper-sliced");
  $("#opening-wrapper").src = "assets/" + colors[current] + ".webp";
  $("#opening-pack").style.setProperty("--opening-foil", 'url("assets/' + colors[current] + '.webp")');
  $("#unopened-cards").hidden = true;
  $("#unopened-cards").querySelectorAll(".sealed-card").forEach((card) => {
    card.classList.remove("is-selected");
    card.setAttribute("aria-pressed", "false");
  });
  $("#open-selected").hidden = true;
  $("#slab-wheel").hidden = true;
  $("#slab-result").hidden = true;
  $("#skip-reveal").hidden = true;
  $("#quick-open").hidden = false;
  $("#opening-instructions").textContent = "Click or slice the wrapper to see the unopened cards";
  $("#demo-status").textContent = purchase.message + " Cost: " + demoStore.PACK_COST + " local demo credits. Sample pull locked.";
  $("#opening-stage").scrollIntoView({ block: "center" });
}
function slicePack(angle = -48) {
  if (!lockedPull || revealed || $("#opening-stage").hidden || $("#opening-stage").classList.contains("wrapper-sliced")) return;
  const radians = angle * Math.PI / 180;
  const tear = $("#opening-pack");
  tear.style.setProperty("--tear-rotation", (angle - 90) + "deg");
  tear.style.setProperty("--foil-left-x", (Math.sin(radians) * 26) + "px");
  tear.style.setProperty("--foil-left-y", (-Math.cos(radians) * 26) + "px");
  tear.style.setProperty("--foil-right-x", (-Math.sin(radians) * 26) + "px");
  tear.style.setProperty("--foil-right-y", (Math.cos(radians) * 26) + "px");
  $("#opening-stage").classList.add("wrapper-sliced");
  $("#opening-instructions").textContent = "The wrapper is open. Choose one card to turn it over.";
  $("#quick-open").hidden = true;
  $("#unopened-cards").hidden = false;
  $("#demo-status").textContent = "Wrapper opened · three illustrative cards remain sealed · sample pull still locked";
  document.querySelector(".sealed-card").focus({ preventScroll: true });
  playTone(150, .16);
}
$("#quick-open").onclick = slicePack;
function activateOnTouch(button, action) {
  button.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch" || event.button !== 0) return;
    event.preventDefault();
    action();
  });
}
activateOnTouch($("#skip-reveal"), showPull);
function selectSealedCard(card) {
  if (!lockedPull || revealed || $("#unopened-cards").hidden) return;
  selectedCard = Number(card.dataset.card);
  document.querySelectorAll(".sealed-card").forEach((item) => {
    const selected = item === card;
    item.classList.toggle("is-selected", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  $("#opening-instructions").textContent = "Card turned over · open the selected demo card when ready";
  $("#demo-status").textContent = "Demo card " + (selectedCard + 1) + " selected · sample pull remains locked";
  $("#open-selected").hidden = false;
  $("#skip-reveal").hidden = false;
  $("#skip-reveal").textContent = "Skip reveal motion";
  $("#open-selected").focus({ preventScroll: true });
}
document.querySelectorAll(".sealed-card").forEach((card) => card.addEventListener("click", () => selectSealedCard(card)));
$("#open-selected").onclick = showPull;
function showPull(){if(!lockedPull||revealed||selectedCard===null)return;revealed=true;$("#opening-stage").hidden=true;$("#slab-wheel").hidden=true;$("#skip-reveal").hidden=true;$("#tear-path").setAttribute('points','');$("#tear-glow").setAttribute('points','');$("#tear-overlay").classList.remove('complete');$("#slab-result").hidden=false;$("#slab-result").innerHTML='<div class="graded-slab" tabindex="0"><div class="grade-label">SLAB PACKS · DEMO SAMPLE<br><strong>GRADE 10</strong></div><img class="sample-card-art" alt="Original '+lockedPull.color+' demo collectible card art" src="'+artUri(lockedPull.color)+'"><div class="slab-card-title">'+lockedPull.color.toUpperCase()+' SERIES · SAMPLE PULL</div></div>';$("#demo-actions").hidden=false;$("#demo-status").textContent='Locked demo pull · '+lockedPull.color+' · simulated result';$("#open").disabled=false;$("#slab-result").scrollIntoView({block:"center"});}
$("#skip-reveal").onclick=showPull;
function currentPull() { return lockedPull && { color: lockedPull.color, serial: lockedPull.serial }; }
function updateStackStrip() {
  $(".slots").textContent = Array.from({ length: demoStore.STACK_LIMIT }, (_, index) => index < demoState.stack.length ? "▣" : "□").join(" ");
}
$("#stack-add").onclick=()=>{const result=demoStore.addToStack(demoState,currentPull());if(result.ok)persistDemoState();updateStackStrip();$("#demo-status").textContent=result.message;};
$("#vault-add").onclick=()=>{const result=demoStore.addToVault(demoState,currentPull());if(result.ok)persistDemoState();$("#demo-status").textContent=result.message;};
$("#sellback-add").onclick=()=>{
  const saved=demoStore.addToVault(demoState,currentPull());
  if(!saved.ok){$("#demo-status").textContent=saved.message;return;}
  const sale=demoStore.sellBackDemo(demoState,saved.card.id);
  if(sale.ok)persistDemoState();
  $("#demo-status").textContent=sale.message+" Added "+demoStore.SELLBACK_CREDITS+" non-redeemable demo credits.";
};
$("#replay").onclick=()=>{$("#reveal-panel").hidden=true;$("#opening-stage").hidden=false;$("#opening-stage").classList.remove('wrapper-sliced');$("#quick-open").hidden=false;$("#unopened-cards").hidden=true;document.querySelectorAll(".sealed-card").forEach((card)=>{card.classList.remove('is-selected');card.setAttribute('aria-pressed','false');});$("#open-selected").hidden=true;$("#slab-wheel").hidden=true;$("#skip-reveal").hidden=true;$("#slab-result").hidden=true;$("#demo-actions").hidden=true;$("#open").disabled=false;revealed=false;lockedPull=null;selectedCard=null;$("main").classList.remove('opening-flow','torn');$("#tear-overlay").classList.remove('complete');$("#tear-path").setAttribute('points','');$("#tear-glow").setAttribute('points','');choose(current);};
$("#slab-result").addEventListener('pointermove',e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-14+'deg');e.currentTarget.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14+'deg');});
function beginTear(event) {
  if (!lockedPull || $("#opening-stage").hidden || $("#opening-stage").classList.contains("wrapper-sliced") || revealed || !event.target.closest(".opening-pack") || event.button !== 0) return;
  tearing = true;
  tearPoints = [point(event)];
  $("main").classList.add("tearing");
  $("#opening-stage").setPointerCapture(event.pointerId);
  drawTear();
}
function moveTear(event) {
  if (!tearing) return;
  tearPoints.push(point(event));
  drawTear();
}
function point(event) {
  const bounds = $("main").getBoundingClientRect();
  return [event.clientX - bounds.left, event.clientY - bounds.top];
}
function endTear(event) {
  if (!tearing) return;
  tearing = false;
  $("main").classList.remove("tearing");
  if (event && (event.type === "pointercancel" || event.type === "lostpointercapture")) {
    $("#tear-path").setAttribute("points", "");
    $("#tear-glow").setAttribute("points", "");
    return;
  }
  const distance = Math.hypot(tearPoints.at(-1)[0] - tearPoints[0][0], tearPoints.at(-1)[1] - tearPoints[0][1]);
  if (distance < 8 && tearPoints.length < 3) {
    // A tap on the sealed wrapper is the mouse/touch equivalent of the Open wrapper control.
    slicePack();
    return;
  }
  if (tearPoints.length > 3 && distance > 28) {
    $("main").classList.add("torn");
    $("output").textContent = "Pack opened · demo interaction";
    $("#tear-overlay").classList.add("complete");
    const [x1, y1] = tearPoints[0];
    const [x2, y2] = tearPoints[tearPoints.length - 1];
    slicePack(Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI);
  } else {
    $("#tear-path").setAttribute("points", "");
    $("#tear-glow").setAttribute("points", "");
  }
}
function drawTear() {
  const points = tearPoints.map((value) => value.join(",")).join(" ");
  $("#tear-path").setAttribute("points", points);
  $("#tear-glow").setAttribute("points", points);
}
$("main").insertAdjacentHTML("beforeend", '<svg id="tear-overlay" aria-hidden="true"><polyline id="tear-path"/><polyline id="tear-glow"/></svg>');
$("#opening-stage").addEventListener("pointerdown", beginTear);
$("#opening-stage").addEventListener("pointermove", moveTear);
$("#opening-stage").addEventListener("pointerup", endTear);
$("#opening-stage").addEventListener("pointercancel", endTear);
$("#opening-stage").addEventListener("lostpointercapture", endTear);
$("#prev").onclick = () => choose(current - 1);
$("#next").onclick = () => choose(current + 1);
$("#opening-pack").addEventListener("click", () => slicePack());
$("#open").onclick = openPack;
$("#sound").onclick = () => {
  soundOn = !soundOn;
  $("#sound").textContent = soundOn ? "Sound on" : "Sound off";
  $("#sound").setAttribute("aria-pressed", String(soundOn));
  if (soundOn) playTone(420, .06);
};
function playTone(frequency, duration) {
  if (!soundOn) return;
  audioContext ||= new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.035, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
}
$("#open").addEventListener("click", () => playTone(220, .12));
$("#slab-result").addEventListener("click", () => playTone(620, .16));
document.addEventListener("keydown", (event) => {
  if ($("dialog").open) return;
  if (event.key === "ArrowLeft") choose(current - 1);
  if (event.key === "ArrowRight") choose(current + 1);
  if (event.key === "Escape" && !$("#reveal-panel").hidden && !revealed && selectedCard !== null) showPull();
});
let start;
$("section").ontouchstart = (e) => (start = e.touches[0].clientX);
$("section").ontouchend = (e) => {
  if (start === undefined) return;
  const delta = start - e.changedTouches[0].clientX;
  start = undefined;
  if (Math.abs(delta) > 45) choose(current + Math.sign(delta));
};
choose(0);
updateStackStrip();
document.querySelector('[data-view="home"]').click();
