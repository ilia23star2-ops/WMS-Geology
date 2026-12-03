"""API напольных зон (zones-backend-api)."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.storage.models import (
    Container,
    ContainerType,
    FloorPlace,
    Room,
    Zone,
    ZoneRow,
)


@pytest.fixture
def api(db):
    user = get_user_model().objects.create_user(
        username="z", password="z", is_staff=True,
    )
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def admin_api(db):
    user = get_user_model().objects.create_superuser(
        "za", "za@x", "z",
    )
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def zone(db):
    room = Room.objects.create(name="Z")
    return Zone.objects.create(room=room, code="Z1")


@pytest.fixture
def row(zone):
    return ZoneRow.objects.create(zone=zone, code="R1")


@pytest.fixture
def place(row):
    return FloorPlace.objects.create(row=row, code=1)


def _items(data):
    return data if isinstance(data, list) else data.get("results", [])


def test_zones_list(api, zone):
    resp = api.get(reverse("zone-list"))
    assert resp.status_code == 200
    assert "Z1" in [i["code"] for i in _items(resp.json())]


def test_zone_rows_list(api, row):
    resp = api.get(reverse("zone-row-list"))
    assert resp.status_code == 200
    assert "horizontal" in [i["orientation"] for i in _items(resp.json())]


def test_zone_scheme_count(api, place):
    ctype = ContainerType.objects.create(name="T")
    Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
    )
    resp = api.get(reverse("zone-scheme", args=[place.row.zone.id]))
    assert resp.status_code == 200
    assert resp.json()["rows"][0]["places"][0]["count"] == 1


def test_zone_scheme_levels(api, place):
    ctype = ContainerType.objects.create(name="T")
    Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=2,
    )
    resp = api.get(reverse("zone-scheme", args=[place.row.zone.id]))
    assert resp.json()["rows"][0]["places"][0]["levels"][0]["level"] == 2




def test_zone_scheme_level_nz(api, place):
    ctype = ContainerType.objects.create(name="T")
    Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
        draft_work_order_coded="NZ1",
    )
    resp = api.get(reverse("zone-scheme", args=[place.row.zone.id]))
    assert resp.json()["rows"][0]["places"][0]["levels"][0]["nz"] == "NZ1"


def test_zone_scheme_level_number(api, place):
    ctype = ContainerType.objects.create(name="T")
    Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
        container_number="7",
    )
    resp = api.get(reverse("zone-scheme", args=[place.row.zone.id]))
    assert resp.json()["rows"][0]["places"][0]["levels"][0]["number"] == "7"


def test_create_container_floor_place(place):
    user = get_user_model().objects.create_superuser("za1", "za1@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    ctype = ContainerType.objects.create(name="T")
    resp = client.post(reverse("container-list"), {
        "container_type": ctype.id, "floor_place": place.id, "floor_level": 1,
    }, format="json")
    assert resp.status_code == 201
    assert resp.json()["floor_place_id"] == place.id
    assert resp.json()["floor_address"] == "Z / Z1 / R1 / 1 / 1"


def test_create_container_floor_level(place):
    user = get_user_model().objects.create_superuser("za2", "za2@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    ctype = ContainerType.objects.create(name="T")
    resp = client.post(reverse("container-list"), {
        "container_type": ctype.id, "floor_place": place.id, "floor_level": 3,
    }, format="json")
    assert resp.json()["floor_level"] == 3


def test_fill_samples_floor_placed_active_syncs_in_storage(place):
    from apps.samples.models import ResearchType, Sample
    user = get_user_model().objects.create_superuser("zc", "zc@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    ctype = ContainerType.objects.create(name="T")
    rt = ResearchType.objects.create(code="X", name="X")
    c = Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
        status=Container.STATUS_ACTIVE,
    )
    resp = client.post(reverse("container-fill-samples", args=[c.id]), {
        "work_order_coded": "NZ", "research_type_id": rt.id,
        "sample_groups": [{"prefix": "P", "middle": "001",
                      "sequence_from": 1, "sequence_to": 2, "sequence_digits": 3}],
    }, format="json")
    assert resp.status_code == 201
    assert c.samples.first().status == Sample.STATUS_IN_STORAGE
