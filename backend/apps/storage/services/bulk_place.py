"""
Сервис размещения тар в ячейку или на пол (3.x-offline-sync-b-4).

Перенесено из `ContainerViewSet.bulk_place`, чтобы вызывать
и из API (view), и из `offline_import` (mobile).

Поведение 1:1 с view до выноса:
- 400 — валидация (пустой container_ids, нет cell_id/floor_room_id);
- 404 — не найдено (тары / ячейка / комната);
- успех — аудит PLACE на каждую тару, sync_sample_status.

cell-manual-floor: floor_place_id — напольная стопка (зона/ряд/место).
Уровень = max занятый + 1; комната берётся из стопки. Параметр
опциональный: старые вызовы (view, offline_import) его не шлют —
поведение не меняется.
"""

from django.db import transaction
from django.db.models import Max

from apps.samples.services import sync_sample_status_for_container
from apps.users.services import log_audit

from ..models import Cell, Container, FloorPlace, Pallet, Room
from .floor_gravity import collapse_floor_stack
from .snapshot import container_snapshot


def bulk_place_containers(
    *,
    container_ids: list[int],
    cell_id: int | None = None,
    floor_room_id: int | None = None,
    floor_place_id: int | None = None,
    user=None,
) -> tuple[dict | None, dict | None]:
    """
    Разместить тары в ячейку (через поддон), на пол в комнате
    или в напольную стопку.

    :returns: `(result, error)`.
      - при успехе: `({"message": "...", "moved": N}, None)`.
      - при ошибке: `(None, {"error": "...", "status": 400 или 404})`.
    """
    if not container_ids:
        return None, {"error": "Укажите container_ids.", "status": 400}
    if not cell_id and not floor_room_id and not floor_place_id:
        return None, {
            "error": "Укажите cell_id или floor_room_id.",
            "status": 400,
        }
    if cell_id and floor_place_id:
        return None, {
            "error": "Укажите только одно: cell_id или floor_place_id.",
            "status": 400,
        }

    containers = Container.objects.filter(pk__in=container_ids)
    if not containers.exists():
        return None, {"error": "Тары не найдены.", "status": 404}

    target_pallet = None
    target_cell = None
    target_room = None
    target_place = None
    msg = ""

    if cell_id:
        target_cell = Cell.objects.filter(pk=cell_id, is_active=True).first()
        if not target_cell:
            return None, {
                "error": "Ячейка не найдена или неактивна.",
                "status": 404,
            }
        target_pallet, _ = Pallet.objects.get_or_create(
            cell=target_cell,
            defaults={"status": Pallet.STATUS_ACTIVE},
        )
        msg = (
            f"Успешно размещено в ячейку {target_cell.full_address}: "
            f"{len(containers)} тар."
        )
    elif floor_place_id:
        target_place = (
            FloorPlace.objects.select_related("row__zone__room")
            .filter(pk=floor_place_id).first()
        )
        if not target_place:
            return None, {"error": "Место на полу не найдено.", "status": 404}
        target_room = target_place.row.zone.room
        msg = (
            f"Успешно размещено в стопку {target_place}: "
            f"{len(containers)} тар."
        )
    else:
        target_room = Room.objects.filter(pk=floor_room_id).first()
        if not target_room:
            return None, {"error": "Комната не найдена.", "status": 404}
        msg = (
            f"Успешно размещено на пол в комнате "
            f"{target_room.name}: {len(containers)} тар."
        )

    moved = 0
    audit_user = user if (user and user.is_authenticated) else None
    next_level = 0
    if target_place:
        next_level = (
            Container.objects.filter(floor_place=target_place)
            .aggregate(m=Max("floor_level"))["m"] or 0
        )

    with transaction.atomic():
        for c in containers:
            old_value = container_snapshot(c)
            old_place = c.floor_place_id
            old_level = c.floor_level
            if target_cell:
                c.pallet = target_pallet
                c.floor_room = None
            else:
                c.pallet = None
                c.floor_room = target_room

            if target_place:
                next_level += 1
                c.floor_place = target_place
                c.floor_level = next_level
            else:
                c.floor_place = None
                c.floor_level = None
            c.status = Container.STATUS_ACTIVE
            c.save(update_fields=["pallet", "floor_room", "status", "floor_place", "floor_level"])
            collapse_floor_stack(old_place, old_level)
            sync_sample_status_for_container(c)
            log_audit(
                user=audit_user,
                action="PLACE",
                entity_type="Container",
                entity_id=c.pk,
                old_value=old_value,
                new_value=container_snapshot(c),
            )
            moved += 1

    return {"message": msg, "moved": moved}, None