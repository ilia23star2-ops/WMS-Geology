"""
Сериализаторы приложения storage.
"""

from rest_framework import serializers

from apps.labels.models import PrintBatchItem

from apps.samples.uuid_create import UuidIdempotentCreateMixin

from .services.topology_address import cell_full_address

from .catalogs import ContainerComment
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


# ============================================================
# Справочники
# ============================================================
class ContainerCommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContainerComment
        fields = ["id", "text", "sort_order", "is_active"]


class ContainerTypeSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    laboratory_name = serializers.CharField(
        source="laboratory.name", read_only=True, default=None,
    )

    class Meta:
        model = ContainerType
        fields = [
            "id",
            "uuid",
            "name",
            "laboratory",
            "laboratory_name",
            "size_class",
            "max_on_standard_pallet",
            "max_on_floor_pallet",
            "is_core",
            "is_disposable",
            "description",
        ]


# ============================================================
# Топология
# ============================================================
class RoomSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4в: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)


    class Meta:
        model = Room
        fields = ["id", "uuid", "name", "description"]


class RackSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4в: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)


    class Meta:
        model = Rack
        fields = ["id", "uuid", "room", "code", "description"]


class SectionSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4в: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)


    class Meta:
        model = Section
        fields = ["id", "uuid", "rack", "code", "qr_code", "description"]


class TierSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4в: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)


    class Meta:
        model = Tier
        fields = ["id", "uuid", "section", "code", "level_number", "description"]


class CellSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4в: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    # unlock-address: адрес соберёт сервер, если клиент не прислал.
    full_address = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if not attrs.get("full_address"):
            tier = attrs.get("tier") or getattr(self.instance, "tier", None)
            code = attrs.get("code") or getattr(self.instance, "code", "")
            if tier is not None:
                attrs["full_address"] = cell_full_address(tier, code)
        return attrs

    # ТД-37: отдаем данные о поддоне сразу, чтобы фронтенд не делал N+1.
    pallet_id = serializers.IntegerField(
        source="pallet.id", read_only=True, default=None,
    )
    pallet_status = serializers.CharField(
        source="pallet.status", read_only=True, default=None,
    )
    containers_count = serializers.SerializerMethodField()

    def get_containers_count(self, obj):
        # Число тар на поддоне (без утилизированных).
        pallet = getattr(obj, "pallet", None)
        if pallet is None:
            return 0
        return sum(
            1 for c in pallet.containers.all() if c.status != "DISPOSED"
        )

    capacity_limit = serializers.SerializerMethodField()

    def get_capacity_limit(self, obj):
        # Лимит ячейки: override поддона по типу, иначе лимит типа.
        pallet = getattr(obj, "pallet", None)
        if pallet is None:
            return None
        containers = [
            c for c in pallet.containers.all() if c.status != "DISPOSED"
        ]
        if not containers:
            return None
        ctype = containers[0].container_type
        override = (pallet.capacity_override or {}).get(str(ctype.id))
        if override is not None:
            return int(override)
        return ctype.max_on_standard_pallet

    section_code = serializers.SerializerMethodField()
    tier_code = serializers.SerializerMethodField()

    def get_section_code(self, obj):
        tier = getattr(obj, "tier", None)
        section = getattr(tier, "section", None) if tier else None
        return getattr(section, "code", None)

    def get_tier_code(self, obj):
        tier = getattr(obj, "tier", None)
        return getattr(tier, "code", None)

    class Meta:
        model = Cell
        fields = [
            "id",
            "uuid",
            "tier",
            "code",
            "full_address",
            "cell_type",
            "qr_code",
            "is_active",
            "pallet_id",
            "pallet_status",
            "containers_count",
            "capacity_limit",
            "section_code",
            "tier_code",
        ]


# ============================================================
# Поддоны и тара
# ============================================================
class PalletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pallet
        fields = [
            "id",
            "cell",
            "floor_room",
            "pallet_type",
            "capacity_override",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        cell = (
            attrs.get("cell")
            if "cell" in attrs
            else (self.instance.cell if self.instance else None)
        )
        floor_room = (
            attrs.get("floor_room")
            if "floor_room" in attrs
            else (self.instance.floor_room if self.instance else None)
        )
        if cell and floor_room:
            raise serializers.ValidationError(
                "Нельзя одновременно указывать cell и floor_room."
            )
        return attrs


class ContainerSerializer(serializers.ModelSerializer):
    comment_template_text = serializers.CharField(
        source="comment_template.text", read_only=True, default=None,
    )
    draft_site_name = serializers.CharField(
        source="draft_site.name", read_only=True, default=None,
    )
    draft_research_type_name = serializers.CharField(
        source="draft_research_type.name", read_only=True, default=None,
    )
    # c-6a: денормализация для Mobile — без отдельных Pull справочников.
    container_type_name = serializers.CharField(
        source="container_type.name", read_only=True,
    )
    floor_room_name = serializers.CharField(
        source="floor_room.name", read_only=True, default=None,
    )
    floor_place_id = serializers.IntegerField(
        source="floor_place.id", read_only=True, default=None,
    )
    floor_level = serializers.IntegerField(required=False, allow_null=True, default=None)
    floor_address = serializers.SerializerMethodField()
    cell_id = serializers.IntegerField(
        source="pallet.cell_id", read_only=True, default=None,
    )
    cell_full_address = serializers.CharField(
        source="pallet.cell.full_address", read_only=True, default=None,
    )
    # c-2.x-lifecycle-3: преемственность (родительская тара).
    parent_container_number = serializers.CharField(
        source="parent_container.container_number",
        read_only=True,
        default=None,
    )
    # c-2.x-lab-portal-1: где сейчас тара (человеко-читаемо).
    current_holder = serializers.SerializerMethodField()
    # 2f-17b: статус последней не-CANCELLED партии печати.
    # None — тара не в активной партии.
    print_batch_status = serializers.SerializerMethodField()

    class Meta:
        model = Container
        fields = [
            "id",
            "uuid",
            "container_number",
            "container_type",
            "container_type_name",
            "qr_code",
            "pallet",
            "cell_id",
            "cell_full_address",
            "floor_room",
            "floor_room_name",

            "floor_place",
            "floor_place_id",

            "floor_level",
            "floor_address",
            "position_on_pallet",
            "status",
            "comment",
            "comment_template",
            "comment_template_text",
            "draft_site",
            "draft_site_name",
            "draft_research_type",
            "draft_research_type_name",
            "draft_work_order_coded",
            "draft_work_order_incoming",
            "label_printed_at",
            "parent_container",
            "parent_container_number",
            "current_holder",
            "print_batch_status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "uuid",
            "created_at",
            "label_printed_at",
            "container_type_name",
            "floor_room_name",
            "cell_id",
            "cell_full_address",
            "floor_address",
            "parent_container_number",
            "current_holder",
            "print_batch_status",
            "updated_at",
        ]

    def get_floor_address(self, obj) -> str | None:
        """Адрес напольного хранения: Комната / Зона / Ряд / Стопка / Ярус."""
        place = getattr(obj, "floor_place", None)
        if place is None:
            return None
        row = place.row
        zone = row.zone
        return f"{zone.room.name} / {zone.code} / {row.code} / {place.code} / {obj.floor_level}"

    def get_current_holder(self, obj) -> str:
        """Где сейчас тара (c-2.x-lab-portal-1)."""
        from apps.picking.models import Shipment
        status = obj.status
        if status == Container.STATUS_DISPOSED:
            return "Утилизирована"
        if status in (
            Container.STATUS_ACTIVE,
            Container.STATUS_PENDING_FILLING,
            Container.STATUS_PENDING_PLACEMENT,
        ):
            return "У нас на складе"
        if status == Container.STATUS_ISSUED:
            # У лаборатории — последний OUTBOUND с этой тарой.
            last = (
                obj.shipment_items
                .filter(shipment__direction=Shipment.DIRECTION_OUTBOUND)
                .select_related("shipment__laboratory")
                .order_by("-shipment__sent_at")
                .first()
            )
            if last and last.shipment.laboratory:
                return f"У лаборатории {last.shipment.laboratory.name}"
            return "У лаборатории"
        if status == Container.STATUS_IN_TRANSIT:
            # В пути — либо OUTBOUND (едет к лаборатории), либо INBOUND (обратно).
            last_out = (
                obj.shipment_items
                .filter(shipment__direction=Shipment.DIRECTION_OUTBOUND)
                .select_related("shipment__laboratory")
                .order_by("-shipment__sent_at")
                .first()
            )
            if last_out and last_out.shipment.laboratory:
                return f"В пути к {last_out.shipment.laboratory.name}"
            return "В пути"
        return "—"

    def get_print_batch_status(self, obj) -> str | None:
        """
        Статус последней не-CANCELLED партии, в которую входит тара.
        None — тара не в активной партии.

        При наличии prefetch `active_print_items` (см. views.py)
        используется кэш, без N+1. Иначе — точечный запрос.
        """
        items = getattr(obj, "active_print_items", None)
        if items is not None:
            return items[0].batch.status if items else None

        # Fallback (одиночный запрос без prefetch)
        item = (
            PrintBatchItem.objects
            .filter(container=obj)
            .exclude(batch__status="CANCELLED")
            .select_related("batch")
            .order_by("-batch__created_at")
            .first()
        )
        return item.batch.status if item else None

    def validate(self, attrs):
        pallet = (
            attrs.get("pallet")
            if "pallet" in attrs
            else (self.instance.pallet if self.instance else None)
        )
        floor_room = (
            attrs.get("floor_room")
            if "floor_room" in attrs
            else (self.instance.floor_room if self.instance else None)
        )
        if pallet and floor_room:
            raise serializers.ValidationError(
                "Нельзя одновременно указывать pallet и floor_room."
            )
        return attrs


# ============================================================
# Bulk create — создание тары-заготовки
# ============================================================
class BulkContainerSerializer(serializers.Serializer):
    # offline-uuid-1: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    container_number = serializers.CharField(
        max_length=100,
        required=False,
        allow_null=True,
        allow_blank=True,
        default=None,
    )
    container_type_id = serializers.IntegerField(min_value=1)

    def validate_container_number(self, value):
        if value is None:
            return None
        value = (value or "").strip()
        return value or None

    def validate_container_type_id(self, value):
        if not ContainerType.objects.filter(pk=value).exists():
            raise serializers.ValidationError(
                f"Тип тары #{value} не найден."
            )
        return value


class BulkCreateSerializer(serializers.Serializer):
    containers = BulkContainerSerializer(many=True, allow_empty=False)
    draft_site_id = serializers.IntegerField(
        min_value=1, required=False, allow_null=True, default=None,
    )
    draft_research_type_id = serializers.IntegerField(
        min_value=1, required=False, allow_null=True, default=None,
    )
    draft_work_order_coded = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default="",
    )
    draft_work_order_incoming = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default="",
    )

    def validate_draft_site_id(self, value):
        if value is None:
            return None
        from apps.samples.catalogs import Site
        if not Site.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Участок #{value} не найден.")
        return value

    def validate_draft_research_type_id(self, value):
        if value is None:
            return None
        from apps.samples.catalogs import ResearchType
        if not ResearchType.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Тип исследования #{value} не найден.")
        return value

    def validate_containers(self, value):
        nums = [
            c["container_number"]
            for c in value
            if c.get("container_number")
        ]
        if len(set(nums)) != len(nums):
            raise serializers.ValidationError(
                "Номера тары в запросе не уникальны."
            )
        return value


# ============================================================
# Fill samples — заполнение существующей тары пробами
# ============================================================
class BulkSampleGroupSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=50)
    middle = serializers.CharField(max_length=50)
    sequence_from = serializers.IntegerField(min_value=1)
    sequence_to = serializers.IntegerField(min_value=1)
    sequence_digits = serializers.IntegerField(
        min_value=1, max_value=6, default=3,
        help_text="Сколько цифр в sequence (по умолчанию 3: 001, 002, ...).",
    )
    well_name = serializers.CharField(
        max_length=200, required=False, allow_null=True, allow_blank=True,
        help_text="Имя скважины. NULL — не создавать Well.",
    )
    status = serializers.ChoiceField(
        choices=[("NORMAL", "Обычная"), ("SELECTED", "Выбрана")],
        default="NORMAL",
        required=False,
        help_text="Статус создаваемых проб."
    )

    def validate(self, attrs):
        if attrs["sequence_from"] > attrs["sequence_to"]:
            raise serializers.ValidationError(
                "sequence_from не может быть больше sequence_to."
            )
        count = attrs["sequence_to"] - attrs["sequence_from"] + 1
        if count > 1000:
            raise serializers.ValidationError(
                "Слишком большой диапазон (>1000 проб в одной группе)."
            )
        return attrs


class FillSamplesSerializer(serializers.Serializer):
    container_number = serializers.CharField(
        max_length=100,
        required=False,
        allow_null=True,
        allow_blank=True,
        default=None,
    )
    work_order_coded = serializers.CharField(max_length=100)
    work_order_incoming = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default="",
    )
    research_type_id = serializers.IntegerField(min_value=1)
    site_id = serializers.IntegerField(
        min_value=1, required=False, allow_null=True, default=None,
    )
    sample_groups = BulkSampleGroupSerializer(many=True, allow_empty=False)
    # offline-uuid-4г: оп-ид операции заполнения (идемпотентность).
    op_id = serializers.UUIDField(required=False, allow_null=True, default=None)

    def validate_container_number(self, value):
        if value is None:
            return None
        value = (value or "").strip()
        return value or None

    def validate_work_order_coded(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Номер зашифрованного Н/З обязателен.")
        return value

    def validate_research_type_id(self, value):
        from apps.samples.catalogs import ResearchType
        if not ResearchType.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Тип исследования #{value} не найден.")
        return value

    def validate_site_id(self, value):
        if value is None:
            return None
        from apps.samples.catalogs import Site
        if not Site.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Участок #{value} не найден.")
        return value


# ============================================================
# Create in cell — создание и заполнение тары в ячейке (2f-12a)
# ============================================================
class CreateInCellSerializer(serializers.Serializer):
    """Входной сериализатор для POST /storage/containers/create-in-cell/."""

    cell_id = serializers.IntegerField(min_value=1)
    container_type_id = serializers.IntegerField(min_value=1)
    container_number = serializers.CharField(
        max_length=100, required=False, allow_null=True, allow_blank=True, default=None
    )
    work_order_coded = serializers.CharField(max_length=100)
    work_order_incoming = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default=""
    )
    research_type_id = serializers.IntegerField(min_value=1)
    site_id = serializers.IntegerField(
        min_value=1, required=False, allow_null=True, default=None
    )
    sample_groups = BulkSampleGroupSerializer(many=True, allow_empty=False)

    def validate_cell_id(self, value):
        if not Cell.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError(f"Ячейка #{value} не найдена или неактивна.")
        return value

    def validate_container_type_id(self, value):
        if not ContainerType.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Тип тары #{value} не найден.")
        return value

    def validate_research_type_id(self, value):
        from apps.samples.catalogs import ResearchType
        if not ResearchType.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Тип исследования #{value} не найден.")
        return value

    def validate_site_id(self, value):
        if value is None:
            return None
        from apps.samples.catalogs import Site
        if not Site.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f"Участок #{value} не найден.")
        return value

class ZoneSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4д: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    class Meta:
        model = Zone
        fields = ["id", "uuid", "room", "code", "name", "qr_code", "description"]


class ZoneRowSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4д: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    class Meta:
        model = ZoneRow
        fields = ["id", "uuid", "zone", "code", "orientation", "qr_code", "description"]


class FloorPlaceSerializer(UuidIdempotentCreateMixin, serializers.ModelSerializer):
    # offline-uuid-4д: клиентский UUID (идемпотентное создание).
    uuid = serializers.UUIDField(required=False, allow_null=True, default=None)
    class Meta:
        model = FloorPlace
        fields = ["id", "uuid", "row", "code", "description"]
