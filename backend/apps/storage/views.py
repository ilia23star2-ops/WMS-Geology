"""
ViewSets приложения storage.
"""

from django.db import transaction
from django.db.models import Prefetch, ProtectedError, Q
from django.http import FileResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.labels.models import PrintBatchItem
from apps.labels.services import render_container_label
from apps.samples.models import Sample
from apps.samples.services import sync_sample_status_for_container
from apps.users.models import AuditLog
from apps.users.permissions import IsManagerOrAdmin, IsWorkerOrHigher, IsWorkerOrLabWorkerOrHigher
from apps.users.serializers import AuditLogSerializer
from apps.users.services import log_audit

from .catalogs import ContainerComment
from .filters import apply_updated_since
from .models import (
    Cell,
    Container,
    ContainerType,
    Pallet,
    Rack,
    Room,
    Section,
    Tier,
    Zone,
    ZoneRow,
    FloorPlace,
)
from .serializers import (
    ZoneSerializer,
    ZoneRowSerializer,
    FloorPlaceSerializer,
    BulkCreateSerializer,
    CellSerializer,
    ContainerCommentSerializer,
    ContainerSerializer,
    ContainerTypeSerializer,
    CreateInCellSerializer,
    FillSamplesSerializer,
    PalletSerializer,
    RackSerializer,
    RoomSerializer,
    SectionSerializer,
    TierSerializer,
)
from .services import bulk_create_containers, fill_container_with_samples
from .services.bulk_place import bulk_place_containers
from .services.floor_gravity import collapse_floor_stack
from .services.qr_topology import render_topology_qr_pdf
from .services.snapshot import container_snapshot as _container_snapshot


def _section_address(section: Section) -> str:
    """Адрес секции: Комната / Стеллаж / Секция."""
    return (
        f"{section.rack.room.name} / {section.rack.code} / {section.code}"
    )


def _handle_protected_error(exc: ProtectedError) -> Response:
    return Response(
        {
            "error": (
                "Нельзя удалить: на объекты ссылаются "
                f"связанные записи ({len(exc.protected_objects)})."
            ),
        },
        status=status.HTTP_409_CONFLICT,
    )


class ContainerCommentViewSet(viewsets.ModelViewSet):
    """CRUD для шаблонов комментариев. Фильтр: ?is_active="""

    serializer_class = ContainerCommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ContainerComment.objects.all()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() in ("1", "true", "yes"))
        return qs


class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        if force:
            try:
                with transaction.atomic():
                    containers = Container.objects.filter(
                        Q(pallet__cell__tier__section__rack__room=instance) |
                        Q(floor_room=instance)
                    )
                    Sample.objects.filter(container__in=containers).delete()
                    containers.delete()
                    Pallet.objects.filter(
                        Q(cell__tier__section__rack__room=instance) |
                        Q(floor_room=instance)
                    ).delete()
                    instance.delete()
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        else:
            try:
                self.perform_destroy(instance)
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)


class RackViewSet(viewsets.ModelViewSet):
    serializer_class = RackSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Rack.objects.select_related("room").all()
        room_id = self.request.query_params.get("room_id")
        if room_id:
            qs = qs.filter(room_id=room_id)
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        if force:
            try:
                with transaction.atomic():
                    containers = Container.objects.filter(
                        pallet__cell__tier__section__rack=instance
                    )
                    Sample.objects.filter(container__in=containers).delete()
                    containers.delete()
                    Pallet.objects.filter(cell__tier__section__rack=instance).delete()
                    instance.delete()
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        else:
            try:
                self.perform_destroy(instance)
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)


class SectionViewSet(viewsets.ModelViewSet):
    serializer_class = SectionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Section.objects.select_related("rack__room").all()
        rack_id = self.request.query_params.get("rack_id")
        if rack_id:
            qs = qs.filter(rack_id=rack_id)
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        if force:
            try:
                with transaction.atomic():
                    containers = Container.objects.filter(
                        pallet__cell__tier__section=instance
                    )
                    Sample.objects.filter(container__in=containers).delete()
                    containers.delete()
                    Pallet.objects.filter(cell__tier__section=instance).delete()
                    instance.delete()
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        else:
            try:
                self.perform_destroy(instance)
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"], url_path="qr.pdf")
    def qr_pdf(self, request, pk=None):
        section = self.get_object()
        buf = render_topology_qr_pdf([
            {
                "type": "SECTION",
                "id": section.pk,
                "address": _section_address(section),
            },
        ])
        return FileResponse(
            buf,
            as_attachment=False,
            filename=f"qr-section-{section.pk}.pdf",
            content_type="application/pdf",
        )

    @action(detail=False, methods=["post"], url_path="qr-batch")
    def qr_batch(self, request):
        items = request.data.get("items")
        if not isinstance(items, list) or not items:
            return Response(
                {"error": "Поле `items` обязательно и не пусто."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        resolved = []
        for idx, item in enumerate(items):
            t = (item.get("type") or "").upper()
            i = item.get("id")
            if t == "SECTION":
                obj = Section.objects.select_related(
                    "rack__room",
                ).filter(pk=i).first()
                if obj is None:
                    return Response(
                        {"error": f"Секция #{i} не найдена (item #{idx})."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                resolved.append({
                    "type": "SECTION",
                    "id": obj.pk,
                    "address": _section_address(obj),
                })
            elif t == "CELL":
                obj = Cell.objects.filter(pk=i).first()
                if obj is None:
                    return Response(
                        {"error": f"Ячейка #{i} не найдена (item #{idx})."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                resolved.append({
                    "type": "CELL",
                    "id": obj.pk,
                    "address": obj.full_address,
                })
            else:
                return Response(
                    {
                        "error": (
                            f"Неизвестный `type` «{t}» (item #{idx}). "
                            "Допустимые: SECTION, CELL."
                        ),
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        buf = render_topology_qr_pdf(resolved)
        return FileResponse(
            buf,
            as_attachment=False,
            filename="qr-topology-batch.pdf",
            content_type="application/pdf",
        )


class TierViewSet(viewsets.ModelViewSet):
    serializer_class = TierSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Tier.objects.select_related("section").all()
        section_id = self.request.query_params.get("section_id")
        if section_id:
            qs = qs.filter(section_id=section_id)
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        if force:
            try:
                with transaction.atomic():
                    containers = Container.objects.filter(
                        pallet__cell__tier=instance
                    )
                    Sample.objects.filter(container__in=containers).delete()
                    containers.delete()
                    Pallet.objects.filter(cell__tier=instance).delete()
                    instance.delete()
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        else:
            try:
                self.perform_destroy(instance)
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)


class CellViewSet(viewsets.ModelViewSet):
    serializer_class = CellSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # ТД-37: Оптимизация N+1. 
        # Подтягиваем pallet и контейнеры на поддоне одним запросом.
        qs = Cell.objects.select_related("tier", "pallet").prefetch_related(
            "pallet__containers"
        ).all()
        
        tier_id = self.request.query_params.get("tier_id")
        if tier_id:
            qs = qs.filter(tier_id=tier_id)
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() in ("1", "true", "yes"))
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        if force:
            try:
                with transaction.atomic():
                    containers = Container.objects.filter(pallet__cell=instance)
                    Sample.objects.filter(container__in=containers).delete()
                    containers.delete()
                    Pallet.objects.filter(cell=instance).delete()
                    instance.delete()
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        else:
            try:
                self.perform_destroy(instance)
            except ProtectedError as exc:
                return _handle_protected_error(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"], url_path="qr.pdf")
    def qr_pdf(self, request, pk=None):
        cell = self.get_object()
        buf = render_topology_qr_pdf([
            {
                "type": "CELL",
                "id": cell.pk,
                "address": cell.full_address,
            },
        ])
        return FileResponse(
            buf,
            as_attachment=False,
            filename=f"qr-cell-{cell.pk}.pdf",
            content_type="application/pdf",
        )


class PalletViewSet(viewsets.ModelViewSet):
    serializer_class = PalletSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Pallet.objects.select_related("cell", "floor_room").all()
        p = self.request.query_params
        if p.get("cell_id"):
            qs = qs.filter(cell_id=p["cell_id"])
        if p.get("floor_room_id"):
            qs = qs.filter(floor_room_id=p["floor_room_id"])
        if p.get("status"):
            qs = qs.filter(status=p["status"])
        return qs


class ContainerTypeViewSet(viewsets.ModelViewSet):
    serializer_class = ContainerTypeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ContainerType.objects.select_related("laboratory").all()
        p = self.request.query_params

        laboratory_id = p.get("laboratory_id")
        if laboratory_id:
            qs = qs.filter(
                Q(laboratory__isnull=True) | Q(laboratory_id=laboratory_id)
            )

        laboratory_isnull = p.get("laboratory_isnull")
        if laboratory_isnull is not None:
            if laboratory_isnull.lower() in ("1", "true", "yes"):
                qs = qs.filter(laboratory__isnull=True)
            else:
                qs = qs.filter(laboratory__isnull=False)

        is_core = p.get("is_core")
        if is_core is not None:
            qs = qs.filter(is_core=is_core.lower() in ("1", "true", "yes"))

        return qs


class ContainerViewSet(viewsets.ModelViewSet):
    serializer_class = ContainerSerializer

    def get_permissions(self):
        # RBAC: Кладовщик и выше могут создавать и редактировать.
        # Лабораториям доступно только чтение.
        if self.action in ("list", "retrieve", "history"):
            permission_classes = [IsWorkerOrLabWorkerOrHigher] # lab_worker пропускается через get_queryset
        else:
            permission_classes = [IsWorkerOrHigher]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        qs = Container.objects.select_related(
            "pallet__cell", "floor_room", "container_type", "comment_template",
            "draft_site", "draft_research_type",
        ).prefetch_related(
            # 2f-17b: статус последней не-CANCELLED партии — без N+1.
            # `related_name="print_batch_items"` (см. apps/labels/models.py).
            Prefetch(
                "print_batch_items",
                queryset=(
                    PrintBatchItem.objects
                    .select_related("batch")
                    .exclude(batch__status="CANCELLED")
                    .order_by("-batch__created_at")
                ),
                to_attr="active_print_items",
            )
        ).all()
        
        # RBAC: lab_worker видит только тары, принадлежащие его лаборатории.
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.role and profile.role.name == "lab_worker" and profile.laboratory:
            qs = qs.filter(container_type__laboratory=profile.laboratory)
            
        p = self.request.query_params

        # c-2.x-lifecycle-1-ui: по умолчанию скрываем утилизированные
        # (как Sample). show_disposed=true — показать все.
        show_disposed = p.get("show_disposed")
        if show_disposed is None or show_disposed.lower() not in (
            "1", "true", "yes",
        ):
            qs = qs.exclude(status=Container.STATUS_DISPOSED)

        if p.get("pallet_id"):
            qs = qs.filter(pallet_id=p["pallet_id"])
        if p.get("floor_room_id"):
            qs = qs.filter(floor_room_id=p["floor_room_id"])
        if p.get("container_type_id"):
            qs = qs.filter(container_type_id=p["container_type_id"])
        if p.get("status"):
            qs = qs.filter(status=p["status"])
        if p.get("comment_template_id"):
            qs = qs.filter(comment_template_id=p["comment_template_id"])

        draft_wo = p.get("draft_work_order_coded")
        if draft_wo:
            qs = qs.filter(draft_work_order_coded__icontains=draft_wo)
        draft_rt = p.get("draft_research_type_id")
        if draft_rt:
            qs = qs.filter(draft_research_type_id=draft_rt)

        # c-6b: инкрементальный Pull (Mobile).
        qs = apply_updated_since(qs, p.get("updated_since"))

        return qs

    # ------------------------------------------------------------
    # Аудит: CREATE / UPDATE / DELETE (2f-14a)
    # ------------------------------------------------------------
    def perform_create(self, serializer):
        super().perform_create(serializer)
        container = serializer.instance
        if container is not None:
            log_audit(
                user=self.request.user,
                action="CREATE",
                entity_type="Container",
                entity_id=container.pk,
                old_value=None,
                new_value=_container_snapshot(container),
            )

    def perform_update(self, serializer):
        old_inst = serializer.instance
        old_place = old_inst.floor_place_id if old_inst is not None else None
        old_level = old_inst.floor_level if old_inst is not None else None
        old_value = (
            _container_snapshot(serializer.instance)
            if serializer.instance is not None
            else None
        )
        super().perform_update(serializer)
        container = serializer.instance
        if container is not None:
            log_audit(
                user=self.request.user,
                action="UPDATE",
                entity_type="Container",
                entity_id=container.pk,
                old_value=old_value,
                new_value=_container_snapshot(container),
            )
        # Гравитация: тара ушла с места — верхние опускаются.
        if old_place is not None and container is not None and container.floor_place_id != old_place:
            collapse_floor_stack(old_place, old_level)

        # Статусы проб следуют за статусом тары (как в bulk-place).
        if container is not None:
            sync_sample_status_for_container(container)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        force = request.query_params.get("force", "false").lower() in ("true", "1")
        # Снимок ДО удаления (после pk станет None)
        pk = instance.pk
        snapshot = _container_snapshot(instance)
        place_id = instance.floor_place_id
        level = instance.floor_level
        try:
            with transaction.atomic():
                if force:
                    instance.samples.all().delete()
                self.perform_destroy(instance)
                collapse_floor_stack(place_id, level)
        except ProtectedError as exc:
            return _handle_protected_error(exc)
        log_audit(
            user=request.user,
            action="DELETE",
            entity_type="Container",
            entity_id=pk,
            old_value=snapshot,
            new_value=None,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    # ------------------------------------------------------------
    # Аудит: история (2f-14a)
    # ------------------------------------------------------------
    @action(detail=True, methods=["get"], url_path="history")
    def history(self, request, pk=None):
        container = self.get_object()
        logs = (
            AuditLog.objects
            .filter(entity_type="Container", entity_id=container.pk)
            .select_related("user")
            .order_by("-created_at")
        )
        return Response(AuditLogSerializer(logs, many=True).data)

    # ------------------------------------------------------------
    # Этикетка
    # ------------------------------------------------------------
    @action(detail=True, methods=["get"], url_path="label.pdf")
    def label_pdf(self, request, pk=None):
        container = self.get_object()
        try:
            buf = render_container_label(container)
        except FileNotFoundError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        number = container.container_number or f"draft-{container.pk}"
        filename = f"label-{number}.pdf"
        return FileResponse(
            buf,
            as_attachment=False,
            filename=filename,
            content_type="application/pdf",
        )

    # ------------------------------------------------------------
    # Actions: создание тары-заготовки (аудит → CREATE для каждой)
    # ------------------------------------------------------------
    @action(detail=False, methods=["post"], url_path="bulk-create")
    def bulk_create(self, request):
        ser = BulkCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        try:
            containers = bulk_create_containers(
                containers_data=data["containers"],
                draft_site_id=data.get("draft_site_id"),
                draft_research_type_id=data.get("draft_research_type_id"),
                draft_work_order_coded=data.get("draft_work_order_coded", ""),
                draft_work_order_incoming=data.get("draft_work_order_incoming", ""),
            )
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        for c in containers:
            log_audit(
                user=request.user,
                action="CREATE",
                entity_type="Container",
                entity_id=c.pk,
                old_value=None,
                new_value=_container_snapshot(c),
            )

        return Response(
            {
                "created_containers": ContainerSerializer(
                    containers, many=True, context={"request": request},
                ).data,
                "total_containers": len(containers),
            },
            status=status.HTTP_201_CREATED,
        )

    # ------------------------------------------------------------
    # Actions: заполнение пробами (аудит → FILL_SAMPLES)
    # ------------------------------------------------------------
    @action(detail=True, methods=["post"], url_path="fill-samples")
    def fill_samples(self, request, pk=None):
        container = self.get_object()
        ser = FillSamplesSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        try:
            samples = fill_container_with_samples(
                container=container,
                container_number=data.get("container_number"),
                work_order_coded=data["work_order_coded"],
                work_order_incoming=data.get("work_order_incoming", ""),
                research_type_id=data["research_type_id"],
                site_id=data.get("site_id"),
                sample_groups=data["sample_groups"],
                fill_op_id=data.get("op_id"),
            )
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        container.refresh_from_db()
        container.draft_site_id = data.get("site_id")
        container.draft_research_type_id = data["research_type_id"]
        container.draft_work_order_coded = data["work_order_coded"]
        container.draft_work_order_incoming = data.get("work_order_incoming", "")
        container.save(update_fields=[
            "draft_site", "draft_research_type",
            "draft_work_order_coded", "draft_work_order_incoming",
        ])

        if container.status == Container.STATUS_ACTIVE and (
            container.pallet_id is not None or container.floor_place_id is not None
        ):
            sync_sample_status_for_container(container)

        log_audit(
            user=request.user,
            action="FILL_SAMPLES",
            entity_type="Container",
            entity_id=container.pk,
            old_value=None,
            new_value={
                **_container_snapshot(container),
                "created_samples": len(samples),
            },
        )

        return Response(
            {
                "container_id": container.pk,
                "container_number": container.container_number,
                "created_samples": [
                    {"id": s.pk, "sample_number": s.sample_number, "status": s.status}
                    for s in samples
                ],
                "total_samples": len(samples),
            },
            status=status.HTTP_201_CREATED,
        )

    # ------------------------------------------------------------
    # Actions: размещение (аудит → PLACE для каждой).
    # Тонкая обёртка над сервисом `bulk_place_containers`
    # (3.x-offline-sync-b-4).
    # ------------------------------------------------------------
    @action(detail=False, methods=["post"], url_path="bulk-place")
    def bulk_place(self, request):
        result, error = bulk_place_containers(
            container_ids=request.data.get("container_ids", []),
            cell_id=request.data.get("cell_id"),
            floor_room_id=request.data.get("floor_room_id"),
            user=request.user,
        )
        if error:
            return Response(
                {"error": error["error"]},
                status=error["status"],
            )
        return Response(result)

    # ------------------------------------------------------------
    # Actions: создать в ячейке (аудит → CREATE_IN_CELL)
    # ------------------------------------------------------------

    @action(detail=False, methods=['get'], url_path='suggest-placement')
    def suggest_placement(self, request):
        from .services.sorting import suggest_placement, suggest_floor_placement
        ids_str = request.query_params.get('container_ids', '')
        if not ids_str:
            return Response({'error': 'Не переданы container_ids'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            ids = [int(i) for i in ids_str.split(',') if i.strip()]
        except ValueError:
            return Response({'error': 'Неверный формат container_ids'}, status=status.HTTP_400_BAD_REQUEST)
        
        res = suggest_placement(ids)
        floors = suggest_floor_placement(ids)
        return Response({'suggestions': res, 'floor_suggestions': floors})

    @action(detail=False, methods=["post"], url_path="create-in-cell")
    def create_in_cell(self, request):
        ser = CreateInCellSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        cell = Cell.objects.get(pk=data["cell_id"])

        with transaction.atomic():
            container = Container.objects.create(
                container_number=data.get("container_number") or None,
                container_type_id=data["container_type_id"],
                status=Container.STATUS_ACTIVE,
                draft_site_id=data.get("site_id"),
                draft_research_type_id=data["research_type_id"],
                draft_work_order_coded=data["work_order_coded"],
                draft_work_order_incoming=data.get("work_order_incoming", ""),
            )

            samples = fill_container_with_samples(
                container=container,
                container_number=data.get("container_number"),
                work_order_coded=data["work_order_coded"],
                work_order_incoming=data.get("work_order_incoming", ""),
                research_type_id=data["research_type_id"],
                site_id=data.get("site_id"),
                sample_groups=data["sample_groups"],
            )

            pallet, _ = Pallet.objects.get_or_create(
                cell=cell,
                defaults={"status": Pallet.STATUS_ACTIVE},
            )
            container.pallet = pallet
            container.floor_room = None
            container.save(update_fields=["pallet", "floor_room"])
            sync_sample_status_for_container(container)

            log_audit(
                user=request.user,
                action="CREATE_IN_CELL",
                entity_type="Container",
                entity_id=container.pk,
                old_value=None,
                new_value={
                    **_container_snapshot(container),
                    "created_samples": len(samples),
                    "cell_id": cell.pk,
                },
            )

        return Response(
            {
                "container_id": container.pk,
                "container_number": container.container_number,
                "total_samples": len(samples),
            },
            status=status.HTTP_201_CREATED,
        )

class SmartInputSuggestionsView(APIView):
    """
    c-2.x-smart-input: контекстные подсказки для заполнения тары.

    GET /storage/suggestions/?site=1&work_order=TST0001&research_type=ШЛ
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from apps.samples.models import Sample
        from apps.work_orders.models import WorkOrder

        site_raw = (request.query_params.get("site") or "").strip()
        work_order = (request.query_params.get("work_order") or "").strip()
        research_type = (request.query_params.get("research_type") or "").strip()

        site_id = int(site_raw) if site_raw.isdigit() else None

        qs = Sample.objects.all()
        if site_id is not None:
            qs = qs.filter(site_id=site_id)
        if work_order:
            qs = qs.filter(current_work_order__order_number=work_order)
        if research_type:
            qs = qs.filter(research_type__code=research_type)

        work_orders = list(
            qs.exclude(current_work_order__isnull=True)
            .values_list("current_work_order__order_number", flat=True)
            .order_by().distinct()[:20]
        )

        work_orders_incoming = list(
            WorkOrder.objects.filter(order_type="INCOMING")
            .values_list("order_number", flat=True)
            .order_by("-created_at")
            .distinct()[:20]
        )
        research_types = list(
            qs.exclude(research_type__isnull=True)
            .values_list("research_type__code", flat=True)
            .order_by().distinct()[:20]
        )
        samples = list(
            qs.values_list("sample_number", flat=True)
            .order_by().distinct()[:50]
        )
        wells = list(
            qs.exclude(well__isnull=True)
            .values_list("well__well_name", flat=True)
            .order_by().distinct()[:20]
        )

        return Response({
            "work_orders": work_orders,
                "work_orders_incoming": work_orders_incoming,
            "research_types": research_types,
            "samples": samples,
            "wells": wells,
        })

class ZoneViewSet(viewsets.ModelViewSet):
    "CRUD зон + схема напольного хранения."

    queryset = Zone.objects.select_related("room")
    serializer_class = ZoneSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=["get"])
    def scheme(self, request, pk=None):
        zone = self.get_object()
        rows = []
        for row in zone.rows.all():
            places = []
            for place in row.places.all():
                containers = place.containers.filter(
                    status=Container.STATUS_ACTIVE,
                ).select_related(
                    "draft_research_type",
                ).order_by("floor_level")
                places.append({
                    "id": place.id,
                    "code": place.code,
                    "description": place.description,
                    "count": containers.count(),
                    "levels": [
                        {
                            "container_id": c.id,
                            "level": c.floor_level,
                            "number": c.container_number,
                            "nz": c.draft_work_order_coded,
                            "research": c.draft_research_type.name
                            if c.draft_research_type else None,
                        }
                        for c in containers
                    ],
                })
            rows.append({
                "id": row.id,
                "code": row.code,
                "orientation": row.orientation,
                "description": row.description,
                "places": places,
            })
        return Response({"id": zone.id, "code": zone.code, "rows": rows})


class ZoneRowViewSet(viewsets.ModelViewSet):
    queryset = ZoneRow.objects.select_related("zone")
    serializer_class = ZoneRowSerializer
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        row = self.get_object()
        force = request.query_params.get("force") == "true"
        qs = Container.objects.filter(floor_place__row=row)
        if qs.exists() and not force:
            return Response(
                {"error": "В ряду есть тара. Сначала уберите её с мест."},
                status=409,
            )
        if force:
            qs.delete()
        return super().destroy(request, *args, **kwargs)


class FloorPlaceViewSet(viewsets.ModelViewSet):
    queryset = FloorPlace.objects.select_related("row")
    serializer_class = FloorPlaceSerializer
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        place = self.get_object()
        force = request.query_params.get("force") == "true"
        qs = Container.objects.filter(floor_place=place)
        if qs.exists() and not force:
            return Response(
                {"error": "В стопке есть тара. Сначала уберите её с места."},
                status=409,
            )
        if force:
            qs.delete()
        return super().destroy(request, *args, **kwargs)
