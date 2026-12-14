"""3.x-migration: пакетная сверка номеров проб с БД (check-existing)."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth.models import User

from apps.samples.catalogs import ResearchType
from apps.samples.models import Sample
from apps.storage.models import Container, ContainerType


@pytest.fixture
def auth_client(db):
    user = User.objects.create_user(username="check_existing", password="x")
    user.is_superuser = True
    user.save()
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def env(db):
    rt = ResearchType.objects.create(code="ХА", name="Химанализ")
    rt2 = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    ct = ContainerType.objects.create(name="Ящик")
    c = Container.objects.create(
        container_number="A-100",
        container_type=ct,
        status=Container.STATUS_PENDING_FILLING,
    )
    s1 = Sample.objects.create(sample_number="KBS114012119", research_type=rt, container=c)
    s2 = Sample.objects.create(sample_number="KBS114012119", research_type=rt2, container=c)
    s3 = Sample.objects.create(sample_number="KBS114012120", research_type=rt, container=c)
    return rt, rt2, c, s1, s2, s3


def test_check_existing_returns_matches(auth_client, env):
    resp = auth_client.post(
        "/api/v1/samples/check-existing/",
        {"numbers": ["KBS114012119", "KBS999"]},
        format="json",
    )
    assert resp.status_code == 200
    body = resp.json()["existing"]
    assert {e["sample_number"] for e in body} == {"KBS114012119"}
    assert len(body) == 2  # номер не уникален: два типа исследования


def test_check_existing_filter_research_type(auth_client, env):
    rt, rt2, c, s1, s2, s3 = env
    resp = auth_client.post(
        "/api/v1/samples/check-existing/",
        {"numbers": ["KBS114012119"], "research_type": rt.pk},
        format="json",
    )
    assert resp.status_code == 200
    assert [e["id"] for e in resp.json()["existing"]] == [s1.pk]


def test_check_existing_empty_numbers(auth_client, env):
    resp = auth_client.post("/api/v1/samples/check-existing/", {"numbers": []}, format="json")
    assert resp.status_code == 200
    assert resp.json()["existing"] == []


def test_check_existing_bad_payload(auth_client, env):
    resp = auth_client.post("/api/v1/samples/check-existing/", {"numbers": "KBS1"}, format="json")
    assert resp.status_code == 400


def test_check_existing_skips_disposed(auth_client, env):
    rt, rt2, c, s1, s2, s3 = env
    s3.status = Sample.STATUS_DISPOSED
    s3.save()
    resp = auth_client.post("/api/v1/samples/check-existing/", {"numbers": ["KBS114012120"]}, format="json")
    assert resp.json()["existing"] == []