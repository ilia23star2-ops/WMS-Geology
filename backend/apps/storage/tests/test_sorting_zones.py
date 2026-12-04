"""Помощник размещения: кандидаты-стопки (sorting-helper-zones)."""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.samples.catalogs import ResearchType, Site
from apps.storage.models import Container, ContainerType, FloorPlace, Room, Zone, ZoneRow


@pytest.fixture
def api(db):
    user = get_user_model().objects.create_superuser("sz", "sz@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def place(db):
    room = Room.objects.create(name="B4")
    zone = Zone.objects.create(room=room, code="Z1")
    row = ZoneRow.objects.create(zone=zone, code="1")
    return FloorPlace.objects.create(row=row, code=1)


@pytest.fixture
def keys(db):
    return Site.objects.create(name="У"), ResearchType.objects.create(name="ICP")


def _container(place, keys, status, level=1):
    ctype = ContainerType.objects.create(name="T")
    return Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=level,
        status=status, draft_site=keys[0], draft_research_type=keys[1],
        draft_work_order_coded="TST001",
    )


def test_floor_suggestion_match_and_free_level(api, place, keys):
    _container(place, keys, Container.STATUS_ACTIVE, level=2)
    pending = _container(place, keys, Container.STATUS_PENDING_PLACEMENT, level=None)
    resp = api.get(f"/api/v1/storage/containers/suggest-placement/?container_ids={pending.id}")
    assert resp.status_code == 200
    floors = resp.json()["floor_suggestions"]
    assert floors[0]["place_id"] == place.id
    assert floors[0]["free_level"] == 3
    assert "Совпадения" in floors[0]["reason"]
    assert resp.json()["suggestions"] is not None


def test_floor_empty_place_reason(api, place, keys):
    pending = _container(place, keys, Container.STATUS_PENDING_PLACEMENT, level=None)
    resp = api.get(f"/api/v1/storage/containers/suggest-placement/?container_ids={pending.id}")
    floors = resp.json()["floor_suggestions"]
    assert floors[0]["free_level"] == 1
    assert floors[0]["reason"] == "Стопка свободна"


def test_floor_suggestions_empty_ids(api):
    resp = api.get("/api/v1/storage/containers/suggest-placement/?container_ids=")
    assert resp.status_code in (200, 400)
