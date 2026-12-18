// Representación del tiempo.
// Internamente usamos "años astronómicos" continuos (t): el año 1 d.C. empieza en t=1,
// el 1 a.C. es el año astronómico 0 (t ∈ [0,1)), el 2 a.C. es -1, etc.
// Así no hay huecos y las distancias se calculan con una resta.

export const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const MONTHS_LONG = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Año histórico (negativo = a.C., sin año 0) → año astronómico. */
export const histToAstro = (y) => (y > 0 ? y : y + 1);
/** Año astronómico → año histórico. */
export const astroToHist = (a) => (a > 0 ? a : a - 1);

function daysInMonth(astroYear, month) {
  // Calendario gregoriano proléptico: alcanza para ubicar el día dentro del mes.
  return new Date(Date.UTC(isLeap(astroYear) ? 2000 : 2001, month, 0)).getUTCDate();
}
function isLeap(y) {
  const m = (n, d) => ((n % d) + d) % d;
  return (m(y, 4) === 0 && m(y, 100) !== 0) || m(y, 400) === 0;
}

/** Instante (t) de un evento. Si falta mes/día, se usa la mitad del período. */
export function eventTime(ev) {
  const a = histToAstro(ev.year);
  if (!ev.month) return a + 0.5;
  const m0 = (ev.month - 1) / 12;
  if (!ev.day) return a + m0 + 1 / 24;
  const dim = daysInMonth(a, ev.month);
  return a + m0 + ((ev.day - 0.5) / dim) / 12;
}

/** Período que cubre la fecha del evento [desde, hasta] (sólo año o mes); null si es un día. */
export function eventSpan(ev) {
  if (ev.day) return null;
  const a = histToAstro(ev.year);
  if (!ev.month) return [a, a + 1];
  const m0 = (ev.month - 1) / 12;
  return [a + m0, a + m0 + 1 / 12];
}

/** Precisión del evento, en años (cuánto margen da un acierto perfecto). */
export function eventPrecision(ev) {
  if (ev.day) return 0;
  if (ev.month) return 1 / 24;
  return 0.5;
}

export function formatYear(astroYear) {
  const h = astroToHist(astroYear);
  return h < 0 ? `${-h} a.C.` : `${h}`;
}

/** Texto de un instante t según el nivel de detalle ("year" | "month"). */
export function formatT(t, detail = "year") {
  const a = Math.floor(t);
  if (detail === "month") {
    const m = Math.min(11, Math.floor((t - a) * 12));
    return `${MONTHS[m]} ${formatYear(a)}`;
  }
  return formatYear(a);
}

/** Fecha legible de un evento: "20 de julio de 1969", "c. 2560 a.C." */
export function formatEventDate(ev) {
  const y = ev.year < 0 ? `${-ev.year} a.C.` : `${ev.year}`;
  if (ev.approx) return `c. ${y}`;
  if (ev.day) return `${ev.day} de ${MONTHS_LONG[ev.month - 1]} de ${y}`;
  if (ev.month) return `${MONTHS_LONG[ev.month - 1][0].toUpperCase()}${MONTHS_LONG[ev.month - 1].slice(1)} de ${y}`;
  return y;
}

/** Distancia en años → texto: "3 años y 2 meses", "12 días", "1 siglo"... */
export function formatDistance(years) {
  const y = Math.abs(years);
  const days = Math.round(y * 365.25);
  if (days < 1) return "el mismo día";
  if (days < 45) return days === 1 ? "1 día" : `${days} días`;
  const months = Math.round(y * 12);
  if (months < 24) return months === 1 ? "1 mes" : `${months} meses`;
  if (y < 10) {
    const whole = Math.floor(y);
    const rem = Math.round((y - whole) * 12);
    if (rem === 0 || rem === 12) return `${Math.round(y)} años`;
    return `${whole} años y ${rem} ${rem === 1 ? "mes" : "meses"}`;
  }
  const r = Math.round(y);
  return r === 1 ? "1 año" : `${r.toLocaleString("es-AR")} años`;
}
