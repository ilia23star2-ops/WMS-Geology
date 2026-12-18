#!/usr/bin/env python3
"""Ядро блочной системы доков (docs-system, П1+П2).

Док = карточка + блоки с маркерами <!-- b:<id> --> или <!-- b:<id> gen -->.
Блок кончается следующим маркером, <!-- toc:auto --> или концом файла.
Обновление = операция над одним блоком: стиль не ломается, история не
удаляется. Чистый stdlib; utf-8 явно; переводы строк файла сохраняются.

П1: blocks/get/append/replace/new issue/find/index/counters.
П2: close/retire/lint/verify/handoff.
"""
import re
import sys
import subprocess
import datetime
from pathlib import Path

MARK = re.compile(r"^<!-- b:([a-z0-9:_-]+)( gen)? -->$")
TOC = "<!-- toc:auto -->"

# Все базовые доки (для verify и заголовков).
DOCS = ["AGENTS", "API", "COMMANDS", "CONTEXT", "DATABASE",
        "DECISIONS", "ISSUES", "PLAN", "PROGRESS", "PROJECT",
        "RULES", "SCENARIOS", "TEMPLATES", "TEMPLATES-PROJECT",
        "TESTING", "UI", "ZONES-DESIGN"]

# Контентные доки, где дубли строк — реальная проблема.
# Макеты (UI), шаблоны (TEMPLATES), сценарии (SCENARIOS) и справочники
# команд легально повторяют строки (рамки, плейсхолдеры, заголовки).
CONTENT_DOCS = ["CONTEXT", "PLAN", "PROGRESS", "ISSUES",
                "DECISIONS", "TESTING"]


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


def is_decoration(s: str) -> bool:
    """Декоративная строка: нет букв или в основном рамка/бокс."""
    t = s.strip()
    while t.startswith(">"):
        t = t[1:].lstrip()
    if not t:
        return True
    # Поле записи (**Статус:**, **Дата:**) или служебная строка —
    # легально повторяется от записи к записи, дублем не считаем.
    if t.startswith("**") and ":**" in t[:40]:
        return True
    if t.startswith(("Статус:", "Файлы:", "Симптом:", "Что делать:", "Источник:")):
        return True
    letters = [c for c in t if c.isalpha()]
    if not letters:
        return True
    box = set("│┌┐└┘─├┤┬┴┼╔╗╚╝═║+|=")
    boxcount = sum(1 for c in t if c in box)
    return boxcount > len(t) // 2


# ---------- П1 ----------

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
    if e - (s + 1) > 100:
        sys.stderr.write("блок " + bid + " больше 100 строк — проверь границы маркеров\n")
        return 1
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
        if e - (s + 1) > 100:
            print(doc + " [counters]: блок больше 100 строк — проверь маркеры")
            continue
        lines[s + 1:e] = [line]
        write_lines(p, lines, eol)
        print(doc + " [counters] обновлён")
    return 0


# ---------- П2 ----------

def find_plan_item(lines, name):
    """Индекс строки-пункта плана по имени пачки (с дефисами и без)."""
    alt = name.replace("/", " ")
    for i, l in enumerate(lines):
        if name in l or alt in l:
            return i
    return -1


def cmd_close(name, sha):
    """Пачка влита: галка в PLAN + запись в PROGRESS. Без ручных блоков."""
    d = today()
    note = " (влита " + d + ", " + sha[:7] + ")"
    p = doc_path("PLAN")
    lines, eol = read_lines(p)
    i = find_plan_item(lines, name)
    if i >= 0 and note not in lines[i]:
        l = lines[i]
        if l.startswith("- [ ]"):
            l = "- [x]" + l[5:]
        elif not l.startswith("- [x]"):
            l = "- [x] " + l
        lines[i] = l + note
    elif i < 0:
        lines.append("- [x] " + name + note)
    write_lines(p, lines, eol)
    p2 = doc_path("PROGRESS")
    l2, e2 = read_lines(p2)
    entry = d + " — " + name + " влита (" + sha[:7] + ")."
    if entry not in l2:
        l2.append(entry)
    write_lines(p2, l2, e2)
    print("закрыто: " + name + " → PLAN ✅ + PROGRESS")
    return 0


def cmd_retire(bid, reason):
    """Снять сущность с очереди/активных: пометка ❌ с причиной (§13.4)."""
    d = today()
    for doc in ("PLAN", "CONTEXT", "ISSUES"):
        p = doc_path(doc)
        lines, eol = read_lines(p)
        changed = False
        for i, l in enumerate(lines):
            if bid in l and "❌" not in l and not l.strip().startswith("#"):
                lines[i] = l + " ❌ снято (" + d + ": " + reason + ")"
                changed = True
        if changed:
            write_lines(p, lines, eol)
            print(doc + ": помечено ❌ " + bid)
    return 0


def cmd_lint():
    """Целостность доков: заголовки, дубли маркеров, дубли строк.

    Заголовки и дубли маркеров — во всех доках.
    Дубли строк — только в контентных (CONTENT_DOCS), декор пропускаем:
    макеты/шаблоны/сценарии легально повторяют рамки и плейсхолдеры.
    """
    bad = 0
    for name in DOCS:
        p = doc_path(name)
        if not p.exists():
            continue
        lines, _ = read_lines(p)
        if not lines or not lines[0].startswith("# "):
            print("⚠ " + name + ": заголовок # не первая строка")
            bad += 1
        marks = {}
        for i, l in enumerate(lines):
            m = MARK.match(l.strip())
            if m:
                marks.setdefault(m.group(1), []).append(i + 1)
        for bid, rows in marks.items():
            if len(rows) > 1:
                print("⚠ " + name + ": дубль маркера " + bid + " на " +
                      ",".join(str(r) for r in rows))
                bad += 1
    for name in CONTENT_DOCS:
        p = doc_path(name)
        if not p.exists():
            continue
        lines, _ = read_lines(p)
        seen = {}
        for i, l in enumerate(lines):
            s = l.strip()
            if len(s) < 20 or s.startswith("#") or s.startswith("|"):
                continue
            if is_decoration(s):
                continue
            seen.setdefault(s, []).append(i + 1)
        for s, rows in seen.items():
            if len(rows) > 1:
                print("⚠ " + name + ": дубль строки на " +
                      ",".join(str(r) for r in rows) + ": " + s[:60])
                bad += 1
    if bad:
        print("lint: " + str(bad) + " замечаний")
        return 1
    print("lint: чисто")
    return 0


def cmd_verify():
    """Ничего не потеряно: все базовые доки читаются, заголовок на месте."""
    bad = 0
    for name in DOCS:
        p = doc_path(name)
        if not p.exists():
            print("⚠ " + name + ": файл отсутствует")
            bad += 1
            continue
        try:
            lines, _ = read_lines(p)
        except Exception as e:
            print("⚠ " + name + ": не читается (" + repr(e) + ")")
            bad += 1
            continue
        if not lines or not lines[0].startswith("# "):
            print("⚠ " + name + ": заголовок # не первая строка")
            bad += 1
    if bad:
        print("verify: " + str(bad) + " замечаний")
        return 1
    print("verify: " + str(len(DOCS)) + " доков целы")
    return 0


def cmd_handoff(series, pack, branch):
    """HANDOFF-блок для переноса в новый чат (RULES §13.6)."""
    print("HANDOFF")
    print("Проект:  WMS Geology")
    print("Серия:   " + series)
    print("Заход:   " + pack + ", ветка " + branch)
    print("Статус:  см. CONTEXT.md")
    print("Следующий шаг: см. PLAN.md (очередь)")
    print("Открытые вопросы: см. ISSUES.md (открытые)")
    print("Минимальный пакет: RULES + PROJECT + CONTEXT + PLAN")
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
  close <пачка> <sha>        — галка в PLAN + запись в PROGRESS
  retire <id> "<причина>"    — пометить ❌ в активных списках
  lint                       — целостность доков (заголовки/дубли)
  verify                     — базовые доки читаются и целы
  handoff <серия> <пачка> <ветка> — блок переноса чата
  toc <doc> [depth]          — оглавление вне кода (depth 2 = только H2)
  header <doc>               — строка «Обновлено · Блоков» в шапке
  style [doc]                — оформление: стены текста, код без языка, даты
  topics                     — навигатор по тегам тем
  links [doc]                — битые относительные ссылки + обратные
  dedup                      — одинаковые строки в разных доках
"""


def _style():
    # Ленивый импорт модуля оформления: каталог скрипта добавляем в sys.path явно,
    # иначе запуск из корня репозитория падает ModuleNotFoundError.
    d = str(Path(__file__).resolve().parent)
    if d not in sys.path:
        sys.path.insert(0, d)
    import wms_docs_style
    return wms_docs_style

def main(argv):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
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
    if c == "close" and len(argv) == 3:
        return cmd_close(argv[1], argv[2])
    if c == "retire" and len(argv) == 3:
        return cmd_retire(argv[1], argv[2])
    if c == "lint":
        return cmd_lint()
    if c == "verify":
        return cmd_verify()
    if c == "handoff" and len(argv) == 4:
        return cmd_handoff(*argv[1:4])
    if c == "toc" and len(argv) in (2, 3):
        st = _style()
        return st.cmd_toc(argv[1], int(argv[2]) if len(argv) == 3 else 3)
    if c == "header" and len(argv) == 2:
        st = _style()
        return st.cmd_header(argv[1])
    if c == "style":
        st = _style()
        return st.cmd_style(argv[1] if len(argv) == 2 else None)
    if c == "topics" and len(argv) == 1:
        st = _style()
        return st.cmd_topics()
    if c == "links":
        st = _style()
        return st.cmd_links(argv[1] if len(argv) == 2 else None)
    if c == "dedup" and len(argv) == 1:
        st = _style()
        return st.cmd_dedup()
    sys.stdout.write(USAGE)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))