"""Гравитация стопки (floor-stack-gravity): тара выше удалённой опускается."""
import pytest

from apps.storage.models import Container, ContainerType, FloorPlace, Room, Zone, ZoneRow
from apps.storage.services.floor_gravity import collapse_floor_stack


@pytest.fixture
def place(db):
    room = Room.objects.create(name="Z")
    zone = Zone.objects.create(room=room, code="Z1")
    row = ZoneRow.objects.create(zone=zone, code="R1")
    return FloorPlace.objects.create(row=row, code=1)


@pytest.fixture
def ctype(db):
    return ContainerType.objects.create(name="T")


def _stack(place, ctype, levels):
    return [
        Container.objects.create(container_type=ctype, floor_place=place, floor_level=l, status=Container.STATUS_ACTIVE)
        for l in levels
    ]


def _levels(place):
    return list(
        Container.objects.filter(floor_place=place).order_by("floor_level").values_list("floor_level", flat=True)
    )


def test_collapse_middle_drops_upper(place, ctype):
    c1, c2, c3 = _stack(place, ctype, [1, 2, 3])
    removed_level = c2.floor_level
    c2.delete()
    moved = collapse_floor_stack(place.id, removed_level)
    c3.refresh_from_db()
    assert moved == 1
    assert c3.floor_level == 2
    assert _levels(place) == [1, 2]


def test_collapse_top_moves_nothing(place, ctype):
    _stack(place, ctype, [1, 2, 3])
    assert collapse_floor_stack(place.id, 3) == 0
    assert _levels(place) == [1, 2, 3]


def test_collapse_none_args_noop(place, ctype):
    _stack(place, ctype, [1, 2])
    assert collapse_floor_stack(None, 1) == 0
    assert collapse_floor_stack(place.id, None) == 0
    assert _levels(place) == [1, 2]


def test_collapse_other_place_untouched(place, ctype):
    other = FloorPlace.objects.create(row=place.row, code=2)
    _stack(place, ctype, [1, 2])
    o1, o2 = _stack(other, ctype, [1, 2])
    collapse_floor_stack(place.id, 1)
    o2.refresh_from_db()
    assert o2.floor_level == 2


def test_compact_existing_gap(place, ctype):
    _stack(place, ctype, [2, 3, 4])
    moved = collapse_floor_stack(place.id)
    assert moved == 3
    assert _levels(place) == [1, 2, 3]


def test_management_command_compacts(place, ctype):
    from django.core.management import call_command
    _stack(place, ctype, [1, 3])
    call_command("compact_floor_stacks")
    assert _levels(place) == [1, 2]


def test_in_transit_does_not_hold_level(place, ctype):
    hidden = Container.objects.create(
        container_type=ctype, floor_place=place, floor_level=1,
        status=Container.STATUS_IN_TRANSIT,
    )
    _stack(place, ctype, [2, 3, 4])
    moved = collapse_floor_stack(place.id)
    hidden.refresh_from_db()
    assert hidden.floor_place_id is None
    assert moved == 3
    assert _levels(place) == [1, 2, 3]


def test_status_leave_active_detaches_and_compacts(place, ctype):
    c1, c2, c3 = _stack(place, ctype, [1, 2, 3])
    c2.status = Container.STATUS_IN_TRANSIT
    c2.save()
    c2.refresh_from_db()
    assert c2.floor_place_id is None
    assert c2.floor_level is None
    assert _levels(place) == [1, 2]
