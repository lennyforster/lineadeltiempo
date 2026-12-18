# Story Guesser · ¿Cuándo pasó?

Juego web: te mostramos un hecho histórico y lo ubicás en una línea del tiempo con zoom (de milenios a meses). Cuanto más cerca, más puntos (hasta 5000 por ronda, 5 rondas por partida).

**Jugar:** https://lennyforster.github.io/lineadeltiempo/

## Qué tiene (Fase 1)
- Partida rápida (5 eventos al azar, filtrable por época) y **Desafío del día** (los mismos 5 eventos para todos ese día).
- Línea del tiempo de 3000 a.C. a hoy: rueda/pellizco para zoom, arrastrar para moverse, clic/toque para marcar. Teclado: `+` `-` `←` `→` `Enter`.
- Puntaje por distancia en el tiempo, que perdona más en eventos antiguos que en recientes.
- Sonidos sintetizados (Web Audio): ticks tipo ruedita al hacer zoom y moverse.
- 243 eventos con fecha verificada, etiquetados por época y por tema.

## Estructura
```
index.html          pantallas: inicio, partida, resumen
css/style.css       diseño (pergamino / cuero)
js/app.js           flujo del juego
js/timeline.js      línea del tiempo en <canvas>
js/scoring.js       puntaje
js/time.js          fechas (años a.C./d.C., meses) y formatos
js/audio.js         sonidos
js/events.js        fuente de eventos (hoy JSON; mañana también la base de datos)
js/rng.js           azar con semilla (desafío diario, futuras batallas)
js/storage.js       estadísticas locales
data/events.json    eventos (GENERADO, no editar a mano)
tools/              fuente de eventos + etiquetas + validador
```

## Agregar o corregir eventos
1. Editá `tools/events_src.py` (y su etiqueta en `tools/tags.py`).
2. Corré `python3 tools/build_events.py` (valida fechas, ids y que la descripción no revele el año).
3. Commit y push: GitHub Pages se actualiza solo.

## Probar en local
`python3 -m http.server` en la carpeta y abrir http://localhost:8000 (no funciona abriendo el archivo directo, por los módulos JS).

Próximas fases: ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Publicar cambios (caché)
GitHub Pages guarda archivos en caché ~10 min. Los CSS/JS llevan `?v=VERSIÓN`: en cada publicación cambiá la versión en todos lados a la vez:
`V=nueva; sed -i -E "s/\?v=[0-9a-z]+/?v=$V/g" index.html js/*.js`
