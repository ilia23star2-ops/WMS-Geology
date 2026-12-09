"""Поиск токенов с OCR-двойниками и склейка разрывов (ocr-quality-a, заход 3)."""
from apps.ocr.services.mapping import extract_fields

_ZONE = {"type": "sample", "bbox": [[0, 0], [400, 0], [400, 60], [0, 60]]}


def _word(text, x0, x1):
    return {"text": text, "bbox": [[x0, 10], [x1, 10], [x1, 30], [x0, 30]]}


def test_fallback_находит_токен_с_б():
    ocr = {"words": [], "text": "KBS11401211Б"}
    assert "KBS114012116" in extract_fields([], ocr, valid_prefixes={"KBS"})["samples"]


def test_fallback_находит_токен_с_з():
    ocr = {"words": [], "text": "KBS1140121З9"}
    assert "KBS114012139" in extract_fields([], ocr, valid_prefixes={"KBS"})["samples"]


def test_зона_склеивает_разорванный_код():
    ocr = {"words": [_word("KBS114012", 10, 150), _word("119", 158, 190)], "text": ""}
    result = extract_fields([_ZONE], ocr, valid_prefixes={"KBS"})
    assert "KBS114012119" in result["samples"]


def test_зона_сохраняет_целые_токены():
    ocr = {"words": [_word("KBS114012119", 10, 190)], "text": ""}
    result = extract_fields([_ZONE], ocr, valid_prefixes={"KBS"})
    assert "KBS114012119" in result["samples"]