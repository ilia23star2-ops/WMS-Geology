"""offline-uuid-4в: UUID топологии."""

import pytest

from apps.storage.models import Cell, Rack, Room, Section, Tier

pytestmark = pytest.mark.django_db


def test_topology_chain_uuid_distinct():
    room = Room.objects.create(name="Комната 1")
    rack = Rack.objects.create(room=room, code="R1")
    section = Section.objects.create(rack=rack, code="S1")
    tier = Tier.objects.create(section=section, code="A")
    cell = Cell.objects.create(tier=tier, code="1", full_address="Комната 1 / R1 / S1 / A / 1")
    values = [m.uuid for m in (room, rack, section, tier, cell)]
    assert all(values)
    assert len(set(values)) == 5


def test_rooms_uuid_distinct():
    a = Room.objects.create(name="A")
    b = Room.objects.create(name="B")
    assert a.uuid != b.uuid


def test_racks_uuid_distinct_same_room():
    room = Room.objects.create(name="R")
    a = Rack.objects.create(room=room, code="1")
    b = Rack.objects.create(room=room, code="2")
    assert a.uuid != b.uuid
