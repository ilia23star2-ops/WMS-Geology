"""
Зонный отбор токенов проб (6e-2-web-7-backend).

Если на фото есть зоны типа sample — пробы берём ТОЛЬКО из них:
значение Н/З или номера тары, попавшее в общий текст, пробой не станет.
Без зон — прежний fallback по всему тексту (контракт не меняем).
Токены, равные скалярам (Н/З текущий/входящий, номер тары), исключаем всегда.

ocr-quality-a: в цифровой части допускаются OCR-двойники цифр, а код,
разорванный распознаванием на два слова, получает склеенный кандидат
дополнительно к исходным токенам.
"""
import re

# В хвосте допускаем двойники цифр: S→5, B→8, З→3, Б→6, Ч→4.
_SAMPLE_RE = re.compile(
    r"\b[A-ZА-ЯЁ]{2,}(?:-[A-ZА-ЯЁ])?-?[0-9OIlSBЗБЧ]{5,}\b",
    re.IGNORECASE,
)
# Начало кода: буквы + хотя бы одна цифра/двойник (для склейки разрыва).
_HEAD_RE = re.compile(r"^[A-ZА-ЯЁ]{2,}[0-9OIlSBЗБЧ]+$", re.IGNORECASE)


def _center(bbox):
    xs = [p[0] for p in bbox]
    ys = [p[1] for p in bbox]
    return (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2


def _inside(word_bbox, zone_bbox):
    cx, cy = _center(word_bbox)
    xs = [p[0] for p in zone_bbox]
    ys = [p[1] for p in zone_bbox]
    return min(xs) <= cx <= max(xs) and min(ys) <= cy <= max(ys)


def _height(bbox):
    ys = [p[1] for p in bbox]
    return max(max(ys) - min(ys), 1)


def _split_pairs(words):
    """Склеенные кандидаты для кода, разорванного на слово + цифры.

    Только добавление: исходные токены остаются, mapping сам отберёт
    валидные. Пара берётся на одной строке и с небольшим зазором.
    """
    ordered = sorted(
        words,
        key=lambda w: (_center(w["bbox"])[1], _center(w["bbox"])[0]),
    )
    out = []
    for i in range(len(ordered) - 1):
        a, b = ordered[i], ordered[i + 1]
        ta = (a.get("text") or "").strip()
        tb = (b.get("text") or "").strip()
        if not tb.isdigit() or not _HEAD_RE.match(ta):
            continue
        ay, by = _center(a["bbox"])[1], _center(b["bbox"])[1]
        h = _height(a["bbox"])
        if abs(ay - by) > h * 0.6:
            continue
        gap = min(p[0] for p in b["bbox"]) - max(p[0] for p in a["bbox"])
        if 0 <= gap <= h * 1.5:
            out.append(ta + tb)
    return out


def sample_tokens(zones, words, full_text, result):
    """Сырые токены-кандидаты в пробы; валидацию делает mapping.extract_fields."""
    scalars = {
        (result.get("work_order_coded") or "").upper(),
        (result.get("work_order_incoming") or "").upper(),
        (result.get("container_number") or "").upper(),
    }
    scalars.discard("")

    sample_zones = [
        z for z in (zones or [])
        if z.get("type") == "sample" and len(z.get("bbox") or []) >= 4
    ]

    if sample_zones:
        raw = []
        for z in sample_zones:
            inside = [
                w for w in (words or [])
                if len(w.get("bbox") or []) >= 4 and _inside(w["bbox"], z["bbox"])
            ]
            raw.extend(w.get("text") or "" for w in inside)
            raw.extend(_split_pairs(inside))
    else:
        raw = _SAMPLE_RE.findall(full_text or "")

    out = []
    for tok in raw:
        clean = tok.strip().upper()
        if not clean or clean in scalars:
            continue
        out.append(tok)
    return out