"""API-гравитация стопки (floor-stack-gravity): удаление/уход тары опускает верхние."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.storage.models import Container, ContainerType, FloorPlace, Room, Zone, ZoneRow


@pytest.fixture
def api(db):
    user = get_user_model().objects.create_superuser("fg", "fg@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def place(db):
    room = Room.objects.create(name="Z")
    zone = Zone.objects.create(room=room, code="Z1")
    row = ZoneRow.objects.create(zone=zone, code="R1")
    return FloorPlace.objects.create(row=row, code=1)


@pytest.fixture
def stack(place):
    ctype = ContainerType.objects.create(name="T")
    return [
        Container.objects.create(container_type=ctype, floor_place=place, floor_level=l)
        for l in (1, 2, 3)
    ]


def _levels(place):
    return list(
        Container.objects.filter(floor_place=place).order_by("floor_level").values_list("floor_level", flat=True)
    )


def test_delete_middle_drops_upper(api, place, stack):
    resp = api.delete(reverse("container-detail", args=[stack[1].id]))
    assert resp.status_code == 204
    assert _levels(place) == [1, 2]


def test_delete_top_moves_nothing(api, place, stack):
    resp = api.delete(reverse("container-detail", args=[stack[2].id]))
    assert resp.status_code == 204
    assert _levels(place) == [1, 2]


def test_move_middle_off_place_drops_upper(api, place, stack):
    resp = api.patch(reverse("container-detail", args=[stack[1].id]), {"floor_place": None}, format="json")
    assert resp.status_code == 200
    assert _levels(place) == [1, 2]
