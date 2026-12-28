"""offline-uuid-4: UUID справочников."""

import pytest

from apps.samples.catalogs import Organization, ResearchType, Site
from apps.storage.models import ContainerType

pytestmark = pytest.mark.django_db


def test_research_type_uuid_distinct():
    a = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    b = ResearchType.objects.create(code="ХА", name="Химанализ")
    assert a.uuid and b.uuid and a.uuid != b.uuid


def test_site_uuid_distinct():
    a = Site.objects.create(code="TST", name="Тестовый")
    b = Site.objects.create(code="SEV", name="Северный")
    assert a.uuid and b.uuid and a.uuid != b.uuid


def test_laboratory_uuid_distinct():
    a = Organization.objects.create(code="LAB1", name="Лаб 1")
    b = Organization.objects.create(code="LAB2", name="Лаб 2")
    assert a.uuid and b.uuid and a.uuid != b.uuid


def test_container_type_uuid_distinct():
    a = ContainerType.objects.create(name="Ящик")
    b = ContainerType.objects.create(name="Коробка")
    assert a.uuid and b.uuid and a.uuid != b.uuid
