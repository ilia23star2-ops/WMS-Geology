"""Тесты выученных пар «буква→цифра» (rules-persist, заход 1)."""
import pytest
from django.contrib.auth import get_user_model

from apps.ocr.models import OcrMemoryEntry
from apps.ocr.services.char_rules import (
    applied_char_pairs,
    derive_char_pairs,
    learn_char_pairs,
)


@pytest.fixture
def user(db):
    return get_user_model().objects.create_user(username='chr', password='p')


def test_derive_same_length_letter_to_digit():
    pairs = derive_char_pairs([{'original': 'KBS1140121S9', 'clean': 'KBS114012159'}])
    assert pairs == [{'from': 'S', 'to': '5', 'count': 1}]


def test_derive_skips_length_mismatch_and_non_digit():
    assert derive_char_pairs([{'original': 'KBS1', 'clean': 'KBS12'}]) == []
    assert derive_char_pairs([{'original': 'KBSX', 'clean': 'KBSY'}]) == []


def test_derive_counts_repeats():
    edits = [
        {'original': 'KBS1S9', 'clean': 'KBS159'},
        {'original': 'KBS2S8', 'clean': 'KBS258'},
    ]
    assert derive_char_pairs(edits) == [{'from': 'S', 'to': '5', 'count': 2}]


@pytest.mark.django_db
def test_learn_creates_then_increments(user):
    assert learn_char_pairs([{'original': 'KBS1S9', 'clean': 'KBS159'}], user) == 1
    entry = OcrMemoryEntry.objects.get(zone_type='sample_char', raw_token='S')
    assert entry.resolved_value == '5'
    assert entry.hit_count == 1
    learn_char_pairs([{'original': 'KBS2S8', 'clean': 'KBS258'}], user)
    entry.refresh_from_db()
    assert entry.hit_count == 2


@pytest.mark.django_db
def test_applied_threshold_two(user):
    learn_char_pairs([{'original': 'KBS1S9', 'clean': 'KBS159'}], user)
    assert applied_char_pairs() == {}
    learn_char_pairs([{'original': 'KBS2S8', 'clean': 'KBS258'}], user)
    assert applied_char_pairs() == {'S': '5'}


@pytest.mark.django_db
def test_scalar_memory_untouched(user):
    learn_char_pairs([{'original': 'KBS1S9', 'clean': 'KBS159'}], user)
    assert OcrMemoryEntry.objects.filter(zone_type='site').count() == 0

@pytest.mark.django_db
def test_sample_char_choice_valid(user):
    learn_char_pairs([{'original': 'KBS1S9', 'clean': 'KBS159'}], user)
    entry = OcrMemoryEntry.objects.get(zone_type='sample_char')
    entry.full_clean()

@pytest.mark.django_db
def test_learn_conflict_creates_separate_rows(user):
    # rule-key (И-10): конфликтующая пара не перезаписывает накопленную.
    learn_char_pairs([{'original': 'KBS1O9', 'clean': 'KBS109'}], user)
    learn_char_pairs([{'original': 'KBS1O9', 'clean': 'KBS109'}], user)
    learn_char_pairs([{'original': 'KBS1O9', 'clean': 'KBS199'}], user)
    assert OcrMemoryEntry.objects.filter(zone_type='sample_char', raw_token='O').count() == 2
    strong = OcrMemoryEntry.objects.get(zone_type='sample_char', raw_token='O', resolved_value='0')
    assert strong.hit_count == 2
    weak = OcrMemoryEntry.objects.get(zone_type='sample_char', raw_token='O', resolved_value='9')
    assert weak.hit_count == 1


@pytest.mark.django_db
def test_applied_picks_strongest_on_conflict(user):
    # rule-key (И-10): наружу отдаём пару с большим hit_count; слабая не отравляет.
    for _ in range(5):
        learn_char_pairs([{'original': 'KBS1O9', 'clean': 'KBS109'}], user)
    for _ in range(3):
        learn_char_pairs([{'original': 'KBS1O9', 'clean': 'KBS199'}], user)
    assert applied_char_pairs() == {'O': '0'}
