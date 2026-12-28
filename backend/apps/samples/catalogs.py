"""
Справочники приложения samples.

- ResearchType — тип исследования (ШЛ, ХА, ИЗ).
- Site — участок (с паттернами распознавания).
- Organization — организация-отправитель проб (префиксы проб).

Импортируются в models.py для регистрации Django.
"""

import uuid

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
    description = models.TextField(blank=True, default="")
    sort_order = models.IntegerField(
        default=100,
        help_text="Порядок в списках (меньше — выше).",
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Устаревшие скрываются из выпадающих списков.",
    )

    class Meta:
        verbose_name = "Тип исследования"
        verbose_name_plural = "Типы исследования"
        ordering = ["sort_order", "code"]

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
        help_text="Код участка: TST, СЕВ.",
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
    sort_order = models.IntegerField(default=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Участок"
        verbose_name_plural = "Участки"
        ordering = ["sort_order", "code"]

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

# deprecated-alias: снять в П1b1 (orgs-rework), когда serializers/views/admin перейдут на Organization.
Laboratory = Organization
