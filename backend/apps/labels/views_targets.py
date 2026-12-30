"""
print-batch-topology: actions целей топологии для PrintBatchViewSet.

Вынесено из views.py, чтобы не растить файл за порог 500 строк.
Mixin подключается к PrintBatchViewSet; get_object / get_queryset /
_refresh_totals приходят из ViewSet.
"""

from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import PrintBatch, PrintBatchItem
from .serializers import AddTargetsSerializer, PrintBatchSerializer
from .services.print_batch_service import add_topology_targets


class PrintBatchTargetsMixin:
    """add-targets / remove-target для партии печати."""

    @action(detail=True, methods=["post"], url_path="add-targets")
    def add_targets(self, request, pk=None):
        """
        Добавляет цели топологии. Только DRAFT.

        Стеллажи (rack_ids) раскрываются во все активные ячейки.
        Идемпотентно: уже добавленные цели пропускаются; в ответе
        поверх сериализованной партии — added / skipped.
        """
        batch = self.get_object()
        if batch.status != PrintBatch.STATUS_DRAFT:
            return Response(
                {"error": "Добавлять цели можно только в черновик."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ser = AddTargetsSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        result = add_topology_targets(batch, ser.validated_data)

        batch = self.get_queryset().get(pk=batch.pk)
        data = PrintBatchSerializer(batch, context={"request": request}).data
        data["added"] = result["added"]
        data["skipped"] = result["skipped"]
        return Response(data)

    @action(detail=True, methods=["post"], url_path="remove-target")
    def remove_target(self, request, pk=None):
        """Убирает элемент партии по item_id (любая цель). Только DRAFT."""
        batch = self.get_object()
        if batch.status != PrintBatch.STATUS_DRAFT:
            return Response(
                {"error": "Убирать элементы можно только из черновика."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item_id = request.data.get("item_id")
        if not item_id:
            return Response(
                {"error": "Поле item_id обязательно."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted, _ = (
            PrintBatchItem.objects.filter(batch=batch, pk=item_id).delete()
        )
        if not deleted:
            return Response(
                {"error": "Элемент не найден в партии."},
                status=status.HTTP_404_NOT_FOUND,
            )

        self._refresh_totals(batch)
        batch = self.get_queryset().get(pk=batch.pk)
        return Response(
            PrintBatchSerializer(batch, context={"request": request}).data,
        )