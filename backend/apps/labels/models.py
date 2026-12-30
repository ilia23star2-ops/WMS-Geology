"""
Модели приложения labels.
"""

from django.conf import settings
from django.db import models


class PrintBatch(models.Model):
    """
    Партия печати — «корзина» тар, подготовленная к массовой
    печати.
    """

    PRINT_TYPE_LABELS = "LABELS"
    PRINT_TYPE_QR_ONLY = "QR_ONLY"
    PRINT_TYPE_CHOICES = [
        (PRINT_TYPE_LABELS, "Этикетки"),
        (PRINT_TYPE_QR_ONLY, "Только QR"),
    ]

    STATUS_DRAFT = "DRAFT"
    STATUS_READY = "READY"
    STATUS_PRINTED = "PRINTED"
    STATUS_CANCELLED = "CANCELLED"
    STATUS_CHOICES = [
        (STATUS_DRAFT, "Черновик"),
        (STATUS_READY, "Готов к печати"),
        (STATUS_PRINTED, "Напечатан"),
        (STATUS_CANCELLED, "Отменён"),
    ]

    batch_number = models.CharField(
        max_length=100,
        unique=True,
        help_text="Системный номер партии печати, например ПЕЧ-2026-001.",
    )
    name = models.CharField(
        max_length=200,
        blank=True,
        default="",
        verbose_name="Название партии",
        help_text="Произвольное название (например: «Для лаборатории А»).",
    )
    print_type = models.CharField(
        max_length=20,
        choices=PRINT_TYPE_CHOICES,
        default=PRINT_TYPE_LABELS,
        help_text="Что печатаем: полные этикетки или только QR.",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_print_batches",
        help_text="Кто создал партию печати.",
    )
    printed_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Когда партия была напечатана.",
    )
    printed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="printed_print_batches",
        help_text="Кто напечатал партию.",
    )
    total_items = models.IntegerField(
        default=0,
        help_text="Сколько тар в партии (снимок на момент печати).",
    )
    total_pages = models.IntegerField(
        default=0,
        help_text="Сколько листов A4 требуется (снимок на момент печати).",
    )
    comment = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Партия печати"
        verbose_name_plural = "Партии печати"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        if self.name:
            return f"{self.batch_number} ({self.name})"
        return self.batch_number


def _exactly_one_target_q() -> models.Q:
    """Q-условие: ровно одна из пяти целей не NULL (print-batch-topology)."""
    targets = ("container", "cell", "section", "zone", "zone_row")
    combos = []
    for i, name in enumerate(targets):
        kwargs = {f"{t}__isnull": (j != i) for j, t in enumerate(targets)}
        combos.append(models.Q(**kwargs))
    condition = combos[0]
    for extra in combos[1:]:
        condition = condition | extra
    return condition


class PrintBatchItem(models.Model):
    """
    Элемент партии печати — одна цель в корзине.

    print-batch-topology: цель — тара ИЛИ ячейка/секция/зона/ряд.
    Ровно одна из пяти ссылок не NULL (constraint на уровне БД).
    """

    batch = models.ForeignKey(
        PrintBatch,
        on_delete=models.CASCADE,
        related_name="items",
    )
    container = models.ForeignKey(
        "storage.Container",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="print_batch_items",
        help_text="Тара; NULL — цель топологии (print-batch-topology).",
    )
    cell = models.ForeignKey(
        "storage.Cell",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="print_batch_items",
        help_text="Ячейка топологии (QR).",
    )
    section = models.ForeignKey(
        "storage.Section",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="print_batch_items",
        help_text="Секция топологии (QR).",
    )
    zone = models.ForeignKey(
        "storage.Zone",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="print_batch_items",
        help_text="Зона напольного хранения (QR).",
    )
    zone_row = models.ForeignKey(
        "storage.ZoneRow",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="print_batch_items",
        help_text="Ряд зоны напольного хранения (QR).",
    )
    position = models.IntegerField(
        default=0,
        help_text="Порядок элементов в партии (для стабильной раскладки).",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Элемент партии печати"
        verbose_name_plural = "Элементы партии печати"
        ordering = ["batch", "position", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["batch", "container"],
                name="print_batch_item_unique_batch_container",
            ),
            models.UniqueConstraint(
                fields=["batch", "cell"],
                name="print_batch_item_unique_batch_cell",
            ),
            models.UniqueConstraint(
                fields=["batch", "section"],
                name="print_batch_item_unique_batch_section",
            ),
            models.UniqueConstraint(
                fields=["batch", "zone"],
                name="print_batch_item_unique_batch_zone",
            ),
            models.UniqueConstraint(
                fields=["batch", "zone_row"],
                name="print_batch_item_unique_batch_zone_row",
            ),
            models.CheckConstraint(
                condition=_exactly_one_target_q(),
                name="print_batch_item_exactly_one_target",
            ),
        ]

    @property
    def target_type(self) -> str:
        """Тип цели: CONTAINER / CELL / SECTION / ZONE / ZONE_ROW."""
        if self.container_id:
            return "CONTAINER"
        if self.cell_id:
            return "CELL"
        if self.section_id:
            return "SECTION"
        if self.zone_id:
            return "ZONE"
        if self.zone_row_id:
            return "ZONE_ROW"
        return ""

    @property
    def target_label(self) -> str:
        """Человекочитаемая подпись цели (адрес топологии / номер тары)."""
        if self.container_id:
            return self.container.container_number or f"Тара #{self.container_id}"
        if self.cell_id:
            return self.cell.full_address
        if self.section_id:
            s = self.section
            return f"{s.rack.room.name} / {s.rack.code} / {s.code}"
        if self.zone_id:
            return str(self.zone)
        if self.zone_row_id:
            return str(self.zone_row)
        return ""

    def __str__(self) -> str:
        return f"{self.batch.batch_number} / {self.target_label}"