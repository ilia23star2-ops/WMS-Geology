"""Доменные операции picking (И-8, решение 1.115).

Перекладывание проб при подготовке рейса: проба остаётся той же (Sample.id),
меняется container_id; исходная тара остаётся ACTIVE с остатком; целевая
попадает в рейс; аудит пишется по обеим тарам.
"""

from django.db import transaction

from apps.samples.models import Sample
from apps.samples.services import sync_sample_status_for_container
from apps.storage.models import Container
from apps.users.services import log_audit

from .models import Shipment, ShipmentContainerItem


class RepackError(Exception):
    """Ошибка перекладывания: сообщение оператору и HTTP-код."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def repack_samples(shipment, from_container_id, to_container_id, sample_ids, user):
    """Переносит выбранные пробы в целевую тару и добавляет её в рейс.

    Возвращает `moved_count`, `to_container_id`, `added_to_shipment`.
    Статусы прибывших проб приводятся к статусу целевой тары; исходная тара
    и оставшиеся в ней пробы не трогаются (1.115, п.3.2).
    """
    if shipment.direction != Shipment.DIRECTION_OUTBOUND:
        raise RepackError("Только для OUTBOUND.")
    if shipment.status not in (Shipment.STATUS_DRAFT, Shipment.STATUS_ASSEMBLED):
        raise RepackError("Перекладывать пробы можно только в DRAFT или ASSEMBLED.")
    if not from_container_id or not to_container_id:
        raise RepackError("Поля `from_container_id` и `to_container_id` обязательны.")
    if not sample_ids:
        raise RepackError("Поле `sample_ids` обязательно: выберите хотя бы одну пробу.")
    if from_container_id == to_container_id:
        raise RepackError("Исходная и целевая тара должны различаться.")

    try:
        source = Container.objects.get(pk=from_container_id)
        target = Container.objects.get(pk=to_container_id)
    except Container.DoesNotExist:
        raise RepackError("Тара не найдена.", status_code=404)

    samples = list(Sample.objects.filter(pk__in=sample_ids))
    found = {s.pk for s in samples}
    missing = [i for i in sample_ids if i not in found]
    if missing:
        raise RepackError(f"Пробы не найдены: {sorted(missing)}", status_code=404)

    foreign = sorted(s.pk for s in samples if s.container_id != source.pk)
    if foreign:
        raise RepackError(f"Пробы не в исходной таре: {foreign}")

    moving_types = {s.research_type_id for s in samples}
    target_types = set(
        Sample.objects.filter(container=target).values_list("research_type_id", flat=True)
    )
    if len(target_types | moving_types) > 1:
        raise RepackError("Одна тара = один тип исследования: типы проб не совпадают.")

    moved_ids = [s.pk for s in samples]
    with transaction.atomic():
        Sample.objects.filter(pk__in=moved_ids).update(container=target)
        log_audit(
            user, "repack_samples", "Container", source.pk,
            old_value={"sample_ids": moved_ids},
            new_value={"moved_to": target.pk},
        )
        log_audit(
            user, "repack_samples", "Container", target.pk,
            old_value={"moved_from": source.pk},
            new_value={"sample_ids": moved_ids},
        )
        sync_sample_status_for_container(target)
        _, added = ShipmentContainerItem.objects.get_or_create(
            shipment=shipment, container=target,
        )

    return {
        "moved_count": len(moved_ids),
        "to_container_id": target.pk,
        "added_to_shipment": added,
    }