"""Гравитация стопки напольного хранения (floor-stack-gravity).

Тара удаляется/уходит со стопки — стопка уплотняется до уровней 1..N без
дырок (как в жизни: достал из середины — верхнее осело; дырки снизу тоже
лечатся при любом пересчёте).
"""
from apps.storage.models import Container


def collapse_floor_stack(place_id: int | None, above_level: int | None = None) -> int:
    """Уплотнить стопку места place_id до уровней 1..N (порядок сохраняется).

    above_level оставлен для совместимости вызовов (игнорируется: уплотняем
    всю стопку). Возвращает число контейнеров со изменённым уровнем.
    """
    if place_id is None:
        return 0
    moved = 0
    qs = Container.objects.filter(floor_place_id=place_id).order_by("floor_level", "pk")
    for idx, c in enumerate(qs, start=1):
        if c.floor_level != idx:
            c.floor_level = idx
            c.save(update_fields=["floor_level"])
            moved += 1
    return moved
