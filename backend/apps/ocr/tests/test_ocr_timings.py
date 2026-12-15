"""П1 ocr-speed-baseline: агрегация таймингов (чистая логика)."""

from apps.ocr.services.ocr_timings import build_timings, format_timings


def test_build_timings_rounds_to_ms():
    t = build_timings([('preprocess', 0.1234), ('reader_init', 1.5)])
    assert t == {'preprocess_ms': 123, 'reader_init_ms': 1500, 'total_ms': 1623}


def test_build_timings_empty():
    assert build_timings([]) == {'total_ms': 0}


def test_build_timings_clamps_negative():
    t = build_timings([('readtext', -0.5)])
    assert t['readtext_ms'] == 0
    assert t['total_ms'] == 0


def test_format_timings():
    s = format_timings({'preprocess_ms': 12, 'total_ms': 34})
    assert s == 'preprocess_ms=12 total_ms=34'