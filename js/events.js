// Fuente de eventos. Hoy lee el JSON estático; en la Fase 2 se suma un
// proveedor remoto (Supabase) con eventos creados por usuarios, sin tocar el juego:
// el juego sólo usa getPool() y pickEvents().
import { CONFIG } from "./config.js?v=20261218d";
import { mulberry32, shuffle } from "./rng.js?v=20261218d";

let cache = null;

export async function loadEvents() {
  if (cache) return cache;
  const res = await fetch(CONFIG.eventsUrl, { cache: "no-cache" });
  if (!res.ok) throw new Error(`No se pudieron cargar los eventos (${res.status})`);
  const data = await res.json();
  cache = data.events;
  // FASE 2: acá se concatenan los eventos aprobados de la comunidad.
  return cache;
}

/** Filtra por categorías (vacío = todas). */
export function getPool(events, categories = []) {
  return categories.length ? events.filter((e) => categories.includes(e.category)) : events.slice();
}

/**
 * Elige n eventos. Con `seed` la selección es determinística: todos los jugadores
 * con la misma semilla reciben los mismos eventos (desafío diario y, en la Fase 3,
 * batallas multijugador). Sin semilla, evita repetir los vistos recientemente.
 */
export function pickEvents(pool, n, { seed = null, avoid = [] } = {}) {
  if (seed !== null) {
    const sorted = pool.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
    return shuffle(sorted, mulberry32(seed)).slice(0, n);
  }
  const avoidSet = new Set(avoid);
  const fresh = pool.filter((e) => !avoidSet.has(e.id));
  const base = fresh.length >= n ? fresh : pool;
  return shuffle(base.slice(), Math.random).slice(0, n);
}
