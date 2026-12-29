"""
Сериализаторы приложения samples.
"""

from rest_framework import serializers

from .catalogs import (
    Organization,
    ResearchType,
    Site,
    SitePreparation,
    SitePreparationEdge,
    SitePreparationStep,
)
from .models import Sample, SampleWorkOrder, Well
from .uuid_create import UuidIdempotentCreateMixin


# ============================================================
# Вспомогательные
# ============================================================
def compute_sample_location(container) -> str:
    """Адрес хранения тары для отображения в UI."""
    if container is None:
        return "—"

    pallet = container.pallet
    if pallet is not None and pallet.cell is not None:
        return pallet.cell.full_address

    if container.floor_room is not None:
        return f"На полу: {container.floor_room.name}"

    return "Место не указано"


# ============================================================
# Справочники (ТД-38: can_delete)
# ============================================================
class ResearchTypeSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)

    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = ResearchType
        fields = [
            "id", "uuid", "code", "name", "match_patterns",
            "description", "is_active", "can_delete"
        ]

    def get_can_delete(self, obj) -> bool:
        """Можно ли удалить (нет ли привязанных проб или тар)."""
        from apps.storage.models import Container
        if Sample.objects.filter(research_type=obj).exists():
            return False
        if Container.objects.filter(draft_research_type=obj).exists():
            return False
        return True


class SiteSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)

    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = Site
        fields = [
            "id", "uuid", "code", "name", "match_patterns",
            "description", "organizations", "research_types",
            "is_active", "can_delete"
        ]

    def get_can_delete(self, obj) -> bool:
        from apps.storage.models import Container
        from apps.picking.models import Shipment
        from apps.work_orders.models import WorkOrder
        
        if Sample.objects.filter(site=obj).exists():
            return False
        if Container.objects.filter(draft_site=obj).exists():
            return False
        if Shipment.objects.filter(site=obj).exists():
            return False
        if WorkOrder.objects.filter(site=obj).exists():
            return False
        return True


class OrganizationSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)

    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = [
            "id", "uuid", "code", "name", "prefixes",
            "description", "sort_order", "is_active", "can_delete"
        ]

    def get_can_delete(self, obj) -> bool:
        from apps.storage.models import ContainerType
        from apps.picking.models import Shipment
        from apps.users.models import UserProfile
        
        if Shipment.objects.filter(laboratory=obj).exists() or Shipment.objects.filter(origin_laboratory=obj).exists():
            return False
        if UserProfile.objects.filter(laboratory=obj).exists():
            return False
        if ContainerType.objects.filter(laboratory=obj).exists():
            return False
        return True


# ============================================================
# Модели
# ============================================================
class WellSerializer(serializers.ModelSerializer):
    class Meta:
        model = Well
        fields = [
            "id", "well_name", "field_name", "cluster",
            "coordinates", "created_at",
        ]
        read_only_fields = ["created_at"]


class SampleSerializer(serializers.ModelSerializer):
    container_number = serializers.CharField(
        source="container.container_number", read_only=True,
    )
    well_name = serializers.CharField(
        source="well.well_name", read_only=True, default=None,
    )
    current_work_order_number = serializers.CharField(
        source="current_work_order.order_number",
        read_only=True,
        default=None,
    )
    research_type_name = serializers.CharField(
        source="research_type.name", read_only=True,
    )
    site_name = serializers.CharField(
        source="site.name", read_only=True, default=None,
    )
    current_location = serializers.SerializerMethodField()
    # c-2.x-lab-portal-1: где сейчас проба.
    current_holder = serializers.SerializerMethodField()
    # c-2.x-lifecycle-3: преемственность (родительская проба).
    parent_sample_number = serializers.CharField(
        source="parent_sample.sample_number",
        read_only=True,
        default=None,
    )

    class Meta:
        model = Sample
        fields = [
            "id",
            "sample_number",
            "research_type",
            "research_type_name",
            "well",
            "well_name",
            "depth_from",
            "depth_to",
            "site",
            "site_name",
            "container",
            "container_number",
            "current_work_order",
            "current_work_order_number",
            "status",
            "qr_code",
            "legacy_data",
            "is_encrypted",
            "parent_sample",
            "parent_sample_number",
            "disposed_at",
            "disposed_by",
            "disposal_reason",
            "current_location",
            "current_holder",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "created_at", "updated_at", "disposed_at", "disposed_by",
        ]

    def get_current_location(self, obj: Sample) -> str:
        return compute_sample_location(obj.container)

    def get_current_holder(self, obj: Sample) -> str:
        """Где сейчас проба (c-2.x-lab-portal-1)."""
        c = obj.container
        if c is None:
            return "—"
        from apps.storage.models import Container
        status = c.status
        if status == Container.STATUS_DISPOSED:
            return "Утилизирована"
        if status in (
            Container.STATUS_ACTIVE,
            Container.STATUS_PENDING_FILLING,
            Container.STATUS_PENDING_PLACEMENT,
        ):
            return "У нас на складе"
        if status == Container.STATUS_ISSUED:
            from apps.picking.models import Shipment
            last = (
                c.shipment_items
                .filter(shipment__direction=Shipment.DIRECTION_OUTBOUND)
                .select_related("shipment__laboratory")
                .order_by("-shipment__sent_at")
                .first()
            )
            if last and last.shipment.laboratory:
                return f"У лаборатории {last.shipment.laboratory.name}"
            return "У лаборатории"
        if status == Container.STATUS_IN_TRANSIT:
            from apps.picking.models import Shipment
            last_out = (
                c.shipment_items
                .filter(shipment__direction=Shipment.DIRECTION_OUTBOUND)
                .select_related("shipment__laboratory")
                .order_by("-shipment__sent_at")
                .first()
            )
            if last_out and last_out.shipment.laboratory:
                return f"В пути к {last_out.shipment.laboratory.name}"
            return "В пути"
        return "—"


class SampleWorkOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = SampleWorkOrder
        fields = ["id", "sample", "work_order", "linked_at"]
        read_only_fields = ["linked_at"]


# ============================================================
# Группировка проб
# ============================================================
class GroupedWorkOrderSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    number = serializers.CharField()
    type = serializers.CharField()


class GroupedResearchTypeSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    code = serializers.CharField()
    name = serializers.CharField()


class GroupedContainerBriefSerializer(serializers.Serializer):
    """Краткая инфа о таре. Добавлены cell_id и pallet_id (2f-11c)."""

    id = serializers.IntegerField()
    number = serializers.CharField()
    status = serializers.CharField()
    cell_id = serializers.IntegerField(allow_null=True, required=False)
    pallet_id = serializers.IntegerField(allow_null=True, required=False)


class GroupedSampleBriefSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    sample_number = serializers.CharField()
    status = serializers.CharField()
    updated_at = serializers.DateTimeField()


class GroupedContainerSerializer(serializers.Serializer):
    container = GroupedContainerBriefSerializer()
    location = serializers.CharField()
    samples = GroupedSampleBriefSerializer(many=True)


class SampleGroupSerializer(serializers.Serializer):
    work_order = GroupedWorkOrderSerializer(allow_null=True)
    research_type = GroupedResearchTypeSerializer()
    total_samples = serializers.IntegerField()
    containers = GroupedContainerSerializer(many=True)

# ============================================================
# Encryption (1.118-b)
# ============================================================
class EncryptSampleSerializer(serializers.Serializer):
    new_sample_number = serializers.CharField(max_length=100)
    new_work_order_coded = serializers.CharField(max_length=100)
    new_work_order_incoming = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")


# ============================================================
# Виды подготовки (sites-rework П2, решение 1.161)
# ============================================================
class SitePreparationStepSerializer(serializers.ModelSerializer):
    """Узел графа: тип исследования (в payload — код)."""

    research_type = serializers.SlugRelatedField(
        slug_field="code",
        queryset=ResearchType.objects.all(),
    )

    class Meta:
        model = SitePreparationStep
        fields = ["id", "research_type"]


class SitePreparationEdgeSerializer(serializers.Serializer):
    """Ребро графа: пара кодов типов исследования."""

    from_research_type = serializers.SlugRelatedField(
        slug_field="code",
        queryset=ResearchType.objects.all(),
    )
    to_research_type = serializers.SlugRelatedField(
        slug_field="code",
        queryset=ResearchType.objects.all(),
    )

    def to_representation(self, instance):
        """Чтение: коды ТИ из from_step/to_step."""
        return {
            "from_research_type": instance.from_step.research_type.code,
            "to_research_type": instance.to_step.research_type.code,
        }


class SitePreparationSerializer(serializers.ModelSerializer):
    """Вид подготовки: пара (участок, организация) + граф шагов/рёбер.

    Граф при записи передаётся целиком (полное замещение).
    PATCH без полей steps/edges граф не трогает.
    """

    steps = SitePreparationStepSerializer(many=True, required=False)
    edges = SitePreparationEdgeSerializer(many=True, required=False)

    class Meta:
        model = SitePreparation
        fields = ["id", "site", "organization", "code", "steps", "edges"]

    def validate(self, attrs):
        site = attrs.get("site") or (
            self.instance.site if self.instance else None
        )
        organization = attrs.get("organization") or (
            self.instance.organization if self.instance else None
        )
        if site is not None and organization is not None:
            if not site.organizations.filter(pk=organization.pk).exists():
                raise serializers.ValidationError(
                    {"organization": "Организация не входит в общий список участка."}
                )
        steps_data = attrs.get("steps")
        edges_data = attrs.get("edges")
        if steps_data is None and edges_data is None:
            return attrs
        steps_data = steps_data or []
        edges_data = edges_data or []
        step_types = [s["research_type"] for s in steps_data]
        if site is not None:
            for rt in step_types:
                if not site.research_types.filter(pk=rt.pk).exists():
                    raise serializers.ValidationError(
                        {"steps": f"Тип {rt.code} не входит в общий список участка."}
                    )
        codes = {rt.code for rt in step_types}
        for edge in edges_data:
            frm = edge["from_research_type"].code
            dst = edge["to_research_type"].code
            if frm not in codes:
                raise serializers.ValidationError(
                    {"edges": f"Ребро из {frm}: нет такого шага."}
                )
            if dst not in codes:
                raise serializers.ValidationError(
                    {"edges": f"Ребро в {dst}: нет такого шага."}
                )
        adjacency = {}
        for edge in edges_data:
            adjacency.setdefault(edge["from_research_type"].code, []).append(
                edge["to_research_type"].code
            )
        color = {}

        def visit(node):
            color[node] = 1
            for nxt in adjacency.get(node, []):
                if color.get(nxt) == 1:
                    raise serializers.ValidationError(
                        {"edges": f"Цикл в графе подготовки: узел {nxt}."}
                    )
                if color.get(nxt) is None:
                    visit(nxt)
            color[node] = 2

        for node in list(adjacency.keys()):
            if color.get(node) is None:
                visit(node)
        return attrs

    def create(self, validated_data):
        steps_data = validated_data.pop("steps", [])
        edges_data = validated_data.pop("edges", [])
        preparation = SitePreparation.objects.create(**validated_data)
        self._write_graph(preparation, steps_data, edges_data)
        return preparation

    def update(self, instance, validated_data):
        steps_data = validated_data.pop("steps", None)
        edges_data = validated_data.pop("edges", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if steps_data is not None or edges_data is not None:
            self._write_graph(instance, steps_data or [], edges_data or [])
        return instance

    @staticmethod
    def _write_graph(preparation, steps_data, edges_data):
        preparation.steps.exclude(
            research_type__in=[s["research_type"] for s in steps_data]
        ).delete()
        step_by_code = {}
        for step_data in steps_data:
            step, _ = SitePreparationStep.objects.get_or_create(
                preparation=preparation,
                research_type=step_data["research_type"],
            )
            step_by_code[step.research_type.code] = step
        preparation.edges.all().delete()
        for edge_data in edges_data:
            SitePreparationEdge.objects.create(
                preparation=preparation,
                from_step=step_by_code[edge_data["from_research_type"].code],
                to_step=step_by_code[edge_data["to_research_type"].code],
            )
