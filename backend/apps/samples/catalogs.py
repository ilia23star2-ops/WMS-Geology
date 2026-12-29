"""
Справочники приложения samples.

- ResearchType — тип исследования (ШЛ, ХА, ИЗ).
- Site — участок (с паттернами распознавания).
- Organization — организация-отправитель проб (префиксы проб).

Импортируются в models.py для регистрации Django.
"""

import uuid

from django.core.validators import RegexValidator
from django.db import models


class ResearchType(models.Model):
    """Тип лабораторного исследования."""

    # offline-uuid-4: клиентский UUID для офлайн-создания без remap.
    uuid = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
        help_text="UUID записи. Клиент может задать свой при создании; повтор идемпотентен.",
    )

    code = models.CharField(
        max_length=20,
        unique=True,
        help_text="Короткий код: ШЛ, ХА, ИЗ.",
    )
    name = models.CharField(
        max_length=100,
        help_text="Полное название: «Шлифы», «Хим. анализ».",
    )
    match_patterns = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            'Слова поиска для распознавания типа исследования. '
            'Пример: ["шлиф", "шлифы"].'
        ),
    )
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(
        default=True,
        help_text="Устаревшие скрываются из выпадающих списков.",
    )

    class Meta:
        verbose_name = "Тип исследования"
        verbose_name_plural = "Типы исследования"
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} — {self.name}"


class Site(models.Model):
    """Участок отбора проб."""

    # offline-uuid-4: клиентский UUID для офлайн-создания без remap.
    uuid = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
        help_text="UUID записи. Клиент может задать свой при создании; повтор идемпотентен.",
    )

    code = models.CharField(
        max_length=50,
        unique=True,
        validators=[
            RegexValidator(
                r"^[A-Za-zА-Яа-яЁё0-9-]+\Z",
                "Код участка: только буквы, цифры и дефис (например 12-Тест).",
            )
        ],
        help_text="Код участка: 12-Тест — префикс перед номером Н/З.",
    )
    name = models.CharField(
        max_length=200,
        help_text="Полное название: «Тестовый участок».",
    )
    match_patterns = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            'Паттерны для распознавания Н/З. '
            'Пример: ["TST", "Тест"].'
        ),
    )
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    organizations = models.ManyToManyField(
        "Organization",
        blank=True,
        related_name="sites",
        help_text="Организации, работающие на участке (общий список).",
    )
    research_types = models.ManyToManyField(
        "ResearchType",
        blank=True,
        related_name="sites",
        help_text="Типы исследования, вероятные для участка (общий список).",
    )

    class Meta:
        verbose_name = "Участок"
        verbose_name_plural = "Участки"
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} — {self.name}"


class Organization(models.Model):
    """Организация-отправитель проб."""

    # offline-uuid-4: клиентский UUID для офлайн-создания без remap.
    uuid = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
        help_text="UUID записи. Клиент может задать свой при создании; повтор идемпотентен.",
    )

    code = models.CharField(
        max_length=50,
        unique=True,
        help_text="Код организации: ЛАБ-1.",
    )
    name = models.CharField(
        max_length=200,
        help_text="Полное название: «Организация 1».",
    )
    prefixes = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            'Префиксы проб. Пример: ["TAA-A", "TAA-B"].'
        ),
    )
    description = models.TextField(blank=True, default="")
    sort_order = models.IntegerField(default=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Организация"
        verbose_name_plural = "Организации"
        ordering = ["sort_order", "code"]

    def __str__(self) -> str:
        return f"{self.code} — {self.name}"