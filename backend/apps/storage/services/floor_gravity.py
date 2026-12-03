"""Гравитация стопки напольного хранения (floor-stack-gravity).

Место в стопке держит только ACTIVE-тара: «в пути»/утилизированная физически
снята и уровень не занимает. При пересчёте не-ACTIVE снимается с места,
ACTIVE уплотняются до уровней 1..N без дырок.
"""
from apps.storage.models import Container


def collapse_floor_stack(place_id: int | None, above_level: int | None = None) -> int:
    """Уплотнить ACTIVE-тару места place_id до 1..N; не-ACTIVE снять с места.

    above_level оставлен для совместимости вызовов (игнорируется).
    Возвращает число ACTIVE-контейнеров со изменённым уровнем.
    """
    if place_id is None:
        return 0
    qs = Container.objects.filter(floor_place_id=place_id)
    qs.exclude(status=Container.STATUS_ACTIVE).update(floor_place=None, floor_level=None)
    moved = 0
    active = qs.filter(status=Container.STATUS_ACTIVE).order_by("floor_level", "pk")
    for idx, c in enumerate(active, start=1):
        if c.floor_level != idx:
            c.floor_level = idx
            c.save(update_fields=["floor_level"])
            moved += 1
    return moved
