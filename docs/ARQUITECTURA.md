# Arquitectura y próximas fases

GitHub Pages sólo sirve archivos estáticos, así que cuentas, eventos de usuarios, batallas y ranking necesitan un backend.

## Recomendación: Supabase (plan gratuito)
- **Auth**: email/contraseña, Google, enlaces mágicos. Se usa desde el navegador con la clave pública (`anon key`), protegida con reglas RLS.
- **Postgres**: tablas para eventos de usuarios, partidas y puntajes. El ranking semanal es una consulta SQL.
- **Realtime**: canales para batallas en vivo (todos reciben el mismo evento a la vez).
- Por qué no Firebase: también sirve, pero el ranking y la moderación de eventos son más simples en SQL, y Supabase no exige tarjeta.

## Fase 2: cuentas y eventos creados por usuarios
- Tablas: `profiles`, `user_events` (mismos campos que `data/events.json` + `author_id`, `status` = pendiente/aprobado/rechazado), `games`.
- `js/events.js → loadEvents()` suma los eventos aprobados a los del JSON. El juego no cambia.
- Moderación: los eventos nuevos entran como "pendiente" y se aprueban antes de aparecer (para evitar fechas falsas o spam).
- `js/storage.js` sincroniza estadísticas con la cuenta.

## Fase 3: batallas y ranking semanal
- Batalla = sala con una **semilla**; `pickEvents(pool, n, { seed })` ya garantiza los mismos eventos para todos (es lo que usa el Desafío del día).
- Supabase Realtime transmite: ronda actual, quién ya marcó, revelación simultánea y puntajes.
- Ranking semanal: vista SQL sobre `games` agrupada por semana ISO.

## Modos por categoría (pendiente)
Cada evento tiene `category` (época) y `tags` (temas: guerras, segunda-guerra-mundial, arte-y-cultura, ciencia-y-tecnologia, espacio, exploracion, religion, politica, deportes, desastres, economia, argentina, latinoamerica). Un modo por tema es filtrar por `tags` en `getPool()`; conviene sumar más eventos por tema antes (ej. 60+ de la Segunda Guerra Mundial con fecha exacta).

## Qué tiene que hacer el dueño del proyecto (cuando arranque la Fase 2)
1. Crear una cuenta gratis en https://supabase.com y un proyecto nuevo.
2. Pasar la **Project URL** y la **anon public key** (Settings → API). La clave `service_role` NO se comparte ni se sube al repo.
3. En Authentication → URL Configuration, agregar `https://lennyforster.github.io/lineadeltiempo/` como Site URL.
