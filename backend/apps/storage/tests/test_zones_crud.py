"""CRUD рядов/стопок: защита удаления при таре (zones-crud-tree)."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.storage.models import Container, ContainerType, FloorPlace, Room, Zone, ZoneRow


@pytest.fixture
def api(db):
    user = get_user_model().objects.create_superuser("zc", "zc@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def row(db):
    room = Room.objects.create(name="Z")
    zone = Zone.objects.create(room=room, code="Z1")
    return ZoneRow.objects.create(zone=zone, code="R1")


@pytest.fixture
def place(row):
    return FloorPlace.objects.create(row=row, code=1)


@pytest.fixture
def container(place):
    ctype = ContainerType.objects.create(name="T")
    return Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
        status=Container.STATUS_ACTIVE,
    )


def test_delete_place_with_container_409(api, place, container):
    resp = api.delete(reverse("floor-place-detail", args=[place.id]))
    assert resp.status_code == 409
    assert FloorPlace.objects.filter(pk=place.id).exists()


def test_delete_place_force_removes_container(api, place, container):
    resp = api.delete(reverse("floor-place-detail", args=[place.id]) + "?force=true")
    assert resp.status_code == 204
    assert not Container.objects.filter(pk=container.id).exists()


def test_delete_empty_place_204(api, place):
    resp = api.delete(reverse("floor-place-detail", args=[place.id]))
    assert resp.status_code == 204


def test_delete_row_with_container_409(api, row, place, container):
    resp = api.delete(reverse("zone-row-detail", args=[row.id]))
    assert resp.status_code == 409
    assert ZoneRow.objects.filter(pk=row.id).exists()


def test_delete_row_force_cascades(api, row, place, container):
    resp = api.delete(reverse("zone-row-detail", args=[row.id]) + "?force=true")
    assert resp.status_code == 204
    assert not FloorPlace.objects.filter(pk=place.id).exists()
    assert not Container.objects.filter(pk=container.id).exists()


def test_update_row_and_place(api, row, place):
    resp = api.patch(reverse("zone-row-detail", args=[row.id]), {"code": "R2", "description": "ряд"}, format="json")
    assert resp.status_code == 200
    row.refresh_from_db()
    assert row.code == "R2"
    assert row.description == "ряд"
    resp = api.patch(reverse("floor-place-detail", args=[place.id]), {"code": 5, "description": "стопка"}, format="json")
    assert resp.status_code == 200
    place.refresh_from_db()
    assert place.code == 5
    scheme = api.get(reverse("zone-scheme", args=[row.zone_id]))
    assert scheme.status_code == 200
    assert scheme.json()["rows"][0]["places"][0]["description"] == "стопка"
