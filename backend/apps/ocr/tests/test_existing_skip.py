"""3.x-migration: скип существующих номеров при approve (помощник)."""

from apps.ocr.services.existing_skip import split_groups_skipping_existing


def _group(frm, to, prefix="KBS", middle="114012"):
    return {
        "prefix": prefix,
        "middle": middle,
        "sequence_from": frm,
        "sequence_to": to,
        "sequence_digits": 3,
        "status": "NORMAL",
    }


def test_no_existing_keeps_groups():
    groups, skipped = split_groups_skipping_existing([_group(119, 121)], [])
    assert skipped == 0
    assert groups == [_group(119, 121)]


def test_middle_existing_splits_run():
    groups, skipped = split_groups_skipping_existing(
        [_group(119, 121)], ["KBS114012120"]
    )
    assert skipped == 1
    assert [(g["sequence_from"], g["sequence_to"]) for g in groups] == [
        (119, 119),
        (121, 121),
    ]


def test_all_existing_drops_group():
    groups, skipped = split_groups_skipping_existing(
        [_group(119, 120)], ["KBS114012119", "KBS114012120"]
    )
    assert skipped == 2
    assert groups == []


def test_existing_case_insensitive():
    groups, skipped = split_groups_skipping_existing([_group(119, 119)], ["kbs114012119"])
    assert skipped == 1
    assert groups == []