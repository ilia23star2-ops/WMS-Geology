"""PATCH тары синхронизирует статусы проб (sorting-helper-zones заход 3)."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.samples.catalogs import ResearchType
from apps.samples.models import Sample
from apps.storage.models import Container, ContainerType, FloorPlace, Room, Zone, ZoneRow


@pytest.fixture
def api(db):
    user = get_user_model().objects.create_superuser("ps", "ps@x", "z")
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def rt(db):
    return ResearchType.objects.create(name="ICP")


@pytest.fixture
def place(db):
    room = Room.objects.create(name="B4")
    zone = Zone.objects.create(room=room, code="Z1")
    row = ZoneRow.objects.create(zone=zone, code="1")
    return FloorPlace.objects.create(row=row, code=1)


@pytest.fixture
def container(db):
    ctype = ContainerType.objects.create(name="T")
    return Container.objects.create(
        container_type=ctype, status=Container.STATUS_PENDING_PLACEMENT,
    )


def test_patch_place_syncs_samples_to_storage(api, place, container, rt):
    Sample.objects.create(
        container=container, sample_number="S1", research_type=rt,
        status=Sample.STATUS_PENDING_PLACEMENT,
    )
    resp = api.patch(
        reverse("container-detail", args=[container.id]),
        {"floor_place": place.id, "floor_level": 1, "status": "ACTIVE"},
        format="json",
    )
    assert resp.status_code == 200
    assert container.samples.first().status == Sample.STATUS_IN_STORAGE


def test_patch_detach_syncs_samples_but_keeps_protected(api, place, container, rt):
    container.floor_place = place
    container.floor_level = 1
    container.status = Container.STATUS_ACTIVE
    container.save()
    Sample.objects.create(
        container=container, sample_number="S1", research_type=rt,
        status=Sample.STATUS_IN_STORAGE,
    )
    Sample.objects.create(
        container=container, sample_number="S2", research_type=rt,
        status=Sample.STATUS_SELECTED,
    )
    resp = api.patch(
        reverse("container-detail", args=[container.id]),
        {"floor_place": None, "floor_level": None, "status": "PENDING_PLACEMENT"},
        format="json",
    )
    assert resp.status_code == 200
    statuses = dict(container.samples.values_list("sample_number", "status"))
    assert statuses["S1"] == Sample.STATUS_PENDING_PLACEMENT
    assert statuses["S2"] == Sample.STATUS_SELECTED
