"""Тесты ядра блочных доков (docs-system, П1).

Запуск: python scripts/test_wms_docs.py (или pytest).
Без /tmp: временные папки через tempfile (грабля MSYS2/Windows учтена).
"""
import sys
import tempfile
import io
import contextlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wms_docs as wd

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass


def write(p: Path, text: str, eol: str = "\n"):
    p.write_text(text.replace("\n", eol), encoding="utf-8")


DOC = """# T.md — тест

Строка карточки.

<!-- b:where -->
## [где]
Серия: тест.
Последняя пачка: нет.

<!-- b:counters gen -->
## [счётчики]
backend 1 · web 2 · mobile 3 · tsc 4 · 2026-01-01

<!-- toc:auto -->
"""

ISSUES_DOC = """# ISSUES.md — открытые проблемы

## Открытые

### И-1. Старая
**Статус:** 🟡 открыт (2026-01-01).

## Решённые (архив)
✅ И-0. Нулевая.
"""


def make_root(texts: dict, eol: str = "\n") -> Path:
    root = Path(tempfile.mkdtemp())
    for name, text in texts.items():
        p = root / "docs" / name
        p.parent.mkdir(parents=True, exist_ok=True)
        write(p, text, eol)
    return root


def test_block_spans_parses_markers():
    root = make_root({"T.md": DOC})
    lines, _ = wd.read_lines(root / "docs" / "T.md")
    spans = wd.block_spans(lines)
    assert set(spans) == {"where", "counters"}
    assert wd.heading_of(lines, *spans["where"]) == "[где]"


def test_append_inserts_inside_block_only():
    root = make_root({"T.md": DOC})
    wd.cmd_append(str(root / "docs" / "T.md"), "where", "Ветка: тест.")
    lines, _ = wd.read_lines(root / "docs" / "T.md")
    i = lines.index("Ветка: тест.")
    assert lines[i + 1] == "<!-- b:counters gen -->"
    assert "Серия: тест." in lines[:i]


def test_replace_replaces_only_body():
    root = make_root({"T.md": DOC})
    src = root / "new_body.md"
    write(src, "Серия: другая.\n")
    wd.cmd_replace(str(root / "docs" / "T.md"), "where", str(src))
    lines, _ = wd.read_lines(root / "docs" / "T.md")
    assert "Серия: другая." in lines
    assert "Последняя пачка: нет." not in lines
    assert "<!-- b:where -->" in lines
    assert "<!-- b:counters gen -->" in lines


def test_new_issue_numbers_and_positions():
    root = make_root({"ISSUES.md": ISSUES_DOC})
    wd.repo_root = lambda: root
    wd.cmd_new_issue("Новая беда")
    text = (root / "docs" / "ISSUES.md").read_text(encoding="utf-8")
    assert "### И-2. Новая беда" in text
    assert text.index("### И-2.") > text.index("## Открытые")
    assert text.index("### И-2.") < text.index("## Решённые")


def test_find_reports_owner_block():
    root = make_root({"T.md": DOC})
    wd.repo_root = lambda: root
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        wd.cmd_find("серия: тест")
    assert "T.md [where]" in buf.getvalue()


def test_counters_rewrites_gen_block():
    root = make_root({"CONTEXT.md": DOC, "TESTING.md": DOC})
    wd.repo_root = lambda: root
    wd.cmd_counters("10", "20", "30", "7")
    lines, _ = wd.read_lines(root / "docs" / "CONTEXT.md")
    spans = wd.block_spans(lines)
    body = lines[spans["counters"][0] + 1:spans["counters"][1]]
    assert len(body) == 1 and body[0].startswith("backend 10 · web 20")
    assert "<!-- b:where -->" in lines


def test_crlf_preserved():
    root = make_root({"T.md": DOC}, eol="\r\n")
    p = root / "docs" / "T.md"
    wd.cmd_append(str(p), "where", "Строка CRLF.")
    assert "Строка CRLF.\r\n".encode("utf-8") in p.read_bytes()


def test_replace_refuses_huge_block():
    body = "\n".join("строка " + str(i) for i in range(150))
    doc = "# T.md — тест\n\n<!-- b:big -->\n## [биг]\n" + body + "\n"
    root = make_root({"T.md": doc})
    src = root / "small.md"
    write(src, "мало\n")
    rc = wd.cmd_replace(str(root / "docs" / "T.md"), "big", str(src))
    assert rc == 1
    lines, _ = wd.read_lines(root / "docs" / "T.md")
    assert "строка 149" in lines

def test_unknown_command_usage():
    assert wd.main([]) == 1
    assert wd.main(["bogus"]) == 1


def test_is_decoration_blockquote_field():
    assert wd.is_decoration("> **Обновлено:** 2026-12-18 · **Блоков:** 3")
    assert not wd.is_decoration("> Канон — PROJECT.md, раздел «Стратегия разработки».")

TESTS = [
    test_block_spans_parses_markers,
    test_append_inserts_inside_block_only,
    test_replace_replaces_only_body,
    test_new_issue_numbers_and_positions,
    test_find_reports_owner_block,
    test_counters_rewrites_gen_block,
    test_crlf_preserved,
    test_unknown_command_usage,
    test_replace_refuses_huge_block,
    test_is_decoration_blockquote_field,
]

if __name__ == "__main__":
    failed = 0
    for t in TESTS:
        try:
            t()
            print("✅ " + t.__name__)
        except Exception as e:
            failed += 1
            print("❌ " + t.__name__ + ": " + repr(e))
    print(("✅ %d passed" % (len(TESTS) - failed)) if not failed else ("❌ %d failed" % failed))
    sys.exit(1 if failed else 0)