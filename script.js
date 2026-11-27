const DAILY_SETS = {
  "2026-11-27": [
    { q: "How many hearts does an octopus have?", a: 3 },
    { q: "What is the atomic number of gold?", a: 79 },
    { q: "How many stripes are on the US flag?", a: 13 },
    { q: "How many players per team are on a soccer field?", a: 11 },
    { q: "How many minutes are in one full week?", a: 10080 }
  ],
  "2026-11-28": [
    { q: "How many teeth does an adult human normally have?", a: 32 },
    { q: "In what year did the first iPhone release?", a: 2007 },
    { q: "How many cards are in a standard deck (no jokers)?", a: 52 },
    { q: "How many moons does Mars have?", a: 2 },
    { q: "What is the boiling point of water in Fahrenheit?", a: 212 }
  ]
};

// Automatically grabs today's date as "YYYY-MM-DD"
const TODAY_KEY = new Date().toLocaleDateString("en-CA");
const ALL_DATES = Object.keys(DAILY_SETS);
const QUESTIONS = DAILY_SETS[TODAY_KEY] || DAILY_SETS[ALL_DATES[0]];
const statusBarEl = document.querySelector(".status-bar");

const HEAT_NAMES = ["COOL", "SIMMERING", "BOILING!", "SCORCHED"];
const HEAT_TIMERS = new Array(10, 6, 3, 2);
const HEAT_EMOJIS = ["🟢", "🟡", "🔴", "⚫"];

// --- RETRO 8-BIT SOUND EFFECTS ---
const shareBtnEl = document.getElementById("share-btn");
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type, duration, delay = 0, slideTo = null) {
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + delay + duration);
  }

  gain.gain.setValueAtTime(0.12, audioCtx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(audioCtx.currentTime + delay);
  osc.stop(audioCtx.currentTime + delay + duration);
}

const SFX = {
  money: () => {
    playTone(523.25, "square", 0.1, 0);
    playTone(659.25, "square", 0.1, 0.09);
    playTone(783.99, "square", 0.2, 0.18);
  },
  notBad: () => {
    playTone(440, "triangle", 0.12, 0);
    playTone(440, "triangle", 0.15, 0.14);
  },
  missed: () => {
    playTone(220, "sawtooth", 0.18, 0, 140);
  },
  overcooked: () => {
    playTone(1200, "sine", 0.45, 0, 1850);
    playTone(1215, "square", 0.45, 0, 1870);
  },
  scorched: () => {
    playTone(180, "sawtooth", 0.2, 0, 90);
    playTone(130, "sawtooth", 0.4, 0.2, 55);
  },
  win: () => {
    playTone(523.25, "square", 0.12, 0);
    playTone(659.25, "square", 0.12, 0.12);
    playTone(783.99, "square", 0.12, 0.24);
    playTone(1046.5, "square", 0.35, 0.36);
  }
};

let currentIndex = 0;
let heatLevel = 0;
let timerInterval = null;
let heatHistory = [];
const timerBarContainerEl = document.querySelector(".timer-bar-container");
const questionCounterEl = document.getElementById("question-counter");
const heatLabelEl = document.getElementById("heat-label");
const timerBarFillEl = document.getElementById("timer-bar-fill");
const questionTextEl = document.getElementById("question-text");
const feedbackTextEl = document.getElementById("feedback-text");
const answerFormEl = document.getElementById("answer-form");
const answerInputEl = document.getElementById("answer-input");
const pourBtnEl = document.getElementById("pour-btn");

function updateHeatUI() {
  document.body.className = "heat-" + heatLevel;
  heatLabelEl.textContent = HEAT_NAMES[heatLevel];
}

function startTimer(seconds) {
  clearInterval(timerInterval);
  const startTime = Date.now();
  const totalMs = seconds * 1000;

  timerBarFillEl.style.width = "100%";

  timerInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, totalMs - elapsed);
    const pct = (remaining / totalMs) * 100;

    timerBarFillEl.style.width = pct + "%";

    if (remaining <= 0) {
      clearInterval(timerInterval);
      SFX.missed();
      applyRoundResult("Out of time! (Answer: " + QUESTIONS[currentIndex].a + ")", 1, "#e74c3c");
    }
  }, 50);
}

function loadQuestion() {
  if (heatLevel >= 3) {
    endGame(false);
    return;
  }

  if (currentIndex >= QUESTIONS.length) {
    endGame(true);
    return;
  }

  updateHeatUI();
  questionCounterEl.textContent = "Q " + (currentIndex + 1) + "/" + QUESTIONS.length;
  questionTextEl.textContent = QUESTIONS[currentIndex].q;
  feedbackTextEl.textContent = "";
  answerInputEl.value = "";
  answerInputEl.disabled = false;
  pourBtnEl.disabled = false;
  answerInputEl.focus();

  startTimer(HEAT_TIMERS[heatLevel]);
}

function applyRoundResult(message, heatChange, color) {
  heatLevel = Math.max(0, Math.min(3, heatLevel + heatChange));
  heatHistory.push(HEAT_EMOJIS[heatLevel]);
  updateHeatUI();

  feedbackTextEl.style.color = color;
  feedbackTextEl.textContent = message;

  answerInputEl.disabled = true;
  pourBtnEl.disabled = true;

  setTimeout(() => {
    currentIndex++;
    loadQuestion();
  }, 1600);
}

answerFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const userGuess = Number(answerInputEl.value.trim());
  if (Number.isNaN(userGuess)) return;

  clearInterval(timerInterval);
  const correctAnswer = QUESTIONS[currentIndex].a;

  if (userGuess > correctAnswer) {
    SFX.overcooked();
    applyRoundResult("Overcooked it! (Answer: " + correctAnswer + ")", 1, "#e74c3c");
  } else {
    const percentUnder = ((correctAnswer - userGuess) / correctAnswer) * 100;

    if (percentUnder <= 10) {
      SFX.money();
      applyRoundResult("Right on the money! (Answer: " + correctAnswer + ")", -1, "#2ecc71");
    } else if (percentUnder <= 40) {
      SFX.notBad();
      applyRoundResult("Not Bad. (Answer: " + correctAnswer + ")", 0, "#f39c12");
    } else {
      SFX.missed();
      applyRoundResult("Missed the mark. (Answer: " + correctAnswer + ")", 1, "#e74c3c");
    }
  }
});

function setupShareButton(summaryText, survived) {
  shareBtnEl.style.display = "block";
  shareBtnEl.textContent = "SHARE RESULT";

  shareBtnEl.onclick = async () => {
    const statusText = survived ? `SURVIVED (${HEAT_NAMES[heatLevel]})` : "SCORCHED";
    const shareMessage = `KETTLE (${TODAY_KEY}) — ${statusText}\n${summaryText}`;

    try {
      await navigator.clipboard.writeText(shareMessage);
      shareBtnEl.textContent = "COPIED!";
    } catch {
      shareBtnEl.textContent = "COPY FAILED";
    }
  };
}

function endGame(survived) {
  clearInterval(timerInterval);
  timerBarFillEl.style.width = "0%";
  timerBarContainerEl.style.display = "none";
  updateHeatUI();

  if (statusBarEl) statusBarEl.style.display = "none";
  answerFormEl.style.display = "none";
  feedbackTextEl.style.color = "#111111";

  const summary = heatHistory.join(" ");
  if (survived) {
    SFX.win();
    questionTextEl.textContent = "You survived! Final Heat: " + HEAT_NAMES[heatLevel];
    feedbackTextEl.textContent = summary;
  } else {
    SFX.scorched();
    questionTextEl.textContent = "Kettle Scorched! Game Over.";
    feedbackTextEl.textContent = summary;
  }

  localStorage.setItem("kettle_last_played", TODAY_KEY);
  localStorage.setItem("kettle_last_result", summary);
}

const startScreenEl = document.getElementById("start-screen");
const gameScreenEl = document.getElementById("game-screen");
const playBtnEl = document.getElementById("play-btn");

const helpBtnEl = document.getElementById("help-btn");
const rulesOverlayEl = document.getElementById("rules-overlay");
const closeRulesBtnEl = document.getElementById("close-rules-btn");

helpBtnEl.addEventListener("click", () => {
  rulesOverlayEl.style.display = "block";
  helpBtnEl.setAttribute("aria-expanded", "true");
});

closeRulesBtnEl.addEventListener("click", () => {
  rulesOverlayEl.style.display = "none";
  helpBtnEl.setAttribute("aria-expanded", "false");
});

rulesOverlayEl.addEventListener("click", (e) => {
  if (e.target === rulesOverlayEl) {
    rulesOverlayEl.style.display = "none";
    helpBtnEl.setAttribute("aria-expanded", "false");
  }
});

if (localStorage.getItem("kettle_last_played") === TODAY_KEY) {
  startScreenEl.style.display = "none";
  gameScreenEl.style.display = "block";
  timerBarContainerEl.style.display = "none";
  if (statusBarEl) statusBarEl.style.display = "none";
  answerFormEl.style.display = "none";
  questionTextEl.textContent = "Come back tomorrow for a new kettle!";
  feedbackTextEl.style.color = "#111111";
  feedbackTextEl.textContent = localStorage.getItem("kettle_last_result") || "";
}else {
  playBtnEl.addEventListener("click", () => {
    if (audioCtx.state === "suspended") audioCtx.resume();
    startScreenEl.style.display = "none";
    gameScreenEl.style.display = "block";
    loadQuestion();
  });
}