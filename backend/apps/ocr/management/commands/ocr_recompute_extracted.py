"""Одноразовый бэкфилл: пересчёт extracted для задач с разметкой (primary-clean)."""
from django.core.management.base import BaseCommand

from apps.ocr.models import OcrTask
from apps.ocr.services.recompute import build_extracted_raw, extract_for
from apps.ocr.views import _dicts_for_mapping, _zone_verdicts


class Command(BaseCommand):
    help = "Пересчитать extracted/verdicts по исправленному парсеру для всех задач с зонами."

    def handle(self, *args, **options):
        sites, rts, cts, vp = _dicts_for_mapping()
        tasks = [t for t in OcrTask.objects.all() if t.zones]
        for t in tasks:
            extracted = extract_for(t.raw_ocr_data or {}, t.zones, sites, rts, cts, vp)
            t.raw_ocr_data = build_extracted_raw(t.raw_ocr_data or {}, extracted, _zone_verdicts(extracted))
            t.save(update_fields=["raw_ocr_data"])
        self.stdout.write(self.style.SUCCESS(f"Пересчитано задач: {len(tasks)}"))