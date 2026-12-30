"""cell-manual-floor П1б: approve размещает тару в напольную стопку."""
import pytest

from apps.storage.models import (
    Cell, Container, FloorPlace, Rack, Room, Section, Tier, Zone, ZoneRow,
)


def _make_place():
    room = Room.objects.create(name='Кернохранилище')
    zone = Zone.objects.create(room=room, code='Z1', name='Зона 1')
    row = ZoneRow.objects.create(zone=zone, code='R1')
    return FloorPlace.objects.create(row=row, code=5)


def _make_cell():
    room = Room.objects.create(name='Склад')
    rack = Rack.objects.create(room=room, code='1')
    section = Section.objects.create(rack=rack, code='A')
    tier = Tier.objects.create(section=section, code='A')
    return Cell.objects.create(
        tier=tier, code='1', full_address='Склад / 1 / A / A / 1',
    )


def _payload(container_type, research_type, site, **overrides):
    base = {
        'container_number': 'T-001',
        'container_type_id': container_type.pk,
        'work_order_coded': 'TST0001',
        'work_order_incoming': '02-Тест001',
        'research_type_id': research_type.pk,
        'site_id': site.pk,
        'sample_groups': [
            {
                'prefix': 'TAA-A',
                'middle': '34076001',
                'sequence_from': 1,
                'sequence_to': 3,
                'sequence_digits': 3,
                'well_name': None,
                'status': 'NORMAL',
            },
        ],
    }
    base.update(overrides)
    return base


@pytest.mark.django_db
def test_approve_task_floor_places_level_one(
    api_client, ocr_task, container_type, research_type, site,
):
    place = _make_place()
    ocr_task.floor_place = place
    ocr_task.save(update_fields=['floor_place'])

    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site), format='json',
    )

    assert resp.status_code == 200
    c = Container.objects.get(pk=resp.json()['container_id'])
    assert c.status == Container.STATUS_ACTIVE
    assert c.floor_place_id == place.id
    assert c.floor_level == 1
    assert c.floor_room_id == place.row.zone.room_id
    assert c.pallet_id is None


@pytest.mark.django_db
def test_approve_floor_stacks_second_level(
    api_client, ocr_task, container_type, research_type, site,
):
    place = _make_place()
    Container.objects.create(
        container_number='C-BASE', container_type=container_type,
        status=Container.STATUS_ACTIVE,
        floor_place=place, floor_level=1, floor_room=place.row.zone.room,
    )
    ocr_task.floor_place = place
    ocr_task.save(update_fields=['floor_place'])

    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site), format='json',
    )

    assert resp.status_code == 200
    c = Container.objects.get(pk=resp.json()['container_id'])
    assert c.floor_level == 2


@pytest.mark.django_db
def test_approve_payload_cell_overrides_task_floor(
    api_client, ocr_task, container_type, research_type, site,
):
    place = _make_place()
    cell = _make_cell()
    ocr_task.floor_place = place
    ocr_task.save(update_fields=['floor_place'])

    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site, cell_id=cell.pk),
        format='json',
    )

    assert resp.status_code == 200
    c = Container.objects.get(pk=resp.json()['container_id'])
    assert c.pallet_id is not None
    assert c.floor_place_id is None
    assert c.floor_level is None


@pytest.mark.django_db
def test_approve_payload_floor_overrides_task_cell(
    api_client, ocr_task, container_type, research_type, site,
):
    place = _make_place()
    cell = _make_cell()
    ocr_task.cell = cell
    ocr_task.save(update_fields=['cell'])

    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site, floor_place_id=place.pk),
        format='json',
    )

    assert resp.status_code == 200
    c = Container.objects.get(pk=resp.json()['container_id'])
    assert c.floor_place_id == place.id
    assert c.pallet_id is None


@pytest.mark.django_db
def test_approve_payload_both_returns_400(
    api_client, ocr_task, container_type, research_type, site,
):
    place = _make_place()
    cell = _make_cell()

    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(
            container_type, research_type, site,
            cell_id=cell.pk, floor_place_id=place.pk,
        ),
        format='json',
    )

    assert resp.status_code == 400
    assert Container.objects.count() == 0