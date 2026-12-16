# Module: views_zone_reread.py
# Version: 1.1.0
# Description: Точечное перечтение зоны OCR (П4 zone-reread):
# кроп зоны Pillow + ocr_runner (тёплый демон) + разбор значения по типу.
# Зоны хранятся JSON-массивом в OcrTask.zones: [{type, bbox, source}, ...].

import logging

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import OcrTask
from .services.zone_reread import reread_zone

logger = logging.getLogger(__name__)


def reread_zone_for_task(task_id: int, zone_index: int) -> dict:
    """Перечитать зону задачи по индексу в OcrTask.zones. Текст + разобранное значение."""
    task = OcrTask.objects.get(pk=task_id)
    zones = task.zones or []
    zone = zones[zone_index]
    zone_type = zone.get("type", "")
    result = reread_zone(task.image.path, zone.get("bbox") or [], zone_type)
    result["zone_type"] = zone_type
    return result


class OcrZoneRereadView(APIView):
    """POST /ocr/tasks/{id}/reread-zone/ с телом {zone_index} — перечтение одной зоны."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        zone_index = request.data.get("zone_index")
        if not isinstance(zone_index, int) or zone_index < 0:
            return Response({"error": "Нужен zone_index (целое >= 0)."}, status=400)
        try:
            result = reread_zone_for_task(pk, zone_index)
        except OcrTask.DoesNotExist:
            return Response({"error": "Задача не найдена."}, status=404)
        except IndexError:
            return Response({"error": "Зона с таким индексом не найдена."}, status=404)
        except Exception as exc:  # ошибка кропа/OCR уходит клиенту текстом
            logger.exception("Перечтение зоны упало")
            return Response({"error": str(exc)}, status=422)
        return Response(result)