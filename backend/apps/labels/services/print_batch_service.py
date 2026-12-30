"""
Сервисы приложения labels для партий печати.
"""

from datetime import datetime

from django.db import transaction
from django.db.models import Max

from apps.labels.models import PrintBatch, PrintBatchItem


def generate_batch_number() -> str:
    """
    Генерирует следующий номер партии печати.

    Формат: ПЕЧ-YYYY-NNN.
      - YYYY — текущий год (4 цифры);
      - NNN — порядковый номер в году (3 цифры, ведущие нули).

    Ищет последнюю партию текущего года и инкрементирует.
    Если в этом году партий ещё не было — начинает с 001.
    """
    year = datetime.now().year
    prefix = f"ПЕЧ-{year}-"

    last = (
        PrintBatch.objects
        .filter(batch_number__startswith=prefix)
        .order_by("-batch_number")
        .values_list("batch_number", flat=True)
        .first()
    )

    if last:
        try:
            n = int(last[len(prefix):])
        except ValueError:
            n = 0
    else:
        n = 0

    return f"{prefix}{n + 1:03d}"


def add_topology_targets(batch, targets: dict) -> dict:
    """
    print-batch-topology: идемпотентное добавление целей топологии.

    `targets` — validated_data AddTargetsSerializer (cell_ids уже
    включает раскрытие стеллажей и дедуп). Цели, уже присутствующие
    в партии, пропускаются. Пересчитывает total_items.

    :returns: {"added": N, "skipped": M}.
    """
    pairs = []
    for field, key in (
        ("cell", "cell_ids"),
        ("section", "section_ids"),
        ("zone", "zone_ids"),
        ("zone_row", "zone_row_ids"),
    ):
        pairs.extend((field, obj_id) for obj_id in targets.get(key) or [])

    added = 0
    skipped = 0
    max_pos = (
        PrintBatchItem.objects
        .filter(batch=batch)
        .aggregate(m=Max("position"))["m"]
    ) or 0

    with transaction.atomic():
        for field, obj_id in pairs:
            exists = PrintBatchItem.objects.filter(
                batch=batch, **{f"{field}_id": obj_id},
            ).exists()
            if exists:
                skipped += 1
                continue
            max_pos += 1
            PrintBatchItem.objects.create(
                batch=batch, position=max_pos, **{f"{field}_id": obj_id},
            )
            added += 1
        batch.total_items = PrintBatchItem.objects.filter(batch=batch).count()
        batch.save(update_fields=["total_items", "updated_at"])

    return {"added": added, "skipped": skipped}