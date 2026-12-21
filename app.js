document.querySelector("#help").onclick = () =>
  document.querySelector("dialog").showModal();
const $ = (selector) => document.querySelector(selector);
const colors = ["blue", "purple", "orange"];
const glows = ["#146aff", "#a139ff", "#ff5715"];
let current = 0;
let revealed = false;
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
  revealed = !revealed;
  $("main").classList.toggle("reveal", revealed);
  $("h1").innerHTML = revealed
    ? "Your <span>reveal</span>"
    : "Choose your <span>pack</span>";
  $("#open").innerHTML = revealed
    ? "Choose another"
    : 'Open pack <i aria-hidden="true"></i>';
  if (revealed) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = "<div>" + $("svg").outerHTML + "SLAB PACKS</div>";
    $("#packs").append(card);
    $("output").textContent = "Demo artwork · " + colors[current];
  } else {
    $(".card").remove();
    choose(current);
  }
  $("#open").focus({ preventScroll: true });
}
$("#prev").onclick = () => choose(current - 1);
$("#next").onclick = () => choose(current + 1);
$("#open").onclick = openPack;
document.addEventListener("keydown", (event) => {
  if ($("dialog").open) return;
  if (event.key === "ArrowLeft") choose(current - 1);
  if (event.key === "ArrowRight") choose(current + 1);
});
let start;
$("section").ontouchstart = (e) => (start = e.touches[0].clientX);
$("section").ontouchend = (e) => {
  const delta = start - e.changedTouches[0].clientX;
  if (Math.abs(delta) > 45) choose(current + Math.sign(delta));
};
choose(0);
