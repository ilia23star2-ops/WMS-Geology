"""Одноразовый бэкфилл: допроход зазора колонок для задач без тары (zones-container-gap)."""
from django.core.management.base import BaseCommand

from apps.ocr.models import OcrTask
from apps.ocr.services.gap_container import gap_container_pass
from apps.ocr.views import _zone_verdicts


class Command(BaseCommand):
    help = "Дописать зону и значение тары допроходом зазора тем задачам, где она не найдена."

    def handle(self, *args, **options):
        added = 0
        for task in OcrTask.objects.all():
            raw = task.raw_ocr_data or {}
            extracted = raw.get("extracted") or {}
            if extracted.get("container_number"):
                continue
            if not any(z.get("type") == "sample" for z in (task.zones or [])):
                continue
            hit = gap_container_pass(task.image.path, task.zones)
            if not hit:
                continue
            task.zones = (task.zones or []) + [{
                "type": "container_number",
                "bbox": hit["bbox"],
                "source": "auto",
            }]
            extracted = dict(extracted)
            extracted["container_number"] = hit["value"]
            raw = dict(raw)
            raw["extracted"] = extracted
            raw["zone_verdicts"] = _zone_verdicts(extracted)
            task.raw_ocr_data = raw
            task.save(update_fields=["zones", "raw_ocr_data"])
            added += 1
        self.stdout.write(self.style.SUCCESS(f"Задач с добавленной тарой: {added}"))