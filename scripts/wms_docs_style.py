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


def cmd_toc(doc):
    """Оглавление: заголовки H2/H3 вне code-блоков, со ссылками-якорями."""
    p = wd.doc_path(doc)
    lines, eol = wd.read_lines(p)
    span = after_toc(lines)
    if span is None:
        print(p.name + ": нет маркера toc:auto — пропуск")
        return 1
    i, end = span
    if end - (i + 1) > 100:
        print(p.name + ": область оглавления больше 100 строк — проверь маркеры")
        return 1
    flags = fenced_flags(lines)
    # Заголовок самого раздела оглавления в список не включаем.
    skip = set()
    for j in range(i - 1, -1, -1):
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
        title = m.group(2).strip()
        pad = "  " if len(m.group(1)) == 3 else ""
        items.append(pad + "- [" + title + "](#" + slug(title) + ")")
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