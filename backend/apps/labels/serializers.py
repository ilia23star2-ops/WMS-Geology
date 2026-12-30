"""
Сериализаторы приложения labels.
"""

from rest_framework import serializers

from apps.storage.models import Cell, Container, Rack, Section, Zone, ZoneRow

from .models import PrintBatch, PrintBatchItem


class PrintBatchItemSerializer(serializers.ModelSerializer):
    """Элемент партии печати. Цель read-only: тара или топология."""

    container_number = serializers.SerializerMethodField()
    target_type = serializers.CharField(read_only=True)
    target_label = serializers.CharField(read_only=True)

    class Meta:
        model = PrintBatchItem
        fields = [
            "id",
            "container",
            "container_number",
            "cell",
            "section",
            "zone",
            "zone_row",
            "target_type",
            "target_label",
            "position",
            "created_at",
        ]
        read_only_fields = ["created_at"]

    def get_container_number(self, obj):
        # print-batch-topology: у целей топологии container = NULL.
        return obj.container.container_number if obj.container_id else None


class PrintBatchSerializer(serializers.ModelSerializer):
    """
    Партия печати.
    """

    items = PrintBatchItemSerializer(many=True, read_only=True)

    status_display = serializers.CharField(
        source="get_status_display", read_only=True,
    )
    print_type_display = serializers.CharField(
        source="get_print_type_display", read_only=True,
    )
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, default=None,
    )
    printed_by_username = serializers.CharField(
        source="printed_by.username", read_only=True, default=None,
    )

    class Meta:
        model = PrintBatch
        fields = [
            "id",
            "batch_number",
            "name",
            "print_type",
            "print_type_display",
            "status",
            "status_display",
            "created_by",
            "created_by_username",
            "printed_by",
            "printed_by_username",
            "printed_at",
            "total_items",
            "total_pages",
            "comment",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "batch_number",
            "status",
            "printed_at",
            "printed_by",
            "printed_by_username",
            "total_items",
            "total_pages",
            "created_at",
            "updated_at",
        ]


class AddContainersSerializer(serializers.Serializer):
    """
    Входной сериализатор для action `add-containers`.
    """

    container_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        allow_empty=False,
        help_text="Список ID тар для добавления.",
    )

    def validate_container_ids(self, value):
        if len(set(value)) != len(value):
            raise serializers.ValidationError(
                "Список container_ids содержит дубликаты."
            )
        existing = set(
            Container.objects.filter(pk__in=value).values_list("id", flat=True)
        )
        missing = sorted(set(value) - existing)
        if missing:
            raise serializers.ValidationError(
                f"Тары не найдены: {missing}."
            )
        return value


class AddTargetsSerializer(serializers.Serializer):
    """
    Входной сериализатор для action `add-targets` (print-batch-topology).

    Цели топологии: стеллажи раскрываются в активные ячейки,
    списки дедуплицируются. Повторы с уже добавленными в партию
    пропускаются на уровне view (идемпотентное добавление).
    """

    rack_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False, default=list,
        help_text="Стеллажи: раскрываются во все активные ячейки.",
    )
    cell_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False, default=list,
        help_text="Ячейки (QR).",
    )
    section_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False, default=list,
        help_text="Секции (QR).",
    )
    zone_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False, default=list,
        help_text="Зоны напольного хранения (QR).",
    )
    zone_row_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False, default=list,
        help_text="Ряды зон (QR).",
    )

    def validate(self, data):
        lists = {
            key: list(dict.fromkeys(data.get(key) or []))
            for key in (
                "rack_ids", "cell_ids", "section_ids",
                "zone_ids", "zone_row_ids",
            )
        }
        if not any(lists.values()):
            raise serializers.ValidationError(
                "Укажите хотя бы один список: rack_ids, cell_ids, "
                "section_ids, zone_ids, zone_row_ids."
            )

        checks = (
            ("rack_ids", Rack, "Стеллажи"),
            ("cell_ids", Cell, "Ячейки"),
            ("section_ids", Section, "Секции"),
            ("zone_ids", Zone, "Зоны"),
            ("zone_row_ids", ZoneRow, "Ряды"),
        )
        for key, model, label in checks:
            ids = lists[key]
            if not ids:
                continue
            existing = set(
                model.objects.filter(pk__in=ids).values_list("id", flat=True)
            )
            missing = sorted(set(ids) - existing)
            if missing:
                raise serializers.ValidationError(
                    f"{label} не найдены: {missing}."
                )

        # Раскрытие стеллажей: активные ячейки, порядок по адресу.
        rack_cells = []
        if lists["rack_ids"]:
            rack_cells = list(
                Cell.objects
                .filter(
                    tier__section__rack_id__in=lists["rack_ids"],
                    is_active=True,
                )
                .order_by("full_address")
                .values_list("id", flat=True)
            )
        merged = list(dict.fromkeys(rack_cells + lists["cell_ids"]))
        if (
            lists["rack_ids"] and not merged
            and not (lists["section_ids"] or lists["zone_ids"]
                     or lists["zone_row_ids"])
        ):
            raise serializers.ValidationError(
                "В выбранных стеллажах нет активных ячеек."
            )
        lists["cell_ids"] = merged
        return lists