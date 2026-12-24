"""Перепроверка авто-тары зазора усиленным гейтом (zones-container-gap)."""
from django.core.management.base import BaseCommand

from apps.ocr.models import OcrTask
from apps.ocr.services.gap_container import gap_container_pass
from apps.ocr.services.mapping import extract_fields
from apps.ocr.views import _dicts_for_mapping, _zone_verdicts


class Command(BaseCommand):
    help = "Прогнать допроход новым гейтом: исправить значение и рамку или удалить авто-зону."

    def handle(self, *args, **options):
        sites, rts, cts, vp = _dicts_for_mapping()
        fixed = removed = 0
        for task in OcrTask.objects.all():
            zones = task.zones or []
            if not any(z.get("type") == "container_number" and z.get("source") == "auto" for z in zones):
                continue
            hit = gap_container_pass(task.image.path, zones)
            raw = dict(task.raw_ocr_data or {})
            if hit:
                extracted = dict(raw.get("extracted") or {})
                extracted["container_number"] = hit["value"]
                task.zones = [
                    {**z, "bbox": hit["bbox"]}
                    if (z.get("type") == "container_number" and z.get("source") == "auto")
                    else z
                    for z in zones
                ]
                fixed += 1
            else:
                task.zones = [
                    z for z in zones
                    if not (z.get("type") == "container_number" and z.get("source") == "auto")
                ]
                extracted = extract_fields(
                    task.zones, raw, sites=sites, research_types=rts,
                    container_types=cts, valid_prefixes=vp,
                )
                removed += 1
            raw["extracted"] = extracted
            raw["zone_verdicts"] = _zone_verdicts(extracted)
            task.raw_ocr_data = raw
            task.save(update_fields=["zones", "raw_ocr_data"])
        self.stdout.write(self.style.SUCCESS(f"Исправлено значений: {fixed}, удалено зон: {removed}"))