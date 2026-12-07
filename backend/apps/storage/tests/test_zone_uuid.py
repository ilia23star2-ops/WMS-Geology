"""offline-uuid-4д: UUID зон/рядов/стопок."""

import uuid as uuid_lib

import pytest

from apps.storage.models import FloorPlace, Room, Zone, ZoneRow
from apps.storage.serializers import (
    FloorPlaceSerializer,
    ZoneRowSerializer,
    ZoneSerializer,
)

pytestmark = pytest.mark.django_db


def _save(ser_class, payload):
    ser = ser_class(data=payload)
    ser.is_valid(raise_exception=True)
    return ser.save()


def _chain(room, u):
    zone = _save(ZoneSerializer, {"room": room.pk, "code": "1", "name": "Зона", "uuid": u["zone"]})
    row = _save(ZoneRowSerializer, {"zone": zone.pk, "code": "1", "orientation": "horizontal", "uuid": u["row"]})
    place = _save(FloorPlaceSerializer, {"row": row.pk, "code": 1, "uuid": u["place"]})
    return zone, row, place


def test_zone_chain_uuid_distinct():
    room = Room.objects.create(name="Комната 1")
    u = {k: str(uuid_lib.uuid4()) for k in ("zone", "row", "place")}
    zone, row, place = _chain(room, u)
    values = [zone.uuid, row.uuid, place.uuid]
    assert all(values)
    assert len(set(values)) == 3


def test_zone_identical_retry_idempotent():
    room = Room.objects.create(name="Комната 2")
    u = {k: str(uuid_lib.uuid4()) for k in ("zone", "row", "place")}
    first = _chain(room, u)
    second = _chain(room, u)
    assert [x.pk for x in first] == [x.pk for x in second]
    assert Zone.objects.count() == 1
    assert ZoneRow.objects.count() == 1
    assert FloorPlace.objects.count() == 1


def test_zone_uuid_in_response():
    room = Room.objects.create(name="Комната 3")
    u = str(uuid_lib.uuid4())
    zone = _save(ZoneSerializer, {"room": room.pk, "code": "7", "name": "З", "uuid": u})
    assert ZoneSerializer(zone).data["uuid"] == u
