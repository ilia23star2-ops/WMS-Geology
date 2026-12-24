"""Контракт геометрии зазора, гейта приёма, стабильности, ретраев и рамки зоны."""
from apps.ocr.services.gap_container import (
    combine_reads,
    gap_container_pass,
    gap_rect,
    pick_digit_bbox,
    pick_gap_value,
    stable_read,
)


def _zone(x0, y0, x1, y1):
    return {"type": "sample", "bbox": [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]}


def test_gap_rect_two_columns():
    rect = gap_rect([_zone(100, 200, 300, 900), _zone(500, 200, 700, 900)])
    assert rect == [300, 200, 500, 900]


def test_gap_rect_one_column_none():
    assert gap_rect([_zone(100, 200, 300, 900)]) is None


def test_gap_rect_three_columns_none():
    zones = [_zone(100, 200, 200, 900), _zone(300, 200, 400, 900), _zone(500, 200, 600, 900)]
    assert gap_rect(zones) is None


def test_gap_rect_degenerate_none():
    assert gap_rect([_zone(100, 200, 300, 900), _zone(302, 200, 500, 900)]) is None


def test_pass_without_two_columns_skips_ocr():
    assert gap_container_pass("/nonexistent/photo.jpg", [_zone(100, 200, 300, 900)]) is None


def test_pick_single_digit():
    assert pick_gap_value("3") == "3"


def test_pick_digit_among_year_label():
    assert pick_gap_value("3 2025год") == "3"


def test_pick_year_label_rejected():
    assert pick_gap_value("2025год") is None


def test_pick_bare_year_rejected():
    assert pick_gap_value("2025") is None


def test_pick_empty_none():
    assert pick_gap_value("") is None


def test_combine_same_digit():
    assert combine_reads("3", "3") == "3"


def test_combine_digit_with_year_label():
    assert combine_reads("3 2025год", "3") == "3"


def test_combine_second_year_only():
    assert combine_reads("3", "2025год") is None


def test_combine_mismatch():
    assert combine_reads("2", "3") is None


def test_combine_empty():
    assert combine_reads("", "") is None


def test_pick_digit_bbox_maps_with_origin_and_margin():
    words = [{"text": "3", "bbox": [[10, 20], [30, 20], [30, 40], [10, 40]]}]
    assert pick_digit_bbox(words, "3", (100, 200)) == [
        [104, 214], [136, 214], [136, 246], [104, 246],
    ]


def test_pick_digit_bbox_no_match_none():
    words = [{"text": "2025", "bbox": [[0, 0], [1, 0], [1, 1], [0, 1]]}]
    assert pick_digit_bbox(words, "3", (0, 0)) is None


def test_pick_digit_bbox_empty_none():
    assert pick_digit_bbox([], "3", (0, 0)) is None


def test_stable_read_first_pair_agrees():
    reads = iter(["3", "3"])
    got = stable_read(lambda: {"text": next(reads), "words": []})
    assert got["value"] == "3"


def test_stable_read_retries_until_agree():
    reads = iter(["2", "3", "3", "3"])
    got = stable_read(lambda: {"text": next(reads), "words": []})
    assert got["value"] == "3"


def test_stable_read_exhausts_none():
    reads = iter(["2", "3", "2", "3", "2", "3"])
    assert stable_read(lambda: {"text": next(reads), "words": []}) is None