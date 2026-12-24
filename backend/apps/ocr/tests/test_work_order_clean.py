"""Контракт чистки кода Н/З при перечите зоны (canon-gaps)."""
from apps.ocr.services.zone_reread import _clean_work_order


def test_label_and_lookalikes():
    assert _clean_work_order("Н-з N: 02-КОПТООО98") == "02-КОПТ00098"


def test_trailing_research_code_dropped():
    assert _clean_work_order("02-НЕЙВ00006 ДА") == "02-НЕЙВ00006"


def test_clean_unchanged():
    assert _clean_work_order("02-НЕЙВ00006") == "02-НЕЙВ00006"


def test_no_code_fallback():
    assert _clean_work_order("мусор") == "МУСОР"