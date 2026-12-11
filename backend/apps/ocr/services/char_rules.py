"""Выученные пары «буква→цифра» для хвостов проб (rules-persist, заход 1).

Храним в OcrMemoryEntry с zone_type='sample_char' (решение А):
raw_token=буква, resolved_value=цифра, hit_count=число подтверждений.
Применяем после порога CONFIRM_MIN=2 (защита от единичной опечатки).
Скалярную память (site/Н/З) не трогаем.
"""
import re

from django.utils import timezone

from apps.ocr.models import OcrMemoryEntry

ZONE_CHAR = 'sample_char'
CONFIRM_MIN = 2


def derive_char_pairs(edits):
    """Чистая логика: пары буква→цифра из правок raw→clean той же длины."""
    counts = {}
    for e in edits or []:
        a = re.sub(r'\s+', '', (e.get('original') or '').upper())
        b = re.sub(r'\s+', '', (e.get('clean') or '').upper())
        if not a or len(a) != len(b):
            continue
        for fa, tb in zip(a, b):
            if fa == tb or not fa.isalpha() or not tb.isdigit():
                continue
            key = (fa, tb)
            counts[key] = counts.get(key, 0) + 1
    return [{'from': f, 'to': t, 'count': c} for (f, t), c in counts.items()]


def learn_char_pairs(edits, user=None):
    """Пишет/инкрементит пары в OcrMemoryEntry. Возвращает число пар."""
    n = 0
    for p in derive_char_pairs(edits):
        entry, created = OcrMemoryEntry.objects.get_or_create(
            zone_type=ZONE_CHAR,
            raw_token=p['from'],
            defaults={
                'resolved_value': p['to'],
                'hit_count': p['count'],
                'created_by': user,
            },
        )
        if not created:
            entry.hit_count += p['count']
            entry.resolved_value = p['to']
            entry.last_used_at = timezone.now()
            entry.save(update_fields=['hit_count', 'resolved_value', 'last_used_at'])
        n += 1
    return n


def applied_char_pairs():
    """Пары с hit_count>=CONFIRM_MIN → словарь {буква: цифра}."""
    return {
        e.raw_token: e.resolved_value
        for e in OcrMemoryEntry.objects.filter(
            zone_type=ZONE_CHAR, hit_count__gte=CONFIRM_MIN,
        )
    }