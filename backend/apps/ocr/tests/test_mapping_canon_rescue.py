"""Спасение OCR-токенов и канонический дедуп проб (ocr-quality-a, заход 2)."""
from apps.ocr.services.mapping import extract_fields

# Зона пробы и слово внутри неё: в зонном режиме токены идут сырыми.
_ZONE = {"type": "sample", "bbox": [[0, 0], [200, 0], [200, 60], [0, 60]]}
_WORD_BBOX = [[10, 10], [150, 10], [150, 30], [10, 30]]


def _zoned(text: str, prefixes: set) -> dict:
    ocr = {"words": [{"text": text, "bbox": _WORD_BBOX}], "text": ""}
    return extract_fields([_ZONE], ocr, valid_prefixes=prefixes)


def test_зона_б_в_хвосте_становится_6():
    assert "KBS114012116" in _zoned("KBS11401211Б", {"KBS"})["samples"]


def test_зона_з_в_хвосте_становится_3():
    assert "KBS114012139" in _zoned("KBS1140121З9", {"KBS"})["samples"]


def test_зона_пробел_внутри_кода_склеивается():
    assert "KBS114012119" in _zoned("KBS114012 119", {"KBS"})["samples"]


def test_дефисный_дубль_схлопывается_в_одну_пробу():
    ocr = {"words": [], "text": "TST-1234501 TST1234501"}
    result = extract_fields([], ocr, valid_prefixes={"TST"})
    assert len(result["samples"]) == 1


def test_разные_пробы_не_схлопываются():
    ocr = {"words": [], "text": "TST120901 TST120902"}
    result = extract_fields([], ocr, valid_prefixes={"TST"})
    assert len(result["samples"]) == 2


def test_принятый_код_с_дефисом_не_меняется():
    ocr = {"words": [], "text": "TAA-B34076001"}
    assert "TAA-B34076001" in extract_fields([], ocr)["samples"]