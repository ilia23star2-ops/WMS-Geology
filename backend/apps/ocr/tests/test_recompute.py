"""Контракт пересчёта extracted (primary-clean): сервис без БД."""
from apps.ocr.services.recompute import build_extracted_raw, extract_for

RAW = {"words": [{"text": "02-НЕЙВ00006 ДА", "confidence": 0.6, "bbox": [[0, 0], [10, 0], [10, 4], [0, 4]]}]}
ZONES = [{"type": "work_order_coded", "bbox": [[0, 0], [10, 0], [10, 4], [0, 4]], "source": "manual"}]


def test_extract_for_strips_adjacent_research_code():
    extracted = extract_for(RAW, ZONES, [], [], [], set())
    assert extracted["work_order_coded"] == "02-НЕЙВ00006"


def test_build_extracted_raw_keeps_keys():
    extracted = {"work_order_coded": "02-НЕЙВ00006"}
    new = build_extracted_raw({"words": []}, extracted, {"sample": {}})
    assert new["extracted"] == extracted
    assert new["zone_verdicts"] == {"sample": {}}
    assert new["words"] == []