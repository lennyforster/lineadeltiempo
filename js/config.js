// Configuración central del juego.
export const CONFIG = {
  // Rango de la línea de tiempo (años astronómicos: -2999 = 3000 a.C.).
  timelineStart: -3199, // un poco antes de 3000 a.C. para tener margen visual
  timelineEnd: new Date().getUTCFullYear() + 3,
  // Vista inicial de cada ronda: desde acá hasta hoy (lo anterior se alcanza con zoom o arrastrando).
  homeStart: -520, // ≈ 500 a.C. (año astronómico -499), con un poco de margen
  presentYear: new Date().getUTCFullYear() + new Date().getUTCMonth() / 12,
  roundsPerGame: 5,
  eventsUrl: "data/events.json?v=20261218d",

  // FASE 2/3 (todavía no implementado): datos del backend.
  // Recomendado: Supabase (Postgres + Auth + Realtime). Ver docs/ARQUITECTURA.md.
  backend: {
    provider: null, // "supabase"
    url: "",
    anonKey: "",
  },
};

// Épocas para el filtro y las bandas de color de la línea de tiempo (años astronómicos).
export const ERAS = [
  { id: "antiguedad", name: "Antigüedad", from: -3199, to: 476, color: "#c9a56a" },
  { id: "media", name: "Edad Media", from: 476, to: 1492, color: "#b98d5a" },
  { id: "moderna", name: "Edad Moderna", from: 1492, to: 1800, color: "#a87a4c" },
  { id: "xix", name: "Siglo XIX", from: 1800, to: 1901, color: "#9a6c42" },
  { id: "xx", name: "Siglo XX", from: 1901, to: 2001, color: "#8a5e38" },
  { id: "xxi", name: "Siglo XXI", from: 2001, to: 9999, color: "#7a522f" },
];
