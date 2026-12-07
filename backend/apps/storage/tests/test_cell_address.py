"""unlock-address: серверный адрес ячейки + идемпотентный повтор."""

import uuid as uuid_lib

import pytest

from apps.storage.models import Cell, Rack, Room, Section, Tier
from apps.storage.serializers import CellSerializer
from apps.storage.services.topology_address import cell_full_address

pytestmark = pytest.mark.django_db


def _tier(room_name="B4"):
    room = Room.objects.create(name=room_name)
    rack = Rack.objects.create(room=room, code="1")
    section = Section.objects.create(rack=rack, code="1")
    return Tier.objects.create(section=section, code="A")


def test_address_matches_web_format():
    tier = _tier()
    assert cell_full_address(tier, "2") == "B4 / 1 / 1 / A / 2"


def test_serializer_computes_address_when_missing():
    tier = _tier()
    ser = CellSerializer(data={"tier": tier.pk, "code": "2"})
    ser.is_valid(raise_exception=True)
    cell = ser.save()
    assert cell.full_address == "B4 / 1 / 1 / A / 2"


def test_serializer_keeps_client_address():
    tier = _tier()
    ser = CellSerializer(data={"tier": tier.pk, "code": "3", "full_address": "Свой адрес"})
    ser.is_valid(raise_exception=True)
    assert ser.save().full_address == "Свой адрес"


def test_identical_retry_without_address_idempotent():
    tier = _tier()
    u = str(uuid_lib.uuid4())
    payload = {"tier": tier.pk, "code": "2", "uuid": u}
    first = CellSerializer(data=payload)
    first.is_valid(raise_exception=True)
    a = first.save()
    second = CellSerializer(data=payload)
    second.is_valid(raise_exception=True)
    b = second.save()
    assert a.pk == b.pk
    assert Cell.objects.filter(uuid=u).count() == 1
