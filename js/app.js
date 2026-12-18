// Flujo de la app: inicio → partida (5 rondas) → resumen.
import { CONFIG, ERAS } from "./config.js?v=20261218d";
import { Timeline } from "./timeline.js?v=20261218d";
import { sound } from "./audio.js?v=20261218d";
import { loadEvents, getPool, pickEvents } from "./events.js?v=20261218d";
import { scoreGuess, verdict, MAX_ROUND_SCORE } from "./scoring.js?v=20261218d";
import { eventTime, eventSpan, formatEventDate, formatT, formatDistance } from "./time.js?v=20261218d";
import { hashString, todayKey } from "./rng.js?v=20261218d";
import { getStats, recordGame } from "./storage.js?v=20261218d";

const $ = (id) => document.getElementById(id);
const CATEGORIES = ["Antigüedad", "Edad Media", "Edad Moderna", "Siglo XIX", "Siglo XX", "Siglo XXI"];
const ERA_KEY = "sg.eras";
const HINT_KEY = "sg.eraHint";
const HINT_TEXT = matchMedia("(pointer: coarse)").matches
  ? "Pellizcá = zoom · Deslizá = mover · Tocá = marcar"
  : "Rueda o pellizco = zoom · Arrastrá = mover · Clic = marcar";

/** URL de la imagen en Wikimedia Commons (miniatura del ancho pedido). */
function imageUrl(img, width = 960) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(img.file)}?width=${width}`;
}
function imagePage(img) {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(img.file)}`;
}
const showEraHint = () => localStorage.getItem(HINT_KEY) !== "off";

let events = [];
let timeline = null;
let game = null;
let selectedEras = loadEras();

function loadEras() {
  try {
    const v = JSON.parse(localStorage.getItem(ERA_KEY));
    return Array.isArray(v) ? v.filter((c) => CATEGORIES.includes(c)) : [];
  } catch {
    return [];
  }
}

// ---------- Pantallas ----------
function show(screen) {
  for (const id of ["home", "game", "summary"]) $(id).hidden = id !== screen;
  $("topbarGame").hidden = screen !== "game";
  document.body.classList.toggle("in-game", screen === "game");
  window.scrollTo(0, 0);
}

function renderHome() {
  const s = getStats();
  const stats = [];
  if (s.games) {
    stats.push(["Partidas", s.games.toLocaleString("es-AR")]);
    stats.push(["Mejor puntaje", s.best.toLocaleString("es-AR")]);
    stats.push(["Promedio", Math.round(s.total / s.games).toLocaleString("es-AR")]);
    stats.push(["Aciertos perfectos", s.perfects.toLocaleString("es-AR")]);
  }
  if (stats.length) $("stats").innerHTML = stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join("");

  const daily = s.daily[todayKey()];
  $("playDaily").classList.toggle("done", !!daily);
  $("dailySub").textContent = daily
    ? `Hoy hiciste ${daily.score.toLocaleString("es-AR")} pts · podés repetirlo`
    : "Los mismos 5 eventos para todos";

  const chips = $("eraChips");
  chips.innerHTML = "";
  const all = document.createElement("button");
  all.className = "chip-btn";
  all.textContent = "Todas";
  all.setAttribute("aria-pressed", String(selectedEras.length === 0));
  all.addEventListener("click", () => setEras([]));
  chips.append(all);
  for (const c of CATEGORIES) {
    const b = document.createElement("button");
    b.className = "chip-btn";
    const n = events.filter((e) => e.category === c).length;
    b.textContent = `${c} (${n})`;
    b.setAttribute("aria-pressed", String(selectedEras.includes(c)));
    b.addEventListener("click", () => {
      const next = selectedEras.includes(c) ? selectedEras.filter((x) => x !== c) : [...selectedEras, c];
      setEras(next.length === CATEGORIES.length ? [] : next);
    });
    chips.append(b);
  }
  $("eventCount").textContent = String(events.length);
  renderStrip();
}

/** Tira de imágenes del inicio (sin fechas, sólo para dar ganas de jugar). */
function renderStrip() {
  const track = $("stripTrack");
  if (track.childElementCount) return;
  const withImg = events.filter((e) => e.image && !e.image.afterReveal);
  const picks = pickEvents(withImg, 14, { seed: hashString("strip:" + todayKey()) });
  for (const round of [0, 1]) {
    for (const e of picks) {
      const fig = document.createElement("figure");
      const img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.src = imageUrl(e.image, 330);
      img.onerror = () => fig.remove();
      const cap = document.createElement("figcaption");
      cap.textContent = e.title;
      fig.append(img, cap);
      if (round) fig.setAttribute("aria-hidden", "true");
      track.append(fig);
    }
  }
}

function setEras(list) {
  sound.click();
  selectedEras = list;
  localStorage.setItem(ERA_KEY, JSON.stringify(list));
  renderHome();
}

// ---------- Partida ----------
/** Vista inicial de la línea: desde 500 a.C. (o desde la época elegida más antigua). */
function homeRange(mode) {
  let from = CONFIG.homeStart;
  if (mode !== "daily" && selectedEras.length) {
    from = Math.min(...ERAS.filter((e) => selectedEras.includes(e.name)).map((e) => e.from));
  }
  return [from, CONFIG.timelineEnd];
}

function startGame(mode) {
  if (!events.length) return; // los eventos todavía no cargaron
  sound.unlock();
  sound.click();
  let picked;
  if (mode === "daily") {
    // Misma semilla para todos ese día → mismos eventos (base de las batallas en la Fase 3).
    picked = pickEvents(events, CONFIG.roundsPerGame, { seed: hashString("daily:" + todayKey()) });
  } else {
    const pool = getPool(events, selectedEras);
    picked = pickEvents(pool, CONFIG.roundsPerGame, { avoid: getStats().recent });
  }
  game = { mode, events: picked, round: 0, rounds: [], total: 0, guess: null, revealed: false };
  show("game");
  const home = homeRange(mode);
  if (!timeline) {
    timeline = new Timeline($("timeline"), { onPlace: onPlace });
    const ro = new ResizeObserver(updateInsets);
    ro.observe($("eventCard"));
    ro.observe($("bottomDock"));
    window.addEventListener("resize", updateInsets);
  }
  timeline.setHome(home[0], home[1]);
  timeline.refreshTheme();
  timeline.refresh(); // medir ya: la pantalla recién dejó de estar oculta
  startRound();
}

function startRound() {
  const ev = game.events[game.round];
  game.guess = null;
  game.revealed = false;
  $("roundLabel").textContent = `${game.round + 1}/${game.events.length}`;
  $("totalScore").textContent = game.total.toLocaleString("es-AR");
  $("eventCategory").textContent = ev.category;
  $("eventCategory").hidden = !showEraHint();
  $("eventRound").textContent = game.mode === "daily" ? "Desafío del día" : "Partida rápida";
  $("eventTitle").textContent = ev.title;
  $("eventDesc").textContent = ev.desc;
  const card = $("eventCard");
  card.style.animation = "none";
  void card.offsetWidth;
  card.style.animation = "";
  $("actionBar").hidden = false;
  $("resultPanel").hidden = true;
  $("confirmBtn").disabled = true;
  $("guessReadout").innerHTML = "";
  const hint = document.createElement("span");
  hint.className = "hint";
  hint.textContent = HINT_TEXT;
  $("guessReadout").append(hint);
  setImage(ev, false);
  // Precargar la imagen de la próxima ronda
  const nextEv = game.events[game.round + 1];
  if (nextEv && nextEv.image && !nextEv.image.afterReveal) new Image().src = imageUrl(nextEv.image);
  timeline.reset(game.round > 0);
  requestAnimationFrame(updateInsets);
}

function onPlace(t) {
  if (!game || game.revealed) return;
  game.guess = t;
  $("guessReadout").innerHTML = "";
  const label = document.createElement("span");
  label.textContent = "Tu marca: ";
  const strong = document.createElement("strong");
  strong.textContent = formatT(t, timeline.detail);
  $("guessReadout").append(label, strong);
  $("confirmBtn").disabled = false;
}

function confirmGuess() {
  if (!game || game.guess === null || game.revealed) return;
  game.revealed = true;
  const ev = game.events[game.round];
  const res = scoreGuess(ev, game.guess);
  game.total += res.score;
  game.rounds.push({ id: ev.id, title: ev.title, date: formatEventDate(ev), image: ev.image || null, guess: game.guess, ...res });

  timeline.reveal(eventTime(ev), eventSpan(ev));
  if (ev.image && ev.image.afterReveal) setImage(ev, true);
  sound.reveal(res.score / MAX_ROUND_SCORE);

  $("actionBar").hidden = true;
  $("resultPanel").hidden = false;
  $("verdict").textContent = verdict(res.score, res.perfect);
  $("realDate").textContent = formatEventDate(ev);
  $("yourDate").textContent = formatT(game.guess, res.error < 2 ? "month" : "year");
  $("distance").textContent = res.error === 0 ? "¡ninguna! 🎯" : formatDistance(res.error);
  $("nextBtn").textContent = game.round + 1 < game.events.length ? "Siguiente" : "Ver resultado";
  $("roundBar").style.width = "0%";
  requestAnimationFrame(() => ($("roundBar").style.width = `${(res.score / MAX_ROUND_SCORE) * 100}%`));
  countUp($("roundPoints"), res.score, 900);
  $("totalScore").textContent = game.total.toLocaleString("es-AR");
  $("nextBtn").focus({ preventScroll: true });
}

function next() {
  if (!game || !game.revealed) return;
  sound.click();
  game.round += 1;
  if (game.round < game.events.length) startRound();
  else finish();
}

function finish() {
  const dailyKey = game.mode === "daily" ? todayKey() : null;
  recordGame({ score: game.total, rounds: game.rounds, dailyKey });
  const max = game.events.length * MAX_ROUND_SCORE;
  show("summary");
  $("summaryMode").textContent = game.mode === "daily" ? `Desafío del día · ${todayKey()}` : "Partida rápida";
  countUp($("finalScore"), game.total, 1200);
  document.querySelector(".summary-card h1 small").textContent = ` / ${max.toLocaleString("es-AR")}`;
  const ratio = game.total / max;
  $("finalVerdict").textContent =
    ratio > 0.9 ? "Sos una enciclopedia andante." :
    ratio > 0.7 ? "¡Muy buena memoria histórica!" :
    ratio > 0.45 ? "Nada mal. La historia te queda cerca." :
    ratio > 0.2 ? "Hay que repasar un poquito…" : "Los libros de historia te extrañan.";
  const list = $("roundList");
  list.innerHTML = "";
  for (const r of game.rounds) {
    const li = document.createElement("li");
    const im = document.createElement("img");
    im.className = "rimg";
    im.alt = "";
    im.loading = "lazy";
    if (r.image) im.src = imageUrl(r.image, 330);
    li.append(im);
    const t = document.createElement("span");
    t.className = "rt";
    t.textContent = r.title;
    const p = document.createElement("span");
    p.className = "rp";
    p.textContent = r.score.toLocaleString("es-AR");
    const d = document.createElement("span");
    d.className = "rd";
    d.textContent = `${r.date} · ${r.error === 0 ? "¡exacto!" : "le erraste por " + formatDistance(r.error)}`;
    li.append(t, p, d);
    list.append(li);
  }
  $("toast").textContent = "";
  sound.fanfare();
}

function shareText() {
  const blocks = game.rounds
    .map((r) => (r.score >= 4500 ? "🟩" : r.score >= 2500 ? "🟨" : r.score >= 800 ? "🟧" : "🟥"))
    .join("");
  const head = game.mode === "daily" ? `Story Guesser · Desafío ${todayKey()}` : "Story Guesser";
  const max = game.events.length * MAX_ROUND_SCORE;
  return `${head}\n${blocks} ${game.total.toLocaleString("es-AR")}/${max.toLocaleString("es-AR")}\n${location.origin}${location.pathname}`;
}

async function share() {
  const text = shareText();
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    $("toast").textContent = "¡Resultado copiado! Pegalo donde quieras.";
  } catch {
    $("toast").textContent = "No se pudo copiar automáticamente.";
  }
}

function countUp(el, to, ms) {
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString("es-AR");
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderSoundBtn() {
  $("soundBtn").querySelector("span").textContent = sound.enabled ? "Sonido" : "Sin sonido";
  $("soundBtn").setAttribute("aria-pressed", String(sound.enabled));
  $("soundBtn").title = sound.enabled ? "Silenciar" : "Activar sonido";
}

// ---------- Eventos de UI ----------
function bindUI() {
  $("playQuick").addEventListener("click", () => startGame("quick"));
  $("playDaily").addEventListener("click", () => startGame("daily"));
  $("confirmBtn").addEventListener("click", confirmGuess);
  $("nextBtn").addEventListener("click", next);
  $("againBtn").addEventListener("click", () => startGame(game?.mode === "daily" ? "quick" : game?.mode || "quick"));
  $("homeBtn").addEventListener("click", goHome);
  $("brand").addEventListener("click", goHome);
  $("shareBtn").addEventListener("click", share);
  $("soundBtn").addEventListener("click", () => {
    sound.unlock();
    sound.setEnabled(!sound.enabled);
    renderSoundBtn();
    sound.click();
  });
  $("zoomIn").addEventListener("click", () => { sound.unlock(); timeline.zoomAnimated(2); });
  $("zoomOut").addEventListener("click", () => { sound.unlock(); timeline.zoomAnimated(0.5); });
  $("zoomReset").addEventListener("click", () => { sound.unlock(); timeline.showAll(); });

  document.addEventListener("keydown", (e) => {
    if ($("game").hidden || !timeline) return;
    if (e.target.closest && e.target.closest("input, textarea")) return;
    const k = e.key;
    if (k === "+" || k === "=") timeline.zoomAnimated(1.6);
    else if (k === "-" || k === "_") timeline.zoomAnimated(1 / 1.6);
    else if (k === "ArrowLeft") timeline.panBy(e.shiftKey ? 240 : 60);
    else if (k === "ArrowRight") timeline.panBy(e.shiftKey ? -240 : -60);
    else if (k === "Enter" || k === " ") {
      if (e.target.tagName === "BUTTON") return; // que el botón haga lo suyo
      if (game?.revealed) next();
      else if (k === "Enter") confirmGuess();
      else return;
    } else return;
    sound.unlock();
    e.preventDefault();
  });
}

function goHome() {
  if (game && !$("game").hidden && game.rounds.length && !confirm("¿Salir de la partida? Se pierde el progreso.")) return;
  game = null;
  renderHome();
  show("home");
}

function setImage(ev, revealed) {
  const card = $("eventCard"), media = $("eventMedia"), img = $("eventImg");
  const im = ev.image;
  card.classList.toggle("no-image", !im);
  media.classList.toggle("no-image", !im);
  img.classList.remove("loaded");
  img.removeAttribute("src");
  $("mediaLocked").hidden = true;
  $("eventCredit").hidden = !im;
  if (!im) return;
  $("eventCredit").textContent = `Imagen: ${im.credit} · ${im.license} · Wikimedia Commons`;
  $("eventCredit").href = imagePage(im);
  if (im.afterReveal && !revealed) {
    $("mediaLocked").hidden = false;
    return;
  }
  const url = imageUrl(im);
  img.onload = () => img.classList.add("loaded");
  img.onerror = () => { card.classList.add("no-image"); media.classList.add("no-image"); };
  img.src = url;
}

/** Le dice a la línea del tiempo cuánto lugar ocupan la tarjeta y el panel inferior. */
function updateInsets() {
  if (!timeline || $("game").hidden) return;
  const card = $("eventCard").getBoundingClientRect();
  const dock = $("bottomDock").getBoundingClientRect();
  const bottom = Math.max(0, window.innerHeight - dock.top);
  timeline.setInsets(card.bottom, bottom);
  $("game").style.setProperty("--dock-h", `${bottom + 12}px`);
}

const THEME_COLORS = { archivo: "#17110c", papel: "#efe5d2", atardecer: "#2b130b" };
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem("sg.theme", t);
  document.querySelector('meta[name="theme-color"]').content = THEME_COLORS[t];
  for (const b of document.querySelectorAll(".theme-btn")) b.setAttribute("aria-pressed", String(b.dataset.theme === t));
  if (timeline) timeline.refreshTheme();
}

async function init() {
  setTheme(document.documentElement.dataset.theme || "archivo");
  for (const b of document.querySelectorAll(".theme-btn")) b.addEventListener("click", () => { setTheme(b.dataset.theme); sound.click(); });
  $("eraHint").checked = showEraHint();
  $("eraHint").addEventListener("change", (e) => {
    localStorage.setItem(HINT_KEY, e.target.checked ? "on" : "off");
    sound.click();
  });
  $("cardToggle").addEventListener("click", () => {
    const c = $("eventCard").classList.toggle("collapsed");
    $("cardToggle").setAttribute("aria-expanded", String(!c));
    $("cardToggle").setAttribute("aria-label", c ? "Mostrar tarjeta" : "Minimizar tarjeta");
  });
  renderSoundBtn();
  bindUI();
  try {
    events = await loadEvents();
  } catch (err) {
    $("stats").textContent = "No se pudieron cargar los eventos. Recargá la página.";
    console.error(err);
    return;
  }
  renderHome();
}

init();
