"""
Тесты справочников приложения samples.

Покрывают:
- ResearchType: код уникален, ordering, __str__, is_active.
- Site: код уникален, match_patterns (JSONB), ordering.
- Organization: код уникален, prefixes (JSONB), ordering.
"""

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError

from apps.samples.catalogs import Organization, ResearchType, Site


# ============================================================
# ResearchType
# ============================================================
def test_research_type_create(db):
    """ResearchType создаётся, __str__ содержит код и имя."""
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    assert rt.pk is not None
    assert "ШЛ" in str(rt)
    assert "Шлифы" in str(rt)
    assert rt.is_active is True


def test_research_type_code_unique(db):
    """Одинаковый код — ошибка."""
    ResearchType.objects.create(code="ШЛ", name="Шлифы")
    with pytest.raises(IntegrityError):
        ResearchType.objects.create(code="ШЛ", name="Другое")


def test_research_type_ordering_by_code(db):
    """Сортировка: code (1.155 — sort_order убран, fallback по code)."""
    ResearchType.objects.create(code="ХА", name="Хим")
    ResearchType.objects.create(code="ШЛ", name="Шлифы")
    ResearchType.objects.create(code="ИЗ", name="Изотопы")

    # Кириллица по правилам локали БД: «И» < «Х» < «Ш».
    codes = list(ResearchType.objects.values_list("code", flat=True))
    assert codes == ["ИЗ", "ХА", "ШЛ"]


def test_research_type_match_patterns_default_empty(db):
    """Слова поиска по умолчанию пустой список (research-types-rework)."""
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    assert rt.match_patterns == []


def test_research_type_is_active_default(db):
    """По умолчанию is_active=True."""
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    assert rt.is_active is True


# ============================================================
# Site
# ============================================================
def test_site_create_with_patterns(db):
    """Site создаётся с паттернами JSONB."""
    site = Site.objects.create(
        code="TST",
        name="Тестовый",
        match_patterns=["TST", "Тест"],
    )
    site.refresh_from_db()
    assert site.pk is not None
    assert site.match_patterns == ["TST", "Тест"]


def test_site_code_unique(db):
    Site.objects.create(code="TST", name="Тестовый")
    with pytest.raises(IntegrityError):
        Site.objects.create(code="TST", name="Другой")


def test_site_empty_patterns_allowed(db):
    """Пустой список паттернов — допустимо."""
    site = Site.objects.create(code="XXX", name="Без паттернов")
    assert site.match_patterns == []


def test_site_ordering(db):
    """Сортировка: code (1.155 — sort_order убран)."""
    Site.objects.create(code="СЕВ", name="Северный")
    Site.objects.create(code="TST", name="Тестовый")
    codes = list(Site.objects.values_list("code", flat=True))
    assert codes == ["TST", "СЕВ"]


def test_site_common_lists_m2m(db):
    """Общие списки участка: организации и типы исследования (sites-rework)."""
    org = Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    site = Site.objects.create(code="12-Тест", name="Участок 12-Тест")
    site.organizations.add(org)
    site.research_types.add(rt)
    assert list(site.organizations.values_list("code", flat=True)) == ["ЛАБ-1"]
    assert list(site.research_types.values_list("code", flat=True)) == ["ШЛ"]


def test_site_code_validator_rejects_spaces(db):
    """Код участка: пробелы/спецсимволы недопустимы (буквы/цифры/дефис)."""
    site = Site(code="12 Тест!", name="Плохой код")
    with pytest.raises(ValidationError):
        site.full_clean()


# ============================================================
# Organization
# ============================================================
def test_laboratory_create_with_prefixes(db):
    lab = Organization.objects.create(
        code="ЛАБ-1",
        name="Лаборатория 1",
        prefixes=["TAA-A", "TAA-B"],
    )
    lab.refresh_from_db()
    assert lab.pk is not None
    assert lab.prefixes == ["TAA-A", "TAA-B"]


def test_laboratory_code_unique(db):
    Organization.objects.create(code="ЛАБ-1", name="Лаб 1")
    with pytest.raises(IntegrityError):
        Organization.objects.create(code="ЛАБ-1", name="Другая")


def test_laboratory_empty_prefixes_allowed(db):
    lab = Organization.objects.create(code="ЛАБ-2", name="Лаб 2")
    assert lab.prefixes == []


def test_laboratory_str_contains_code_and_name(db):
    lab = Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")
    text = str(lab)
    assert "ЛАБ-1" in text
    assert "Лаборатория 1" in text