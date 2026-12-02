// PixelPal — all game progress is saved locally in your browser.
const defaultState = {
  name: "Mochi", coins: 30, hunger: 78, happiness: 86, hygiene: 72, energy: 90,
  level: 1, day: 1, lastVisit: new Date().toDateString(), bow: false, thoughtsSeen: 0
};
let state = loadState();
const $ = (id) => document.getElementById(id);
const quotes = [
  "I don't know what taxes are, but I know you are my favourite person.",
  "If being cute was a full-time job, I would be employee of the month.",
  "Today I saw a dust particle. We made eye contact. It was intense.",
  "You + me + absolutely no responsibilities. That's the dream.",
  "I tried to catch my tail today. The tail won.",
  "Reminder: drink water. I would, but I am literally pixels."
];
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem("pixelpal-save"));
    if (!saved) return {...defaultState};
    return {...defaultState, ...saved};
  } catch { return {...defaultState}; }
}
function saveState() { localStorage.setItem("pixelpal-save", JSON.stringify(state)); }
function clamp(value) { return Math.max(0, Math.min(100, value)); }
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2100);
}
function render() {
  $("petNameHeading").textContent = state.name;
  $("petNameMeta").textContent = state.name;
  $("coinCount").textContent = state.coins;
  $("dayCount").textContent = String(state.day).padStart(2, "0");
  $("levelMeta").textContent = String(state.level).padStart(2, "0");
  [["hunger", "hunger"], ["happiness", "happiness"], ["hygiene", "hygiene"], ["energy", "energy"]].forEach(([key, label]) => {
    $(key + "Value").textContent = state[key] + "%";
    $(key + "Bar").style.width = state[key] + "%";
  });
  $("pet").classList.toggle("wearing-bow", state.bow);
  if (state.bow && !$("petBow")) {
    const bow = document.createElement("div"); bow.id = "petBow"; bow.textContent = "🎀";
    bow.style.cssText = "position:absolute;z-index:8;right:4px;top:0;font-size:25px;transform:rotate(15deg)";
    $("pet").appendChild(bow);
  }
  if (!state.bow && $("petBow")) $("petBow").remove();
  const low = ["hunger", "happiness", "hygiene", "energy"].filter(k => state[k] < 30);
  $("statusNote").textContent = low.length ? `Bestie needs some ${low.join(", ")} attention.` : "All is well in the tiny universe.";
  $("inventoryNote").textContent = `You have ${state.coins} coins. Spend responsibly-ish.`;
  $("milestoneList").children[1].classList.toggle("locked", state.level < 3);
  $("milestoneList").children[1].querySelector("em").textContent = state.level >= 3 ? "UNLOCKED" : "LOCKED";
  $("milestoneList").children[2].classList.toggle("locked", state.day < 7);
  $("milestoneList").children[2].querySelector("em").textContent = state.day >= 7 ? "UNLOCKED" : "LOCKED";
}
function care(key, amount, cost, message, speech) {
  if (cost && state.coins < cost) return showToast("Not enough coins, bestie. 😭");
  if (cost) state.coins -= cost;
  const before = state[key];
  state[key] = clamp(state[key] + amount);
  if (before === state[key]) return showToast("Your pal is already at 100%! ✨");
  if (key === "happiness" && amount > 0) state.energy = clamp(state.energy - 5);
  $("petSpeech").textContent = speech;
  $("pet").classList.remove("sleeping");
  if (key === "happiness") { $("pet").classList.remove("playing"); void $("pet").offsetWidth; $("pet").classList.add("playing"); }
  gainExperience();
  saveState(); render(); showToast(message);
}
function gainExperience() {
  // Caring actions gradually earn levels. Every 5 care actions gives a level.
  state.careActions = (state.careActions || 0) + 1;
  if (state.careActions % 5 === 0) {
    state.level += 1; state.coins += 5;
    showToast(`LEVEL UP! You're both thriving. +5 coins ⭐`);
  }
}
$("feedBtn").addEventListener("click", () => care("hunger", 24, 0, "Nom nom nom! 🍓", "FOOD. MY LOVE LANGUAGE."));
$("playBtn").addEventListener("click", () => care("happiness", 22, 0, "Best. Playdate. Ever. 🧸", "WHEEEEE!!"));
$("cleanBtn").addEventListener("click", () => care("hygiene", 28, 0, "Fresh and fabulous. 🫧", "I smell like a cloud."));
$("sleepBtn").addEventListener("click", () => {
  care("energy", 30, 0, "A well-deserved nap. 🌙", "five more minutes...");
  $("pet").classList.add("sleeping");
});
$("renameBtn").addEventListener("click", () => {
  $("nameInput").value = state.name;
  $("nameDialog").showModal();
  $("nameInput").focus();
});
$("nameForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const newName = $("nameInput").value.trim();
  if (!newName) return showToast("Your pal needs a name! 💗");
  state.name = newName;
  $("nameDialog").close();
  saveState(); render(); showToast(`New name unlocked: ${newName}!`);
});
$("newThoughtBtn").addEventListener("click", () => {
  state.thoughtsSeen++;
  $("diaryQuote").textContent = `“${quotes[state.thoughtsSeen % quotes.length]}”`;
  saveState();
});
document.querySelectorAll(".buy-btn").forEach(button => button.addEventListener("click", () => {
  const item = button.dataset.item;
  const items = {
    cookie: {price: 8, action: () => { state.hunger = clamp(state.hunger + 15); $("petSpeech").textContent = "a cookie?? for ME??"; }, message: "Cookie acquired. Tiny tummy happy! 🍪"},
    bow: {price: 15, action: () => { state.bow = true; }, message: "The bow is giving ✨ iconic ✨"},
    yarn: {price: 10, action: () => { state.happiness = clamp(state.happiness + 15); $("petSpeech").textContent = "THE YARN. THE YARNNN."; }, message: "Yarn ball acquired. Chaos incoming. 🧶"}
  };
  const chosen = items[item];
  if (state.coins < chosen.price) return showToast("You're a little short on coins. 🥲");
  if (item === "bow" && state.bow) return showToast("Your pal is already serving this look. 🎀");
  state.coins -= chosen.price; chosen.action(); saveState(); render(); showToast(chosen.message);
}));
$("soundBtn").addEventListener("click", () => {
  const muted = $("soundBtn").dataset.muted === "true";
  $("soundBtn").dataset.muted = String(!muted);
  $("soundBtn").textContent = muted ? "♫" : "♪";
  showToast(muted ? "Sound vibes on! (visual only for now)" : "Sound vibes off.");
});

// A new calendar day advances the shared adventure. Needs no server or account.
const today = new Date().toDateString();
if (state.lastVisit !== today) {
  state.day += 1;
  state.hunger = clamp(state.hunger - 8);
  state.happiness = clamp(state.happiness - 5);
  state.hygiene = clamp(state.hygiene - 6);
  state.energy = clamp(state.energy + 10);
  state.lastVisit = today;
  saveState();
}
render();
