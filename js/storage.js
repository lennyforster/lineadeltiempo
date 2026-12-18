// Estadísticas locales (en el navegador). En la Fase 2 se sincronizan con la cuenta.
const KEY = "sg.stats.v1";

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function write(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function getStats() {
  const s = read();
  return {
    games: s.games || 0,
    best: s.best || 0,
    total: s.total || 0,
    perfects: s.perfects || 0,
    recent: s.recent || [],
    daily: s.daily || {},
  };
}

export function recordGame({ score, rounds, dailyKey = null }) {
  const s = getStats();
  s.games += 1;
  s.total += score;
  s.best = Math.max(s.best, score);
  s.perfects += rounds.filter((r) => r.perfect).length;
  s.recent = [...rounds.map((r) => r.id), ...s.recent].slice(0, 60);
  if (dailyKey) s.daily[dailyKey] = { score, rounds: rounds.map((r) => r.score) };
  // Guardamos sólo los últimos 30 desafíos diarios
  const keys = Object.keys(s.daily).sort();
  while (keys.length > 30) delete s.daily[keys.shift()];
  write(s);
  return s;
}
