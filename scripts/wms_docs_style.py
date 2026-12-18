#!/usr/bin/env python3
"""Оформление доков (docs-style, П2): генераторы и анализаторы.

Отдельный модуль — ядро wms_docs.py остаётся в пороге 500 строк.
Переиспользует хелперы ядра: doc_path/read_lines/write_lines/block_spans.
Пишут: toc/header. Читают: style/links/dedup/topics (заход 3).
"""
import re

import wms_docs as wd

H = re.compile(r"^(#{2,3})\s+(.*)$")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
UPDATED = re.compile(r"^(>\s*)?\*\*Обновлено:\*\*")


def fenced_flags(lines):
    """bool на каждую строку: внутри code-блока (ограда ``` или ~~~).

    Закрывающая ограда — тот же символ, не короче открывающей, без хвоста.
    Строка самой ограды считается служебной (True).
    """
    flags = []
    open_len = 0
    open_ch = ""
    for l in lines:
        m = FENCE.match(l)
        if m:
            tok = m.group(1)
            ch, ln = tok[0], len(tok)
            if open_len == 0:
                open_len, open_ch = ln, ch
            elif ch == open_ch and ln >= open_len and l.strip() == tok:
                open_len, open_ch = 0, ""
            flags.append(True)
            continue
        flags.append(open_len > 0)
    # Отступ 4 пробела / таб — тоже code-блок (CommonMark), не проза.
    for i, l in enumerate(lines):
        if not flags[i] and (l.startswith("    ") or l.startswith("\t")):
            flags[i] = True
    return flags


def slug(text: str) -> str:
    """GitHub-якорь: нижний регистр, пробелы в дефис, пунктуация убрана."""
    t = text.strip().lower()
    t = re.sub(r"[^\w\s-]", "", t, flags=re.UNICODE)
    return re.sub(r"\s+", "-", t).strip("-")


def after_toc(lines):
    """(индекс маркера toc, конец области генерации) или None."""
    idx = -1
    for i, l in enumerate(lines):
        if l.strip() == wd.TOC:
            idx = i
            break
    if idx < 0:
        return None
    end = len(lines)
    for j in range(idx + 1, len(lines)):
        if wd.MARK.match(lines[j].strip()):
            end = j
            break
    return idx, end


def cmd_toc(doc, depth=3):
    """Оглавление: заголовки H2/H3 вне code-блоков, со ссылками-якорями."""
    p = wd.doc_path(doc)
    lines, eol = wd.read_lines(p)
    span = after_toc(lines)
    if span is None:
        print(p.name + ": нет маркера toc:auto — пропуск")
        return 1
    i, end = span
    prev = [l for l in lines[i + 1:end] if l.strip()]
    regen = all(re.match(r"^\s*- \[", l) for l in prev)
    if not regen and end - (i + 1) > 100:
        print(p.name + ": область оглавления больше 100 строк — проверь маркеры")
        return 1
    flags = fenced_flags(lines)
    # Пропускаем только заголовок самого раздела оглавления: ближайшая
    # непустая строка сверху — заголовок. Если сверху текст (маркер в конце
    # файла), пропускать нечего: иначе теряется последний раздел.
    skip = set()
    for j in range(i - 1, -1, -1):
        if not lines[j].strip():
            continue
        if H.match(lines[j]):
            skip.add(j)
        break
    items = []
    for j, l in enumerate(lines):
        if flags[j] or j in skip or i <= j < end:
            continue
        m = H.match(l)
        if not m:
            continue
        if len(m.group(1)) > depth:
            continue
        title = m.group(2).strip()
        pad = "  " if len(m.group(1)) == 3 else ""
        items.append(pad + "- [" + title.replace(chr(96), "") + "](#" + slug(title) + ")")
    lines[i + 1:end] = [""] + items + [""]
    wd.write_lines(p, lines, eol)
    print(p.name + " [toc]: " + str(len(items)) + " пунктов")
    return 0


def cmd_header(doc):
    """Шапка: строка «Обновлено · Блоков» в карточке (до первого маркера)."""
    p = wd.doc_path(doc)
    lines, eol = wd.read_lines(p)
    spans = wd.block_spans(lines)
    limit = min(s for s, _ in spans.values()) if spans else min(len(lines), 12)
    body = ("**Обновлено:** " + wd.today()
            + " · **Блоков:** " + str(len(spans)))
    found = -1
    for j in range(1, limit):
        if UPDATED.match(lines[j].strip()):
            found = j
            break
    if found >= 0:
        pref = "> " if lines[found].lstrip().startswith(">") else ""
        lines[found] = pref + body
    else:
        ins = 1
        while ins < limit and lines[ins].strip():
            ins += 1
        lines[ins:ins] = ["", "> " + body]
    wd.write_lines(p, lines, eol)
    print(p.name + " [header]: " + body)
    return 0

# ---------- анализаторы (заход 3) ----------

DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")
REC = re.compile(r"^### (?:И-\d+\.|1\.\d+\.)")
TAG_RE = re.compile(r"`#([a-z][a-z0-9_-]{1,20})`")
FIELD_RE = re.compile(r"^\s*(?:[-*+]\s|\d+[.)]\s|\||>|#|\*\*[^*]+:\*\*|<!--|---)")


def paragraphs(lines, flags):
    """Группы подряд идущих строк-текста: не список, не таблица, не поле."""
    groups, cur = [], []
    for j, l in enumerate(lines):
        if flags[j] or not l.strip() or FIELD_RE.match(l):
            if cur:
                groups.append(cur)
                cur = []
            continue
        cur.append(j)
    if cur:
        groups.append(cur)
    return groups


def cmd_style(doc=None):
    """Мягкая проверка оформления (§9): стены текста, код без языка, дата.

    Ничего не пишет. Код возврата 0 — советующий режим, как docs-lint в CI.
    Проверка таблиц и эмодзи — заход 4 (после миграции доков, иначе шум).
    """
    paths = ([wd.doc_path(doc)] if doc
             else sorted((wd.repo_root() / "docs").glob("*.md")))
    total = 0
    for p in paths:
        lines, _ = wd.read_lines(p)
        flags = fenced_flags(lines)
        warns = []
        for g in paragraphs(lines, flags):
            if len(g) > 6:
                warns.append("стена текста " + str(g[0] + 1) + "-" + str(g[-1] + 1))
        open_len = 0
        for j, l in enumerate(lines):
            m = FENCE.match(l)
            if not m:
                continue
            tok = m.group(1)
            if open_len == 0:
                if l.strip() == tok:
                    warns.append("блок кода без языка " + str(j + 1))
                open_len = len(tok)
            elif l.strip() == tok and len(tok) >= open_len:
                open_len = 0
        if p.stem in wd.CONTENT_DOCS:
            for j, l in enumerate(lines):
                if flags[j] or not REC.match(l):
                    continue
                if not DATE_RE.search(" ".join(lines[j:j + 6])):
                    warns.append("запись без даты " + str(j + 1))
        if warns:
            print("== " + p.name + " (" + str(len(warns)) + ")")
            for w in warns[:12]:
                print("   " + w)
            if len(warns) > 12:
                print("   … ещё " + str(len(warns) - 12))
        total += len(warns)
    print("style: " + (str(total) + " замечаний" if total else "чисто"))
    return 0


def cmd_topics():
    """Навигатор по тегам тем: `#ocr` в бэктиках, вне code-блоков."""
    found = {}
    for p in sorted((wd.repo_root() / "docs").glob("*.md")):
        lines, _ = wd.read_lines(p)
        flags = fenced_flags(lines)
        for j, l in enumerate(lines):
            if flags[j]:
                continue
            for m in TAG_RE.finditer(l):
                found.setdefault(m.group(1), []).append(p.name + ":" + str(j + 1))
    if not found:
        print("topics: тегов нет")
        return 0
    for tag in sorted(found):
        refs = found[tag]
        print("#" + tag + " — " + str(len(refs)))
        for r in refs[:8]:
            print("   " + r)
        if len(refs) > 8:
            print("   … ещё " + str(len(refs) - 8))
    return 0

# ---------- links / dedup (заход 4) ----------

LINK_RE = re.compile(r"\[([^\]]*)\]\(([^)\s]+)\)")
WS_RE = re.compile(r"\s+")


def cmd_links(doc=None):
    """Битые относительные ссылки + обратные ссылки. Только чтение.

    Внешние (http/https/mailto) и чисто-якорные (#id) пропускаются.
    Ссылки внутри code-блоков не считаются — это примеры, не навигация.
    """
    paths = ([wd.doc_path(doc)] if doc
             else sorted((wd.repo_root() / "docs").glob("*.md")))
    broken = 0
    back = {}
    for p in paths:
        lines, _ = wd.read_lines(p)
        flags = fenced_flags(lines)
        for j, l in enumerate(lines):
            if flags[j]:
                continue
            for m in LINK_RE.finditer(l):
                tgt = m.group(2)
                if tgt.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                f = tgt.split("#")[0]
                if not f:
                    continue
                target = (p.parent / f).resolve()
                if not target.exists():
                    print("битая " + p.name + ":" + str(j + 1) + " → " + tgt)
                    broken += 1
                else:
                    back.setdefault(target.name, set()).add(p.name)
    print("links: битых " + str(broken))
    for name in sorted(back):
        print("   " + name + " ← " + ", ".join(sorted(back[name])))
    return 0


def cmd_dedup(minlen=40):
    """Одинаковые содержательные строки в РАЗНЫХ доках — карта для слияний.

    Внутридоковые дубли ловит wms-docs lint; здесь только междокoвые.
    Короткие (<40) и декоративные строки игнорируются.
    """
    seen = {}
    for p in sorted((wd.repo_root() / "docs").glob("*.md")):
        if p.stem not in wd.CONTENT_DOCS:
            continue
        lines, _ = wd.read_lines(p)
        flags = fenced_flags(lines)
        for j, l in enumerate(lines):
            t = l.strip()
            if flags[j] or len(t) < minlen or wd.is_decoration(t):
                continue
            key = WS_RE.sub(" ", t.lower())
            seen.setdefault(key, []).append((p.name, j + 1))
    dups = [(k, v) for k, v in seen.items() if len({d for d, _ in v}) > 1]
    if not dups:
        print("dedup: междоковых дублей нет")
        return 0
    dups.sort(key=lambda kv: -len(kv[1]))
    print("dedup: " + str(len(dups)) + " групп")
    for k, v in dups[:15]:
        where = ", ".join(d + ":" + str(n) for d, n in v[:4])
        print("   " + where + " — " + k[:70])
    if len(dups) > 15:
        print("   … ещё " + str(len(dups) - 15))
    return 0