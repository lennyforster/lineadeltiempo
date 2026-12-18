"""Genera data/events.json desde tools/events_src.py y valida los datos.
Uso: python3 tools/build_events.py
"""
import calendar
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from events_src import EVENTS  # noqa: E402
from tags import TAGS  # noqa: E402

DATE_RE = re.compile(r"^(-?\d{1,4})(?:-(\d{2}))?(?:-(\d{2}))?$")
CATS = ["Antigüedad", "Edad Media", "Edad Moderna", "Siglo XIX", "Siglo XX", "Siglo XXI"]


def slug(s):
    s = s.lower()
    for a, b in zip("áéíóúüñ", "aeiouun"):
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48]


out, ids, errors = [], set(), []
for title, desc, cat, date, approx in EVENTS:
    m = DATE_RE.match(date)
    if not m:
        errors.append(f"fecha inválida: {title} {date}")
        continue
    y, mo, d = int(m.group(1)), m.group(2), m.group(3)
    if y == 0:
        errors.append(f"no existe el año 0: {title}")
    ev = {"id": slug(title), "title": title, "desc": desc, "category": cat, "year": y}
    if mo:
        ev["month"] = int(mo)
        if not 1 <= ev["month"] <= 12:
            errors.append(f"mes inválido: {title}")
    if d:
        ev["day"] = int(d)
        # Para años a.C. el chequeo de días es orientativo (calendario proléptico)
        maxd = calendar.monthrange(y if y > 0 else 4, ev["month"])[1]
        if not 1 <= ev["day"] <= maxd:
            errors.append(f"día inválido: {title}")
    if approx:
        ev["approx"] = True
    ev["tags"] = TAGS.get(ev["id"], [])
    if not ev["tags"]:
        errors.append(f"evento sin etiquetas temáticas: {ev['id']}")
    if cat not in CATS:
        errors.append(f"categoría desconocida: {title} ({cat})")
    if re.search(r"\b(1\d{3}|20\d{2})\b", desc):
        errors.append(f"la descripción revela un año: {title}")
    if ev["id"] in ids:
        errors.append(f"id duplicado: {ev['id']}")
    ids.add(ev["id"])
    out.append(ev)

if errors:
    print("\n".join(errors))
    sys.exit(1)

data = {"version": 1, "source": "core", "events": out}
(ROOT / "data" / "events.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
by = {}
for e in out:
    by[e["category"]] = by.get(e["category"], 0) + 1
print(f"{len(out)} eventos OK", by)
