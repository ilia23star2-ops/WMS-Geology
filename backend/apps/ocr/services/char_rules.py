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
            resolved_value=p['to'],
            defaults={
                'hit_count': p['count'],
                'created_by': user,
            },
        )
        if not created:
            # Конфликтующие пары — отдельные строки: значение не перезаписываем,
            # иначе одна ошибочная правка отравляет накопленное правило (И-10).
            entry.hit_count += p['count']
            entry.last_used_at = timezone.now()
            entry.save(update_fields=['hit_count', 'last_used_at'])
        n += 1
    return n


def applied_char_pairs():
    """Пары с hit_count>=CONFIRM_MIN → словарь {буква: цифра}.

    Пар с одной буквой может быть несколько (rule-key): наружу отдаём
    ту, что набрала больше подтверждений. Контракт «буква → цифра» сохранён.
    """
    best = {}
    rows = OcrMemoryEntry.objects.filter(
        zone_type=ZONE_CHAR, hit_count__gte=CONFIRM_MIN,
    ).order_by('-hit_count', '-id')
    for e in rows:
        best.setdefault(e.raw_token, e.resolved_value)
    return best

def list_char_rules():
    """Все пары sample_char с метаданными для экрана управления (learned-ui).

    В отличие от applied_char_pairs, отдаёт все пары, включая ниже порога
    и конфликтующие: экрану нужна полная картина, а не только применённые.
    """
    applied = applied_char_pairs()
    rows = OcrMemoryEntry.objects.filter(zone_type=ZONE_CHAR).order_by('-hit_count', '-id')
    return [
        {
            'id': e.id,
            'from': e.raw_token,
            'to': e.resolved_value,
            'hit_count': e.hit_count,
            'applied': applied.get(e.raw_token) == e.resolved_value,
            'created_by': e.created_by.username if e.created_by else None,
            'created_at': e.created_at.isoformat(),
            'last_used_at': e.last_used_at.isoformat() if e.last_used_at else None,
        }
        for e in rows
    ]


def reset_char_rule(rule_id):
    """Обнуляет hit_count пары: правило падает ниже порога и не применяется.

    Откат без миграции (learned-ui, решение А): строка сохраняется,
    история не теряется. Возвращает True, если правило найдено и сброшено.
    """
    return OcrMemoryEntry.objects.filter(
        zone_type=ZONE_CHAR, id=rule_id,
    ).update(hit_count=0) == 1
