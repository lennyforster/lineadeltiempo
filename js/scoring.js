// Puntaje por ronda (máx. 5000, como en los juegos de adivinar lugares).
// La tolerancia crece con la antigüedad del evento: errarle por 20 años a algo de
// hace 4000 años es mucho más perdonable que errarle por 20 años a algo de 1990.
import { CONFIG } from "./config.js?v=20261218c";
import { eventTime, eventPrecision } from "./time.js?v=20261218c";

export const MAX_ROUND_SCORE = 5000;

/** Escala (en años) en la que el puntaje cae a ~37 %. */
export function scaleFor(ev) {
  const age = Math.max(0, CONFIG.presentYear - eventTime(ev));
  const s = Math.max(3, age * 0.08);
  return ev.approx ? s * 1.5 : s;
}

/** Resultado de una adivinanza. guessT y el evento en años astronómicos. */
export function scoreGuess(ev, guessT) {
  const t = eventTime(ev);
  const raw = Math.abs(guessT - t);
  // Acierto "perfecto": dentro del período que define la fecha (día, mes o año)
  // o, para fechas aproximadas, dentro del 10 % de la tolerancia.
  const free = Math.max(eventPrecision(ev), ev.day ? 7 / 365.25 : 0, ev.approx ? scaleFor(ev) * 0.1 : 0);
  const effective = Math.max(0, raw - free);
  const score = Math.round(MAX_ROUND_SCORE * Math.exp(-effective / scaleFor(ev)));
  // Distancia al período real (si la fecha es sólo un año, cualquier punto de ese año vale 0).
  const distance = Math.max(0, raw - eventPrecision(ev));
  return { score, error: distance, perfect: effective === 0, scale: scaleFor(ev) };
}

/** Calificación textual para el panel de resultado. */
export function verdict(score, perfect = false) {
  if (perfect) return "¡Perfecto!";
  if (score >= 4000) return "¡Excelente!";
  if (score >= 2500) return "Muy bien";
  if (score >= 1000) return "Cerca";
  if (score >= 250) return "Lejos";
  return "Otra época…";
}
