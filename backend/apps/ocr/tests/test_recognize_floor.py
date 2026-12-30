"""cell-manual-floor П1а: recognize с floor_place_id (напольное хранение)."""
import json
from subprocess import CompletedProcess
from unittest.mock import patch

import pytest

from apps.ocr.models import OcrBatch, OcrTask
from apps.ocr.serializers import OcrTaskSerializer
from apps.storage.models import (
    Cell, FloorPlace, Rack, Room, Section, Tier, Zone, ZoneRow,
)

ENDPOINT = '/api/v1/ocr/recognize/'

_VALID_JSON = json.dumps({'text': 'TST0001', 'words': []}, ensure_ascii=False)


def _fake_ok():
    return CompletedProcess(args=[], returncode=0, stdout=_VALID_JSON, stderr='')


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


@pytest.mark.django_db
def test_recognize_floor_place_creates_task(api_client, png_upload):
    place = _make_place()
    with patch('apps.ocr.views.subprocess.run', return_value=_fake_ok()):
        resp = api_client.post(
            ENDPOINT,
            {'image': png_upload, 'floor_place_id': str(place.id)},
            format='multipart',
        )
    assert resp.status_code == 200
    task = OcrTask.objects.get(id=resp.json()['task_id'])
    assert task.floor_place_id == place.id
    assert task.cell_id is None


@pytest.mark.django_db
def test_recognize_cell_and_floor_together_400(api_client, png_upload):
    place = _make_place()
    cell = _make_cell()
    resp = api_client.post(
        ENDPOINT,
        {
            'image': png_upload,
            'cell_id': str(cell.id),
            'floor_place_id': str(place.id),
        },
        format='multipart',
    )
    assert resp.status_code == 400
    assert OcrTask.objects.count() == 0


@pytest.mark.django_db
def test_recognize_floor_not_number_400(api_client, png_upload):
    resp = api_client.post(
        ENDPOINT,
        {'image': png_upload, 'floor_place_id': 'abc'},
        format='multipart',
    )
    assert resp.status_code == 400
    assert OcrTask.objects.count() == 0


@pytest.mark.django_db
def test_recognize_floor_unknown_400(api_client, png_upload):
    resp = api_client.post(
        ENDPOINT,
        {'image': png_upload, 'floor_place_id': '999999'},
        format='multipart',
    )
    assert resp.status_code == 400
    assert OcrTask.objects.count() == 0


@pytest.mark.django_db
def test_task_serializer_exposes_floor_address(user):
    place = _make_place()
    batch = OcrBatch.objects.create(user=user)
    task = OcrTask.objects.create(
        batch=batch, image='x.png', floor_place_id=place.id,
    )
    data = OcrTaskSerializer(task).data
    assert data['floor_place'] == place.id
    assert data['floor_place_address'] == str(place)