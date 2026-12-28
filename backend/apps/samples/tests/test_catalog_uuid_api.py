"""offline-uuid-4: идемпотентное создание справочников по uuid."""

import uuid as uuid_lib

import pytest

from apps.samples.catalogs import Organization, ResearchType, Site
from apps.samples.serializers import (
    OrganizationSerializer,
    ResearchTypeSerializer,
    SiteSerializer,
)
from apps.storage.models import ContainerType
from apps.storage.serializers import ContainerTypeSerializer

pytestmark = pytest.mark.django_db


def _save(ser_class, payload):
    ser = ser_class(data=payload)
    ser.is_valid(raise_exception=True)
    return ser.save()


def test_research_type_repeat_uuid_idempotent():
    u = str(uuid_lib.uuid4())
    a = _save(ResearchTypeSerializer, {"code": "ШЛ", "name": "Шлифы", "uuid": u})
    b = _save(ResearchTypeSerializer, {"code": "ХА", "name": "Химанализ", "uuid": u})
    assert a.pk == b.pk
    assert ResearchType.objects.filter(uuid=u).count() == 1


def test_site_repeat_uuid_idempotent():
    u = str(uuid_lib.uuid4())
    a = _save(SiteSerializer, {"code": "TST", "name": "Тестовый", "uuid": u})
    b = _save(SiteSerializer, {"code": "SEV", "name": "Северный", "uuid": u})
    assert a.pk == b.pk


def test_laboratory_repeat_uuid_idempotent():
    u = str(uuid_lib.uuid4())
    a = _save(OrganizationSerializer, {"code": "LAB1", "name": "Лаб 1", "uuid": u})
    b = _save(OrganizationSerializer, {"code": "LAB2", "name": "Лаб 2", "uuid": u})
    assert a.pk == b.pk


def test_container_type_repeat_uuid_idempotent():
    u = str(uuid_lib.uuid4())
    a = _save(ContainerTypeSerializer, {"name": "Ящик", "uuid": u})
    b = _save(ContainerTypeSerializer, {"name": "Коробка", "uuid": u})
    assert a.pk == b.pk


def test_uuid_generated_and_returned():
    obj = _save(SiteSerializer, {"code": "NOUUID", "name": "Без uuid"})
    assert obj.uuid is not None
    assert SiteSerializer(obj).data["uuid"] == str(obj.uuid)

def test_catalog_identical_retry_idempotent():
    u = str(uuid_lib.uuid4())
    payload = {"code": "SAME", "name": "Участок", "uuid": u}
    a = _save(SiteSerializer, payload)
    b = _save(SiteSerializer, payload)  # идентичный code: не дубль и не 400
    assert a.pk == b.pk
    assert Site.objects.filter(uuid=u).count() == 1
