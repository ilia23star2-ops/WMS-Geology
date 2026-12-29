"""
ViewSets приложения samples.
"""

from collections import OrderedDict

from django.db.models import ProtectedError, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.samples.services import (
    _handle_container_after_dispose,
    _handle_container_after_restore,
    sync_sample_status_for_container,
)
from apps.storage.filters import apply_updated_since
from apps.users.permissions import IsManagerOrAdmin, IsWorkerOrHigher, IsWorkerOrLabWorkerOrHigher
from apps.work_orders.models import WorkOrder

from .catalogs import Organization, ResearchType, Site, SitePreparation
from .models import Sample, SampleWorkOrder, Well
from .serializers import (
    OrganizationSerializer,
    ResearchTypeSerializer,
    SampleGroupSerializer,
    SampleSerializer,
    SampleWorkOrderSerializer,
    SitePreparationSerializer,
    SiteSerializer,
    WellSerializer,
    compute_sample_location,
)


# ============================================================
# Справочники
# ============================================================
class ResearchTypeViewSet(viewsets.ModelViewSet):
    """CRUD для типов исследования. Фильтр: ?is_active="""

    serializer_class = ResearchTypeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ResearchType.objects.all()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() in ("1", "true", "yes"))
        return qs


class SiteViewSet(viewsets.ModelViewSet):
    """CRUD для участков. Фильтр: ?is_active="""

    serializer_class = SiteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Site.objects.all()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() in ("1", "true", "yes"))
        return qs


class OrganizationViewSet(viewsets.ModelViewSet):
    """CRUD для лабораторий. Фильтр: ?is_active="""

    serializer_class = OrganizationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Organization.objects.all()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() in ("1", "true", "yes"))
        return qs


class SitePreparationViewSet(viewsets.ModelViewSet):
    """CRUD видов подготовки. Фильтры: ?site=<id>, ?organization=<id>."""

    serializer_class = SitePreparationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = SitePreparation.objects.select_related(
            "site", "organization"
        ).prefetch_related(
            "steps__research_type", "edges__from_step", "edges__to_step"
        )
        site = self.request.query_params.get("site")
        if site:
            qs = qs.filter(site_id=site)
        organization = self.request.query_params.get("organization")
        if organization:
            qs = qs.filter(organization_id=organization)
        return qs


# ============================================================
# Модели
# ============================================================
class WellViewSet(viewsets.ModelViewSet):
    """CRUD для скважин. Фильтр: ?cluster="""

    serializer_class = WellSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Well.objects.all()
        cluster = self.request.query_params.get("cluster")
        if cluster:
            qs = qs.filter(cluster=cluster)
        return qs


def _describe_protected(objects) -> str:
    counts: dict[str, int] = {}
    for obj in objects:
        label = str(obj._meta.verbose_name_plural)
        counts[label] = counts.get(label, 0) + 1
    return ", ".join(f"{k}: {v}" for k, v in counts.items())


class SampleViewSet(viewsets.ModelViewSet):
    """
    CRUD для проб.
    """
    serializer_class = SampleSerializer

    def get_permissions(self):
        # RBAC: Кладовщик и выше могут изменять статусы и удалять.
        # Лабораториям доступно только чтение.
        if self.action in ("list", "retrieve", "grouped", "check_existing"):
            permission_classes = [IsWorkerOrLabWorkerOrHigher] # lab_worker пропускается через get_queryset
        elif self.action == "encrypt":
            permission_classes = [IsManagerOrAdmin]
        else:
            permission_classes = [IsWorkerOrHigher]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        qs = Sample.objects.select_related(
            "container",
            "container__pallet",
            "container__pallet__cell",
            "container__floor_room",
            "well",
            "current_work_order",
            "research_type",
            "site",
        ).all()

        # RBAC: lab_worker видит только пробы, принадлежащие его лаборатории.
        profile = getattr(self.request.user, "profile", None)
        if profile and profile.role and profile.role.name == "lab_worker" and profile.laboratory:
            qs = qs.filter(container__container_type__laboratory=profile.laboratory)

        show_disposed = self.request.query_params.get("show_disposed")
        if show_disposed is None or show_disposed.lower() not in ("1", "true", "yes"):
            qs = qs.exclude(status=Sample.STATUS_DISPOSED)

        p = self.request.query_params

        q = p.get("q")
        if q:
            qs = qs.filter(sample_number__icontains=q)
        elif p.get("sample_number"):
            qs = qs.filter(sample_number__icontains=p["sample_number"])

        if p.get("research_type"):
            qs = qs.filter(research_type_id=p["research_type"])
        if p.get("research_type_code"):
            qs = qs.filter(research_type__code=p["research_type_code"])
        if p.get("site"):
            qs = qs.filter(site_id=p["site"])
        if p.get("site_code"):
            qs = qs.filter(site__code=p["site_code"])
        if p.get("well_id"):
            qs = qs.filter(well_id=p["well_id"])
        if p.get("container_id"):
            qs = qs.filter(container_id=p["container_id"])
        if p.get("status"):
            qs = qs.filter(status=p["status"])

        is_encrypted_param = p.get("is_encrypted")
        if is_encrypted_param is not None:
            is_enc = is_encrypted_param.lower() in ("1", "true", "yes")
            qs = qs.filter(is_encrypted=is_enc)

        no_work_order = p.get("no_work_order")
        if no_work_order is not None and no_work_order.lower() in (
            "1", "true", "yes",
        ):
            qs = qs.filter(current_work_order__isnull=True)

        work_order_number = p.get("work_order")
        if work_order_number:
            work_order_ids = set(
                WorkOrder.objects.filter(
                    order_number=work_order_number
                ).values_list("id", flat=True)
            )
            linked_ids = set(
                WorkOrder.objects.filter(
                    id__in=work_order_ids
                ).exclude(
                    linked_order__isnull=True
                ).values_list("linked_order_id", flat=True)
            )
            all_ids = work_order_ids | linked_ids
            qs = qs.filter(
                work_order_links__work_order_id__in=all_ids,
            ).distinct()

        # c-6b: инкрементальный Pull (Mobile).
        qs = apply_updated_since(qs, p.get("updated_since"))

        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError as exc:
            return Response(
                {
                    "error": (
                        "Нельзя удалить пробу: на неё ссылаются "
                        f"связанные объекты ({len(exc.protected_objects)})."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    def _get_sample_any(self, pk: int) -> Sample | None:
        return Sample.objects.filter(pk=pk).first()

    @action(detail=True, methods=["post"], url_path="dispose")
    def dispose(self, request, pk=None):
        sample = self._get_sample_any(pk)
        if sample is None:
            return Response(
                {"error": "Проба не найдена."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if sample.status == Sample.STATUS_DISPOSED:
            return Response(
                {"error": "Проба уже утилизирована."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = (request.data.get("disposal_reason") or "").strip()

        sample.status = Sample.STATUS_DISPOSED
        sample.disposed_at = timezone.now()
        sample.disposed_by = request.user
        sample.disposal_reason = reason
        sample.save(update_fields=[
            "status", "disposed_at", "disposed_by", "disposal_reason",
        ])

        # c-2.x-lifecycle-1: если это была последняя проба — тара
        # уходит в DISPOSED (одноразовая) или PENDING_FILLING (многоразовая).
        _handle_container_after_dispose(sample.container)

        return Response(SampleSerializer(sample).data)

    @action(detail=True, methods=["post"], url_path="restore")
    def restore(self, request, pk=None):
        sample = self._get_sample_any(pk)
        if sample is None:
            return Response(
                {"error": "Проба не найдена."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if sample.status != Sample.STATUS_DISPOSED:
            return Response(
                {"error": "Проба не находится в статусе «Утилизирована»."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        sample.status = Sample.STATUS_IN_STORAGE
        sample.disposed_at = None
        sample.disposed_by = None
        sample.disposal_reason = ""
        sample.save(update_fields=[
            "status", "disposed_at", "disposed_by", "disposal_reason",
        ])

        # c-2.x-lifecycle-1: тара была DISPOSED/PENDING_FILLING — вернуть.
        _handle_container_after_restore(sample.container)
        # c-2.x-lifecycle-1-fix: синхронизировать статус пробы с тарой
        # (например, если тара стала PENDING_PLACEMENT — проба тоже).
        sync_sample_status_for_container(sample.container)

        return Response(SampleSerializer(sample).data)


    @action(detail=True, methods=["post"], url_path="encrypt", permission_classes=[IsManagerOrAdmin])
    def encrypt(self, request, pk=None):
        from apps.users.services import log_audit
        from django.db import transaction
        from .serializers import EncryptSampleSerializer
        
        sample = self._get_sample_any(pk)
        if sample is None:
            return Response({"error": "Проба не найдена."}, status=status.HTTP_404_NOT_FOUND)
        if sample.is_encrypted:
            return Response({"error": "Проба уже зашифрована."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = EncryptSampleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            old_wo = sample.current_work_order
            old_number = sample.sample_number
            
            new_wo, _ = WorkOrder.objects.get_or_create(
                order_number=data["new_work_order_coded"],
                order_type=WorkOrder.TYPE_CODED,
                defaults={"site": sample.site}
            )
            
            legacy = sample.legacy_data or {}
            legacy["sample_number"] = old_number
            if old_wo:
                legacy["work_order_number"] = old_wo.order_number
                
            sample.sample_number = data["new_sample_number"]
            sample.current_work_order = new_wo
            sample.is_encrypted = True
            sample.legacy_data = legacy
            sample.save(update_fields=["sample_number", "current_work_order", "is_encrypted", "legacy_data", "updated_at"])
            
            SampleWorkOrder.objects.get_or_create(sample=sample, work_order=new_wo)
            
            log_audit(
                user=request.user,
                action="ENCRYPT",
                entity_type="Sample",
                entity_id=sample.id,
                old_value={"sample_number": old_number},
                new_value={"sample_number": sample.sample_number}
            )
            
        return Response(SampleSerializer(sample).data)

    @action(detail=False, methods=["get"], url_path="grouped")
    def grouped(self, request):
        """
        Сгруппированный список проб.
        """
        per_page = 20
        qs = self.get_queryset()

        samples = list(
            qs.select_related(
                "container",
                "container__pallet",
                "container__pallet__cell",
                "container__floor_room",
                "current_work_order",
                "research_type",
            ).order_by(
                "current_work_order__order_number",
                "research_type__code",
                "container__container_number",
                "sample_number",
            )
        )

        if not samples:
            return Response({
                "count": 0,
                "next": None,
                "previous": None,
                "page_size": per_page,
                "results": [],
            })

        groups_map: "OrderedDict[tuple, dict]" = OrderedDict()
        for s in samples:
            key = (s.current_work_order_id, s.research_type_id)
            if key not in groups_map:
                groups_map[key] = {
                    "work_order": s.current_work_order,
                    "research_type": s.research_type,
                    "containers": OrderedDict(),
                    "total_samples": 0,
                }
            g = groups_map[key]
            g["total_samples"] += 1

            cid = s.container_id
            if cid not in g["containers"]:
                g["containers"][cid] = {
                    "container": s.container,
                    "samples": [],
                }
            g["containers"][cid]["samples"].append(s)

        groups_list = list(groups_map.values())

        try:
            page = int(request.query_params.get("page", 1))
        except (TypeError, ValueError):
            page = 1
        if page < 1:
            page = 1

        total = len(groups_list)
        start = (page - 1) * per_page
        end = start + per_page
        page_groups = groups_list[start:end]

        results = []
        for g in page_groups:
            containers_data = []
            for cdata in g["containers"].values():
                c = cdata["container"]
                # 2f-11c: Достаем cell_id и pallet_id для перехода
                pallet = c.pallet
                cell_id = pallet.cell_id if pallet else None
                pallet_id = pallet.id if pallet else None

                containers_data.append({
                    "container": {
                        "id": c.id,
                        "number": c.container_number,
                        "status": c.status,
                        "cell_id": cell_id,
                        "pallet_id": pallet_id,
                    },
                    "location": compute_sample_location(c),
                    "samples": [
                        {
                            "id": s.id,
                            "sample_number": s.sample_number,
                            "status": s.status,
                            "updated_at": s.updated_at,
                        }
                        for s in cdata["samples"]
                    ],
                })

            wo = g["work_order"]
            rt = g["research_type"]
            results.append({
                "work_order": (
                    {
                        "id": wo.id,
                        "number": wo.order_number,
                        "type": wo.order_type,
                    }
                    if wo is not None
                    else None
                ),
                "research_type": {
                    "id": rt.id,
                    "code": rt.code,
                    "name": rt.name,
                },
                "total_samples": g["total_samples"],
                "containers": containers_data,
            })

        base_url = request.build_absolute_uri(request.path)
        next_url = f"{base_url}?page={page + 1}" if end < total else None
        prev_url = f"{base_url}?page={page - 1}" if page > 1 else None

        return Response({
            "count": total,
            "next": next_url,
            "previous": prev_url,
            "page_size": per_page,
            "results": SampleGroupSerializer(results, many=True).data,
        })


    @action(detail=False, methods=["post"], url_path="check-existing")
    def check_existing(self, request):
        """Пакетная сверка номеров с БД: какие пробы уже есть (3.x-migration)."""
        numbers = request.data.get("numbers")
        if not isinstance(numbers, list) or not all(isinstance(n, str) for n in numbers):
            return Response({"error": "numbers должен быть списком строк."}, status=status.HTTP_400_BAD_REQUEST)
        cleaned = sorted({n.strip().upper() for n in numbers if n and n.strip()})
        if not cleaned:
            return Response({"existing": []})
        if len(cleaned) > 2000:
            return Response({"error": "Слишком много номеров (максимум 2000)."}, status=status.HTTP_400_BAD_REQUEST)
        qs = self.get_queryset()
        if request.data.get("work_order"):
            qs = qs.filter(work_order_links__work_order__order_number=request.data["work_order"])
        if request.data.get("well_name"):
            qs = qs.filter(well__well_name__iexact=request.data["well_name"])
        if request.data.get("research_type"):
            qs = qs.filter(research_type_id=request.data["research_type"])
        cond = Q()
        for n in cleaned:
            cond |= Q(sample_number__iexact=n)
        existing = [
            {"id": s.id, "sample_number": s.sample_number, "research_type": s.research_type_id,
             "container_number": s.container.container_number, "status": s.status,
             "well_name": s.well.well_name if s.well else None,
             "work_order_number": s.current_work_order.order_number if s.current_work_order else None}
            for s in qs.filter(cond).distinct()
        ]
        return Response({"existing": existing})

class SampleWorkOrderViewSet(viewsets.ModelViewSet):
    serializer_class = SampleWorkOrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = SampleWorkOrder.objects.select_related("sample", "work_order").all()
        sample_id = self.request.query_params.get("sample_id")
        if sample_id:
            qs = qs.filter(sample_id=sample_id)
        work_order_id = self.request.query_params.get("work_order_id")
        if work_order_id:
            qs = qs.filter(work_order_id=work_order_id)
        return qs