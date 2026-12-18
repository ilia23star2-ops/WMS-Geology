"""Тесты оформления доков (docs-style, П2).

Запуск: python scripts/test_wms_docs_style.py (или pytest).
Временные папки через tempfile — без /tmp (грабля MSYS2/Windows).
"""
import sys
import tempfile
import io
import contextlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wms_docs as wd
import wms_docs_style as st

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass


DOC = """# T.md — тест

> Описание карточки.

<!-- b:nav -->
## Оглавление
<!-- toc:auto -->

<!-- b:body -->
## Раздел один
Текст.

### Подраздел
Текст.

```markdown
## Внутри кода
```
"""

DOC_HEADER = """# H.md — тест

> Описание.
> **Обновлено:** 2020-01-01 · **Блоков:** 0

<!-- b:one -->
## Один
Текст.

<!-- b:two -->
## Два
Текст.
"""


def make_root(texts, eol="\n"):
    root = Path(tempfile.mkdtemp())
    for name, text in texts.items():
        p = root / "docs" / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text.replace("\n", eol), encoding="utf-8")
    return root


def run(root, fn):
    """Подменяет repo_root, гоняет fn, возвращает (код, вывод)."""
    old = wd.repo_root
    wd.repo_root = lambda: root
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            rc = fn()
    finally:
        wd.repo_root = old
    return rc, buf.getvalue()


def region(path):
    lines = path.read_text(encoding="utf-8").split("\n")
    i, end = st.after_toc(lines)
    return "\n".join(lines[i + 1:end])


def test_toc_skips_fenced_headings():
    root = make_root({"T.md": DOC})
    rc, _ = run(root, lambda: st.cmd_toc("T"))
    assert rc == 0
    r = region(root / "docs" / "T.md")
    assert "Раздел один" in r
    assert "Подраздел" in r
    assert "Внутри кода" not in r


def test_toc_idempotent():
    root = make_root({"T.md": DOC})
    run(root, lambda: st.cmd_toc("T"))
    first = (root / "docs" / "T.md").read_text(encoding="utf-8")
    run(root, lambda: st.cmd_toc("T"))
    second = (root / "docs" / "T.md").read_text(encoding="utf-8")
    assert first == second


def test_toc_without_marker_refuses():
    root = make_root({"T.md": "# T.md\n\n## Раздел\nТекст.\n"})
    p = root / "docs" / "T.md"
    before = p.read_text(encoding="utf-8")
    rc, _ = run(root, lambda: st.cmd_toc("T"))
    assert rc == 1
    assert p.read_text(encoding="utf-8") == before


def test_header_rewrites_date_and_count():
    root = make_root({"H.md": DOC_HEADER})
    rc, _ = run(root, lambda: st.cmd_header("H"))
    assert rc == 0
    text = (root / "docs" / "H.md").read_text(encoding="utf-8")
    assert "**Блоков:** 2" in text
    assert "2020-01-01" not in text
    assert wd.today() in text


def test_header_inserts_when_absent():
    root = make_root({"H.md": "# H.md — тест\n\n<!-- b:one -->\n## Один\nТекст.\n"})
    rc, _ = run(root, lambda: st.cmd_header("H"))
    assert rc == 0
    lines = (root / "docs" / "H.md").read_text(encoding="utf-8").split("\n")
    assert lines[0].startswith("# H.md")
    assert any(l.startswith("> **Обновлено:**") for l in lines[:5])


def test_toc_preserves_crlf():
    root = make_root({"T.md": DOC}, eol="\r\n")
    run(root, lambda: st.cmd_toc("T"))
    raw = (root / "docs" / "T.md").read_bytes()
    assert b"\r\n" in raw
    assert raw.count(b"\n") == raw.count(b"\r\n")

WALL = "# W.md — тест\n\n" + "\n".join(
    "Строка сплошного текста номер " + str(i) + "." for i in range(1, 9)) + "\n"

CLEAN = """# C.md — тест

## Раздел
- **Факт:** короткая строка.
- **Причина:** ещё строка.

```bash
echo hi
```
"""

TAGDOC = """# N.md — тест

## Раздел
Тема: `#ocr` и `#web`.

```markdown
Тема: `#inside`
```
"""


def test_style_flags_wall_of_text():
    root = make_root({"W.md": WALL})
    rc, out = run(root, lambda: st.cmd_style("W"))
    assert rc == 0
    assert "стена текста" in out


def test_style_clean_doc():
    root = make_root({"C.md": CLEAN})
    rc, out = run(root, lambda: st.cmd_style("C"))
    assert rc == 0
    assert "чисто" in out


def test_style_flags_fence_without_language():
    root = make_root({"B.md": "# B.md\n\n```\necho hi\n```\n"})
    rc, out = run(root, lambda: st.cmd_style("B"))
    assert "без языка" in out


def test_topics_collects_tags_and_skips_fenced():
    root = make_root({"N.md": TAGDOC})
    rc, out = run(root, lambda: st.cmd_topics())
    assert rc == 0
    assert "#ocr" in out and "#web" in out
    assert "#inside" not in out


def test_topics_empty():
    root = make_root({"E.md": "# E.md\n\nТекст без тегов.\n"})
    rc, out = run(root, lambda: st.cmd_topics())
    assert "тегов нет" in out



def test_topics_ignores_hex_colors():
    root = make_root({"U.md": "# U.md\n\n| Primary | `#212121` | x |\n| Тема | `#ocr` | x |\n"})
    rc, out = run(root, lambda: st.cmd_topics())
    assert rc == 0
    assert "#ocr" in out
    assert "#212121" not in out

def test_style_helper_adds_script_dir():
    d = str(Path(wd.__file__).resolve().parent)
    saved = list(sys.path)
    try:
        sys.path[:] = [p for p in saved if p != d]
        wd._style()
        assert d in sys.path
    finally:
        sys.path[:] = saved

LINK_DOC = """# L.md — тест

## Раздел
См. [PLAN.md](PLAN.md) и [нет](NOPE.md).
Внешняя: [git](https://github.com/x/y).

```markdown
[внутри кода](ALSO_MISSING.md)
```
"""

DUP_A = """# CONTEXT.md — тест

## Раздел
Одинаковая содержательная строка про канон отображения списка.
"""

DUP_B = """# PLAN.md — тест

## Раздел
Одинаковая содержательная строка про канон отображения списка.
"""


def test_links_flags_missing_file():
    root = make_root({"L.md": LINK_DOC, "PLAN.md": "# PLAN.md\n"})
    rc, out = run(root, lambda: st.cmd_links("L"))
    assert rc == 0
    assert "NOPE.md" in out
    assert "битых 1" in out


def test_links_skips_fenced_and_external():
    root = make_root({"L.md": LINK_DOC, "PLAN.md": "# PLAN.md\n"})
    rc, out = run(root, lambda: st.cmd_links("L"))
    assert "ALSO_MISSING.md" not in out
    assert "github.com" not in out


def test_links_backlinks():
    root = make_root({"L.md": LINK_DOC, "PLAN.md": "# PLAN.md\n"})
    rc, out = run(root, lambda: st.cmd_links("L"))
    assert "PLAN.md ← L.md" in out


def test_dedup_finds_cross_doc_duplicate():
    root = make_root({"CONTEXT.md": DUP_A, "PLAN.md": DUP_B})
    rc, out = run(root, lambda: st.cmd_dedup())
    assert rc == 0
    assert "1 групп" in out
    assert "CONTEXT.md:4" in out and "PLAN.md:4" in out


def test_dedup_ignores_short_lines():
    root = make_root({"CONTEXT.md": "# CONTEXT.md\n\nКоротко.\n",
                      "PLAN.md": "# PLAN.md\n\nКоротко.\n"})
    rc, out = run(root, lambda: st.cmd_dedup())
    assert "дублей нет" in out



def test_toc_keeps_last_heading_when_marker_at_eof():
    doc = chr(10).join(["# T.md", "", "## Раздел один", "Текст.", "", "## Раздел два", "Текст.", "", "<!-- toc:auto -->", ""])
    root = make_root({"T.md": doc})
    rc, _ = run(root, lambda: st.cmd_toc("T"))
    assert rc == 0
    lines = (root / "docs" / "T.md").read_text(encoding="utf-8").split(chr(10))
    i, end = st.after_toc(lines)
    r = chr(10).join(lines[i + 1:end])
    assert "Раздел один" in r and "Раздел два" in r

def test_toc_skips_own_nav_heading():
    doc = chr(10).join(["# T.md", "", "<!-- b:nav -->", "## Оглавление", "<!-- toc:auto -->", "", "<!-- b:body -->", "## Раздел", "Текст.", ""])
    root = make_root({"T.md": doc})
    run(root, lambda: st.cmd_toc("T"))
    lines = (root / "docs" / "T.md").read_text(encoding="utf-8").split(chr(10))
    i, end = st.after_toc(lines)
    r = chr(10).join(lines[i + 1:end])
    assert "Оглавление" not in r and "Раздел" in r

def test_toc_strips_backticks_in_link_text():
    doc = chr(10).join(["# T.md", "", "## Серия "+ chr(96) + "2.x" + chr(96), "Текст.", "", "<!-- toc:auto -->", ""])
    root = make_root({"T.md": doc})
    run(root, lambda: st.cmd_toc("T"))
    lines = (root / "docs" / "T.md").read_text(encoding="utf-8").split(chr(10))
    i, end = st.after_toc(lines)
    r = chr(10).join(lines[i + 1:end])
    assert chr(96) not in r
    assert "Серия 2.x" in r

def test_toc_depth_two_skips_h3():
    doc = chr(10).join(["# T.md", "", "## Раздел", "Текст.", "", "### Подраздел", "Текст.", "", "<!-- toc:auto -->", ""])
    root = make_root({"T.md": doc})
    rc, _ = run(root, lambda: st.cmd_toc("T", 2))
    assert rc == 0
    lines = (root / "docs" / "T.md").read_text(encoding="utf-8").split(chr(10))
    i, end = st.after_toc(lines)
    r = chr(10).join(lines[i + 1:end])
    assert "Подраздел" not in r

def test_toc_regenerates_large_generated_region():
    body = chr(10).join(["- [пункт "+ str(k) + "](#p"+ str(k) + ")" for k in range(120)])
    doc = chr(10).join(["# T.md", "", "## Раздел", "Текст.", "", "<!-- toc:auto -->", body, ""])
    root = make_root({"T.md": doc})
    rc, out = run(root, lambda: st.cmd_toc("T"))
    assert rc == 0
    assert "1 пунктов" in out

def test_style_ignores_structural_subheadings():
    doc = chr(10).join(["# CONTEXT.md", "", "## Серия", "### Что закрыто", "- пункт.", "", "### Метрики", "- ещё.", ""])
    root = make_root({"CONTEXT.md": doc})
    rc, out = run(root, lambda: st.cmd_style("CONTEXT"))
    assert "без даты" not in out

def test_style_treats_indented_code_as_code():
    body = ["    строка кода "+ str(k) for k in range(9)]
    doc = chr(10).join(["# U.md", "", "## Макет", ""] + body + [""])
    root = make_root({"U.md": doc})
    rc, out = run(root, lambda: st.cmd_style("U"))
    assert "стена текста" not in out

if __name__ == "__main__":
    fns = [(n, f) for n, f in sorted(globals().items())
           if n.startswith("test_") and callable(f)]
    bad = 0
    for n, f in fns:
        try:
            f()
            print("OK   " + n)
        except AssertionError as e:
            bad += 1
            print("FAIL " + n + ": " + str(e))
    print("===== ИТОГ =====")
    if bad:
        print("❌ " + str(bad) + " из " + str(len(fns)) + " упало")
    else:
        print("✅ " + str(len(fns)) + " passed")
    sys.exit(1 if bad else 0)