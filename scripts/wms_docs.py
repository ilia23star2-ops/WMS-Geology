#!/usr/bin/env python3
"""Ядро блочной системы доков (docs-system, П1).

Док = карточка + блоки с маркерами <!-- b:<id> --> или <!-- b:<id> gen -->.
Блок кончается следующим маркером, <!-- toc:auto --> или концом файла.
Обновление = операция над одним блоком: стиль не ломается, история не
удаляется. Чистый stdlib; utf-8 явно; переводы строк файла сохраняются.
"""
import re
import sys
import subprocess
import datetime
from pathlib import Path

MARK = re.compile(r"^<!-- b:([a-z0-9:_-]+)( gen)? -->$")
TOC = "<!-- toc:auto -->"


def repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"],
                       capture_output=True, text=True)
    return Path(r.stdout.strip()) if r.returncode == 0 else Path.cwd()


def doc_path(name: str) -> Path:
    p = Path(name)
    if p.suffix != ".md":
        p = repo_root() / "docs" / (name + ".md")
    return p


def read_lines(p: Path):
    text = p.read_text(encoding="utf-8")
    eol = "\r\n" if "\r\n" in text else "\n"
    return (text.split("\r\n") if eol == "\r\n" else text.split("\n")), eol


def write_lines(p: Path, lines, eol: str) -> None:
    p.write_text(eol.join(lines), encoding="utf-8")


def block_spans(lines):
    """id -> (строка маркера, строка перед следующим маркером/toc/EOF)."""
    marks = [(m.group(1), i) for i, l in enumerate(lines)
             for m in [MARK.match(l.strip())] if m]
    spans = {}
    for bid, start in marks:
        end = len(lines)
        for j in range(start + 1, len(lines)):
            s = lines[j].strip()
            if MARK.match(s) or s == TOC:
                end = j
                break
        spans[bid] = (start, end)
    return spans


def heading_of(lines, start, end) -> str:
    for j in range(start, end):
        if lines[j].lstrip().startswith("#"):
            return lines[j].strip("# ").strip()
    return ""


def today() -> str:
    return datetime.date.today().isoformat()


def cmd_blocks(doc):
    lines, _ = read_lines(doc_path(doc))
    for bid, (s, e) in block_spans(lines).items():
        print(bid + " | " + heading_of(lines, s, e))
    return 0


def cmd_get(doc, bid):
    lines, _ = read_lines(doc_path(doc))
    spans = block_spans(lines)
    if bid not in spans:
        sys.stderr.write("нет блока " + bid + "\n")
        return 1
    s, e = spans[bid]
    print("\n".join(lines[s + 1:e]))
    return 0


def cmd_append(doc, bid, line):
    p = doc_path(doc)
    lines, eol = read_lines(p)
    spans = block_spans(lines)
    if bid not in spans:
        sys.stderr.write("нет блока " + bid + "\n")
        return 1
    _, e = spans[bid]
    lines.insert(e, line)
    write_lines(p, lines, eol)
    print("дописано в " + doc + " [" + bid + "]")
    return 0


def cmd_replace(doc, bid, src):
    p = doc_path(doc)
    lines, eol = read_lines(p)
    spans = block_spans(lines)
    if bid not in spans:
        sys.stderr.write("нет блока " + bid + "\n")
        return 1
    s, e = spans[bid]
    new, _ = read_lines(Path(src))
    lines[s + 1:e] = new
    write_lines(p, lines, eol)
    print("заменён " + doc + " [" + bid + "]")
    return 0


def cmd_new_issue(title):
    p = doc_path("ISSUES")
    lines, eol = read_lines(p)
    nums = [int(m.group(1)) for l in lines
            for m in [re.match(r"### И-(\d+)\.", l.strip())] if m]
    n = (max(nums) + 1) if nums else 1
    entry = [
        "### И-" + str(n) + ". " + title,
        "**Статус:** 🟡 открыт (" + today() + ").",
        "**Симптом:** <одно предложение>.",
        "**Что делать:** <как проверить/вылечить>.",
        "",
    ]
    spans = block_spans(lines)
    if "open" in spans:
        pos = spans["open"][0] + 1
    else:
        pos = next((i for i, l in enumerate(lines)
                    if l.strip() == "## Открытые"), len(lines)) + 1
    lines[pos:pos] = entry
    write_lines(p, lines, eol)
    print("создана проблема И-" + str(n))
    return 0


def cmd_find(term):
    t = term.lower()
    for p in sorted((repo_root() / "docs").glob("*.md")):
        lines, _ = read_lines(p)
        owner = {}
        for bid, (s, e) in block_spans(lines).items():
            for j in range(s, e):
                owner[j] = bid
        for j, l in enumerate(lines):
            if t in l.lower():
                print(p.name + " [" + owner.get(j, "card") + "] " + l.strip())
    return 0


def cmd_index(doc=None):
    paths = [doc_path(doc)] if doc else sorted((repo_root() / "docs").glob("*.md"))
    for p in paths:
        lines, _ = read_lines(p)
        spans = block_spans(lines)
        if not spans:
            continue
        print("== " + p.name)
        for bid, (s, e) in spans.items():
            print("   [" + bid + "] " + heading_of(lines, s, e))
    return 0


def cmd_counters(b, w, m, t):
    line = ("backend " + b + " · web " + w + " · mobile " + m
            + " · tsc " + t + " · " + today())
    for doc in ("CONTEXT", "TESTING"):
        p = doc_path(doc)
        lines, eol = read_lines(p)
        spans = block_spans(lines)
        if "counters" not in spans:
            print(doc + ": нет блока counters — пропуск (до миграции)")
            continue
        s, e = spans["counters"]
        lines[s + 1:e] = [line]
        write_lines(p, lines, eol)
        print(doc + " [counters] обновлён")
    return 0


USAGE = """wms-docs <cmd> [args]
  blocks <doc>               — id и заголовки блоков
  get <doc> <id>             — содержимое блока
  append <doc> <id> "<строка>" — дописать факт в блок
  replace <doc> <id> <файл>  — заменить тело блока из файла
  new issue "<тема>"         — запись проблемы из шаблона (ISSUES)
  find <термин>              — где упоминается (док [блок] строка)
  index [doc]                — оглавление блоков
  counters <b> <w> <m> <tsc> — регенерация блоков counters
"""


def main(argv):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    if not argv:
        sys.stdout.write(USAGE)
        return 1
    c = argv[0]
    if c == "blocks" and len(argv) == 2:
        return cmd_blocks(argv[1])
    if c == "get" and len(argv) == 3:
        return cmd_get(argv[1], argv[2])
    if c == "append" and len(argv) == 4:
        return cmd_append(argv[1], argv[2], argv[3])
    if c == "replace" and len(argv) == 4:
        return cmd_replace(argv[1], argv[2], argv[3])
    if c == "new" and len(argv) == 3 and argv[1] == "issue":
        return cmd_new_issue(argv[2])
    if c == "find" and len(argv) == 2:
        return cmd_find(argv[1])
    if c == "index":
        return cmd_index(argv[1] if len(argv) == 2 else None)
    if c == "counters" and len(argv) == 5:
        return cmd_counters(*argv[1:5])
    sys.stdout.write(USAGE)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))