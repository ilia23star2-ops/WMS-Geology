"""Тесты чистых хелперов перечтения зоны (П4 zone-reread + hints)."""

import pytest

from apps.ocr.services.zone_reread import (
    mean_confidence,
    options_for_zone,
    parse_zone_value,
    zone_crop_box,
)


def test_fraction_two_of_three():
    assert parse_zone_value("container_number", "2/3") == "2"


def test_fraction_reversed_order():
    assert parse_zone_value("container_number", "3/2") == "2"


def test_numero_artifact_stripped():
    assert parse_zone_value("container_number", "№3") == "3"


def test_lone_digit_with_latin_n():
    assert parse_zone_value("container_number", "N 3") == "3"


def test_ambiguous_digits_not_parsed():
    assert parse_zone_value("container_number", "3 4") == ""


def test_crop_box_valid():
    pts = [[100, 200], [300, 200], [300, 400], [100, 400]]
    assert zone_crop_box(pts, 1000, 800) == (100, 200, 300, 400)


def test_crop_box_clamped_to_photo():
    pts = [[-50, -10], [1200, 900]]
    assert zone_crop_box(pts, 1000, 800) == (0, 0, 1000, 800)


def test_crop_box_empty_zone_raises():
    with pytest.raises(ValueError):
        zone_crop_box([[10, 10], [10, 10]], 1000, 800)


def test_mean_confidence_average():
    words = [{"confidence": 0.8}, {"confidence": 0.6}]
    assert mean_confidence(words) == pytest.approx(0.7)


def test_mean_confidence_empty():
    assert mean_confidence([]) == 0.0


def test_options_for_container_digits_allowlist():
    opts = options_for_zone("container_number")
    assert opts["allowlist"] == "0123456789/"
    assert opts["mag_ratio"] == 2.0
    assert "paragraph" not in opts
    assert opts["preprocess"] is False


def test_options_for_other_zones_none():
    assert options_for_zone("sample") is None
    assert options_for_zone("research_type") is None