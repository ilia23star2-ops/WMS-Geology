"""Канонизатор OCR-токенов — единая точка для сервера и клиентов.

Собирает в одном месте правки, которые раньше были размазаны по
mapping.py и веб-хелперам: регистр, гомоглифы кириллица→латиница,
OCR-замены в цифровой части (O→0, I/L→1, T→1 сразу после префикса),
снап префикса к справочнику через расстояние Левенштейна ≤ 1.

ocr-quality-a: добавлен canon_sample_code — правильный порядок шагов
(цифровой хвост правится ДО гомоглифов, иначе З→S→5 вместо З→3),
граница префикса по справочнику, снятие внутреннего мусора и дедуп.

Функции чистые (без БД и I/O): их можно гонять в тестах и повторно
использовать при проводке в mapping.py и на клиентах.
"""
from __future__ import annotations

# Гомоглифы и частые OCR-чтения букв (применяются к верхнему регистру).
HOMOGLYPHS = {
    "А": "A", "В": "B", "Е": "E", "К": "K", "М": "M", "Н": "H",
    "О": "O", "Р": "P", "С": "C", "Т": "T", "У": "Y", "Х": "X",
    "З": "S",  # OCR часто читает латинскую S как кириллицу З
    "П": "T",  # П на этикетках регулярно читается как T
    "Ь": "",   # мягкий знак — мусор распознавания
}

# Замены в цифровой части токена. Применяются к СЫРОМУ хвосту:
# кириллица здесь ещё жива, поэтому З→3 и Б→6 работают.
DIGIT_FIX = {
    "O": "0", "I": "1", "L": "1", "З": "3", "S": "5", "B": "8",
    "Б": "6",  # на этикетках 6 регулярно читается как б
    "Ч": "4",  # 4 читается как Ч
}

# Классы путаницы только для сравнения префикса со справочником:
# латинская C и S на этикетках неразличимы, Б читается как B.
PREFIX_EQUIV = {"C": "S", "Б": "B"}


def canon_text(raw: str) -> str:
    """Верхний регистр + гомоглифы кириллица→латиница.

    Пример: «ТЗТ» → «TST», «ПтST» → «TTST» (двойной T снимает
    snap_prefix расстоянием Левенштейна ≤ 1).
    """
    out = []
    for ch in raw.strip().upper():
        out.append(HOMOGLYPHS.get(ch, ch))
    return "".join(out)


def _levenshtein(a: str, b: str) -> int:
    """Расстояние Левенштейна, итеративно, без рекурсии."""
    if a == b:
        return 0
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def snap_prefix(prefix: str, valid_prefixes: tuple[str, ...]) -> str:
    """Приближает префикс к справочнику (Левенштейн ≤ 1).

    Без справочника или при расстоянии > 1 возвращает как есть —
    канонизатор не вправе выдумывать префиксы из воздуха.
    """
    if not valid_prefixes or not prefix:
        return prefix
    best, best_d = prefix, 99
    for vp in valid_prefixes:
        d = _levenshtein(prefix, vp)
        if d < best_d:
            best, best_d = vp, d
    return best if best_d <= 1 else prefix


def fix_digits(tail: str, after_prefix: bool) -> str:
    """OCR-замены в цифровой части; T→1 только первым символом после префикса."""
    out = []
    for i, ch in enumerate(tail):
        if after_prefix and i == 0 and ch == "T":
            out.append("1")
        else:
            out.append(DIGIT_FIX.get(ch, ch))
    return "".join(out)


def strip_noise(raw: str) -> str:
    """Убирает пробелы и пунктуацию внутри токена.

    «KBS114012 119» → «KBS114012119», «PNS-0650 1071» → «PNS06501071».
    Буквы (в т.ч. кириллица) и цифры сохраняются для дальнейших правок.
    """
    return "".join(ch for ch in raw if ch.isalnum())


def split_code(raw: str) -> tuple[str, str]:
    """Делит токен на буквенный префикс и хвост до первой цифры.

    Разбор идёт по СЫРОМУ тексту: цифровые конфузии (З, Б) остаются
    в хвосте и правятся fix_digits, а не гомоглифами префикса.
    """
    s = strip_noise(raw).upper()
    i = 0
    while i < len(s) and not s[i].isdigit():
        i += 1
    return s[:i], s[i:]


def _upper_lat(s: str) -> str:
    """Гомоглифы с сохранением длины: пустые замены не удаляют символ."""
    return "".join(HOMOGLYPHS.get(ch, ch) or ch for ch in s)


def _prefix_key(s: str) -> str:
    """Сводит классы путаницы к одному виду (длина сохраняется)."""
    return "".join(PREFIX_EQUIV.get(ch, ch) for ch in s)


def _match_prefix(lat: str, valid_prefixes: tuple[str, ...]) -> str | None:
    """Ищет префикс справочника в начале токена (Левенштейн ≤ 1)."""
    best = None
    best_key = (99, 0)
    for vp in valid_prefixes:
        if not vp or len(lat) < len(vp):
            continue
        d = _levenshtein(_prefix_key(lat[: len(vp)]), _prefix_key(vp))
        key = (d, -len(vp))
        if d <= 1 and key < best_key:
            best, best_key = vp, key
    return best


def canon_sample_code(raw: str, valid_prefixes: tuple[str, ...] = ()) -> str:
    """Полная канонизация кода пробы: мусор → префикс → цифровые правки.

    Границу префикса задаёт справочник: иначе O в PNSO6501071 уедет
    в префикс и снап потеряет ноль. Хвост правится по сырому тексту,
    чтобы З→3 и Б→6 сработали до гомоглифов.
    """
    s = strip_noise(raw).upper()
    if not s:
        return ""
    matched = _match_prefix(_upper_lat(s), valid_prefixes)
    if matched is not None:
        return matched + fix_digits(s[len(matched):], after_prefix=True)
    prefix, tail = split_code(s)
    return snap_prefix(canon_text(prefix), valid_prefixes) + fix_digits(tail, after_prefix=True)


def dedupe_codes(codes: list[str]) -> list[str]:
    """Убирает повторы, сохраняя порядок первого появления.

    Пустые строки отбрасываются. Снимает «60 проб вместо 30»,
    когда один и тот же код распознан дважды.
    """
    seen: set[str] = set()
    out: list[str] = []
    for c in codes:
        if c and c not in seen:
            seen.add(c)
            out.append(c)
    return out