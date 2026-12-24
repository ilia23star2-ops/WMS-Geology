"""Допроход перечита зазора между колонками проб (zones-container-gap).

Рукописный номер тары не попадает в слова OCR (задача 125: «3» между
колонками), поэтому обычный путь извлечения не имеет слова для зоны.
Допроход кропит зазор между двумя зонами sample и распознаёт его отдельно.
Гейт приёма пословный (первое чисто-цифровое слово вне диапазона годов)
и стабильный: значение принимается только если два независимых чтения
кропа совпали; до 3 пар чтений (ретраи), иначе авто-заполнения нет.
Рамка зоны сужается до bbox слова-цифры, если оно найдено в словах кропа,
иначе остаётся прямоугольником зазора.
"""
import re

from .zone_reread import reread_zone

_DIGITS_RE = re.compile(r"\d{1,6}")
_MIN_GAP = 4
_YEAR_LO, _YEAR_HI = 1900, 2099
_MARGIN = 6
_ATTEMPTS = 3


def gap_rect(sample_zones):
    """Прямоугольник зазора [lo, top, hi, bottom] между двумя колонками проб.

    None, если колонок не ровно две или зазор вырожден.
    """
    rects = []
    for z in sample_zones or []:
        bbox = z.get("bbox") or []
        if len(bbox) != 4:
            continue
        xs = [p[0] for p in bbox]
        ys = [p[1] for p in bbox]
        rects.append((min(xs), min(ys), max(xs), max(ys)))
    if len(rects) != 2:
        return None
    a, b = sorted(rects, key=lambda r: r[0])
    lo, hi = a[2], b[0]
    if hi - lo <= _MIN_GAP:
        return None
    top = min(a[1], b[1])
    bottom = max(a[3], b[3])
    return [lo, top, hi, bottom]


def pick_gap_value(text):
    """Значение тары из текста кропа: первое чисто-цифровое слово вне диапазона годов."""
    for token in (text or "").split():
        if not _DIGITS_RE.fullmatch(token):
            continue
        if _YEAR_LO <= int(token) <= _YEAR_HI:
            continue
        return token
    return None


def combine_reads(text_a, text_b):
    """Значение принимается только если два независимых чтения кропа совпали."""
    a = pick_gap_value(text_a)
    b = pick_gap_value(text_b)
    if a is None or a != b:
        return None
    return a


def stable_read(read_fn, attempts=_ATTEMPTS):
    """Первое совпадение пары независимых чтений; None, если не совпало за attempts пар."""
    for _ in range(attempts):
        ra = read_fn()
        rb = read_fn()
        value = combine_reads(ra.get("text") or "", rb.get("text") or "")
        if value is None:
            continue
        return {"value": value, "words": ra.get("words") or rb.get("words") or []}
    return None


def pick_digit_bbox(words, value, origin, margin=_MARGIN):
    """Bbox слова-цифры в координатах фото (origin + отступ); None, если слова нет."""
    ox, oy = origin
    for w in words or []:
        if (w.get("text") or "").strip() != value:
            continue
        bbox = w.get("bbox") or []
        if len(bbox) != 4:
            continue
        xs = [p[0] for p in bbox]
        ys = [p[1] for p in bbox]
        x0, y0 = min(xs) + ox - margin, min(ys) + oy - margin
        x1, y1 = max(xs) + ox + margin, max(ys) + oy + margin
        return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    return None


def gap_container_pass(image_path, zones):
    """Допроход: рукописная цифра в зазоре -> {"value", "bbox"} или None."""
    sample_zones = [z for z in zones or [] if z.get("type") == "sample"]
    rect = gap_rect(sample_zones)
    if rect is None:
        return None
    lo, top, hi, bottom = rect
    points = [[lo, top], [hi, top], [hi, bottom], [lo, bottom]]

    def read():
        return reread_zone(image_path, points, "container_number")

    got = stable_read(read)
    if got is None:
        return None
    value = got["value"]
    origin = (int(lo), int(top))
    bbox = pick_digit_bbox(got["words"], value, origin) or \
        [[lo, top], [hi, top], [hi, bottom], [lo, bottom]]
    return {"value": value, "bbox": bbox}