"""offline-uuid-4в: идентичный повтор создания топологии идемпотентен."""

import uuid as uuid_lib

import pytest

from apps.storage.models import Cell
from apps.storage.serializers import (
    CellSerializer,
    RackSerializer,
    RoomSerializer,
    SectionSerializer,
    TierSerializer,
)

pytestmark = pytest.mark.django_db


def _save(ser_class, payload):
    ser = ser_class(data=payload)
    ser.is_valid(raise_exception=True)
    return ser.save()


def _chain(u):
    room = _save(RoomSerializer, {"name": "К1", "uuid": u["room"]})
    rack = _save(RackSerializer, {"room": room.pk, "code": "R1", "uuid": u["rack"]})
    sec = _save(SectionSerializer, {"rack": rack.pk, "code": "S1", "uuid": u["section"]})
    tier = _save(TierSerializer, {"section": sec.pk, "code": "A", "uuid": u["tier"]})
    cell = _save(CellSerializer, {"tier": tier.pk, "code": "1", "full_address": "К1 / R1 / S1 / A / 1", "uuid": u["cell"]})
    return room, rack, sec, tier, cell


def test_topology_identical_retry_idempotent():
    u = {k: str(uuid_lib.uuid4()) for k in ("room", "rack", "section", "tier", "cell")}
    first = _chain(u)
    second = _chain(u)  # тот же payload: не должен падать на unique
    assert [x.pk for x in first] == [x.pk for x in second]
    assert Cell.objects.count() == 1


def test_topology_uuid_in_response():
    u = str(uuid_lib.uuid4())
    room = _save(RoomSerializer, {"name": "Комната", "uuid": u})
    assert RoomSerializer(room).data["uuid"] == u
