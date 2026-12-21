document.querySelector("#help").onclick = () =>
  document.querySelector("dialog").showModal();
const $ = (selector) => document.querySelector(selector);
const colors = ["blue", "purple", "orange"];
const glows = ["#146aff", "#a139ff", "#ff5715"];
let current = 0;
let revealed = false;
let entrance = "";
let tearing = false;
let tearPoints = [];
let lockedPull = null;
let revealTimer = null;
let soundOn = false;
let audioContext = null;
let canceledPointer = false;
const stack = [];
const entrances = ["spiral", "tumble", "swoop", "meteor"];
const packs = colors.map((color, index) => {
  const button = document.createElement("button");
  button.innerHTML =
    '<img draggable="false" alt="' +
    color +
    ' demo pack" src="assets/' +
    color +
    '.webp">';
  $("#packs").append(button);
  $("#dots").append(document.createElement("div"));
  button.onclick = () => (index === current ? openPack() : choose(index));
  return button;
});
function choose(index) {
  if (revealed) return;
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
    "Demo " + (current + 1) + " of 3 · " + colors[current] + " foil";
}
function openPack() {
  if (revealed || $("#reveal-panel").hidden === false) return;
  lockedPull = { color: colors[current], serial: current + 1 };
  $("#reveal-panel").hidden = false;
  $("#slab-wheel").innerHTML = Array.from({length:7},(_,i)=>'<div class="wheel-card" style="--i:'+i+'">SLAB<br>PACKS</div>').join("");
  $("#slab-wheel").classList.add("spinning");
  revealTimer = setTimeout(showPull, 2600);
  $("#open").disabled = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) showPull();
}
function showPull(){clearTimeout(revealTimer);revealed=true;$("#slab-wheel").hidden=true;$("#skip-reveal").hidden=true;$("#slab-result").hidden=false;$("#slab-result").innerHTML='<div class="graded-slab" tabindex="0"><div class="slab-card">'+lockedPull.color.toUpperCase()+'<br>DEMO PULL<br><small>SLAB PACKS · SAMPLE</small></div></div>';$("#demo-actions").hidden=false;$("#demo-status").textContent='Locked demo pull · '+lockedPull.color+' · simulated result';$("#open").disabled=false;}
$("#skip-reveal").onclick=showPull;
$("#stack-add").onclick=()=>{if(stack.length>=5)return $("#demo-status").textContent='Slab Stack demo is full (5/5)';stack.push(lockedPull);$(".slots").textContent=Array.from({length:5},(_,i)=>i<stack.length?'▣':'□').join(' ');$("#demo-status").textContent='Added to Slab Stack demo ('+stack.length+'/5)';};
$("#vault-add").onclick=()=>$("#demo-status").textContent='Saved to demo vault for this session';
$("#replay").onclick=()=>{clearTimeout(revealTimer);$("#reveal-panel").hidden=true;$("#slab-result").hidden=true;$("#demo-actions").hidden=true;$("#open").disabled=false;revealed=false;lockedPull=null;$("main").classList.remove('torn');$("#tear-overlay").classList.remove('complete');$("#tear-path").setAttribute('points','');choose(current);};
$("#slab-result").addEventListener('pointermove',e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-14+'deg');e.currentTarget.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14+'deg');});
function beginTear(event) {
  if (revealed || event.target.closest("button") || event.button !== 0) return;
  tearing = true;
  tearPoints = [point(event)];
  $("main").classList.add("tearing");
  $("main").setPointerCapture(event.pointerId);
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
  if (tearPoints.length > 3 && distance > 28) {
    $("main").classList.add("torn");
    $("output").textContent = "Pack opened · demo interaction";
    $("#tear-overlay").classList.add("complete");
    openPack();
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
$("main").addEventListener("pointerdown", beginTear);
$("main").addEventListener("pointermove", moveTear);
$("main").addEventListener("pointerup", endTear);
$("main").addEventListener("pointercancel", endTear);
$("main").addEventListener("lostpointercapture", endTear);
$("#prev").onclick = () => choose(current - 1);
$("#next").onclick = () => choose(current + 1);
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
  if (event.key === "Escape" && !$("#reveal-panel").hidden && !revealed) showPull();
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
