import { BLACK, WHITE, createGame, playMove, undo, legalMoves, score, opponent } from "./engine.js";
import "./pwa.js?v=20261223-b1ac001";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "reversi-save-v1";
const STATS_KEY = "reversi-stats-v1";
const PREF_KEY = "reversi-prefs-v1";

let state = createGame();
let names = { black: "Black", white: "White" };
let prefs = { hints: true, sound: true, theme: "dark" };
let stats = { games: 0, blackWins: 0, whiteWins: 0, draws: 0, biggestMargin: 0 };
let countedOver = false;
let audioCtx = null;

function loadJSON(key, fallback) {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || "{}") }; }
  catch { return { ...fallback }; }
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ state, names, countedOver }));
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {}
}
function restore() {
  prefs = loadJSON(PREF_KEY, prefs);
  stats = loadJSON(STATS_KEY, stats);
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (raw?.state?.board?.length === 8) {
      state = raw.state; names = { ...names, ...raw.names }; countedOver = !!raw.countedOver;
    }
  } catch {}
}

function tone(freq, dur = 0.09, type = "sine", gain = 0.05, delay = 0) {
  if (!prefs.sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch {}
}
const sndPlace = () => { tone(220, 0.08, "triangle", 0.08); tone(440, 0.06, "sine", 0.04, 0.03); };
const sndFlip = (n) => { for (let i = 0; i < Math.min(n, 6); i++) tone(520 + i * 60, 0.05, "sine", 0.03, 0.05 + i * 0.045); };
const sndWin = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.06, i * 0.11));

let toastTimer = null;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function render() {
  const boardEl = $("board");
  const legal = state.over ? [] : legalMoves(state.board, state.turn);
  const legalSet = new Set(legal.map((m) => m.r + "," + m.c));
  const flippedSet = new Set((state.lastMove?.flipped || []).map(([r, c]) => r + "," + c));
  boardEl.innerHTML = "";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    const val = state.board[r][c];
    const isLegal = legalSet.has(r + "," + c);
    if (isLegal && prefs.hints) cell.classList.add("legal");
    if (state.lastMove && state.lastMove.r === r && state.lastMove.c === c) cell.classList.add("last");
    cell.setAttribute("aria-label", "abcdefgh"[c] + (r + 1) + (val ? " " + val : isLegal ? " legal move" : " empty"));
    if (val) {
      const disc = document.createElement("span");
      disc.className = "disc " + val;
      if (state.lastMove && state.lastMove.r === r && state.lastMove.c === c) disc.classList.add("placed");
      else if (flippedSet.has(r + "," + c)) disc.classList.add("flipped");
      cell.appendChild(disc);
      cell.disabled = true;
    } else if (isLegal && prefs.hints) {
      const dot = document.createElement("span");
      dot.className = "hint-dot";
      cell.appendChild(dot);
    } else if (!isLegal) {
      cell.disabled = true;
    }
    cell.addEventListener("click", () => onCell(r, c));
    boardEl.appendChild(cell);
  }

  const s = score(state.board);
  $("score-black").textContent = s.black;
  $("score-white").textContent = s.white;
  $("name-black").value = names.black;
  $("name-white").value = names.white;
  $("card-black").classList.toggle("active", !state.over && state.turn === BLACK);
  $("card-white").classList.toggle("active", !state.over && state.turn === WHITE);
  $("turn-label").textContent = state.over
    ? "Game over"
    : names[state.turn] + " to move";
  $("undo-btn").disabled = !state.history.some((h) => !h.pass);
  $("hints-btn").setAttribute("aria-pressed", String(prefs.hints));
  $("hints-state").textContent = prefs.hints ? "On" : "Off";

  const moves = state.history;
  $("move-count").textContent = moves.length ? `(${moves.filter((h) => !h.pass).length})` : "";
  const hist = $("history");
  hist.innerHTML = "";
  for (let i = 0; i < moves.length; i += 2) {
    const li = document.createElement("li");
    const a = moves[i], b = moves[i + 1];
    li.textContent = `${a.notation}${b ? "  " + b.notation : ""}`;
    hist.appendChild(li);
  }

  const overlay = $("over-overlay");
  if (state.over) {
    $("over-title").textContent = state.winner === "draw" ? "Draw!" : names[state.winner] + " wins!";
    $("over-detail").textContent = `${names.black} ${s.black} — ${s.white} ${names.white}`;
    overlay.hidden = false;
  } else overlay.hidden = true;
}

function onCell(r, c) {
  const prevTurn = state.turn;
  const next = playMove(state, r, c);
  if (!next) return;
  state = next;
  sndPlace();
  sndFlip(state.lastMove.flipped.length);
  const last = state.history[state.history.length - 1];
  if (last?.pass) toast(`${names[last.color]} has no move — pass. ${names[state.turn]} plays again.`);
  if (state.over && !countedOver) {
    countedOver = true;
    const s = score(state.board);
    stats.games++;
    if (state.winner === BLACK) stats.blackWins++;
    else if (state.winner === WHITE) stats.whiteWins++;
    else stats.draws++;
    stats.biggestMargin = Math.max(stats.biggestMargin, Math.abs(s.black - s.white));
    sndWin();
  }
  save(); render();
}

function newGame() {
  state = createGame();
  countedOver = false;
  save(); render();
}

function renderStats() {
  const rows = [
    ["Games finished", stats.games],
    [`${names.black} (Black) wins`, stats.blackWins],
    [`${names.white} (White) wins`, stats.whiteWins],
    ["Draws", stats.draws],
    ["Biggest winning margin", stats.biggestMargin || "—"],
  ];
  $("stats-body").innerHTML = rows
    .map(([k, v]) => `<div class="stat-row"><span>${k}</span><strong>${v}</strong></div>`)
    .join("");
}

function applyTheme() {
  document.documentElement.dataset.theme = prefs.theme;
  document.querySelector('meta[name="theme-color"]')
    .setAttribute("content", prefs.theme === "light" ? "#F1F5F9" : prefs.theme === "felt" ? "#0B2E23" : "#0F172A");
}

function init() {
  restore();
  applyTheme();
  $("sound-btn").textContent = prefs.sound ? "♪" : "∅";
  render();

  $("undo-btn").addEventListener("click", () => {
    if (state.over && countedOver) {
      // Reopening a finished game un-counts it so re-finishing counts once.
      stats.games = Math.max(0, stats.games - 1);
      if (state.winner === BLACK) stats.blackWins = Math.max(0, stats.blackWins - 1);
      else if (state.winner === WHITE) stats.whiteWins = Math.max(0, stats.whiteWins - 1);
      else stats.draws = Math.max(0, stats.draws - 1);
      countedOver = false;
    }
    state = undo(state);
    save(); render();
  });
  $("hints-btn").addEventListener("click", () => { prefs.hints = !prefs.hints; save(); render(); });
  $("restart-btn").addEventListener("click", newGame);
  $("rematch-btn").addEventListener("click", newGame);
  $("review-btn").addEventListener("click", () => { $("over-overlay").hidden = true; });
  $("theme-btn").addEventListener("click", () => {
    prefs.theme = prefs.theme === "dark" ? "felt" : prefs.theme === "felt" ? "light" : "dark";
    applyTheme(); save();
  });
  $("sound-btn").addEventListener("click", () => {
    prefs.sound = !prefs.sound;
    $("sound-btn").textContent = prefs.sound ? "♪" : "∅";
    save();
  });
  for (const color of [BLACK, WHITE]) {
    $("name-" + color).addEventListener("change", (e) => {
      names[color] = e.target.value.trim() || (color === BLACK ? "Black" : "White");
      save(); render();
    });
  }
  $("rules-btn").addEventListener("click", () => $("rules-dialog").showModal());
  $("stats-btn").addEventListener("click", () => { renderStats(); $("stats-dialog").showModal(); });
  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => b.closest("dialog").close()));
}

init();
