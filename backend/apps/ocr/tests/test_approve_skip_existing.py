"""3.x-migration: approve не создаёт пробы, уже лежащие в БД (скип существующих)."""

import pytest

from apps.samples.models import Sample
from apps.storage.models import Container


def _payload(container_type, research_type, site):
    return {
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


def _existing(container_type, research_type, seqs):
    c = Container.objects.create(
        container_number='C-EXIST',
        container_type=container_type,
        status=Container.STATUS_PENDING_FILLING,
    )
    for s in seqs:
        Sample.objects.create(
            sample_number=f'TAA-A34076001{s:03d}',
            research_type=research_type,
            container=c,
        )
    return c


@pytest.mark.django_db
def test_approve_skips_existing_numbers(
    api_client, ocr_task, container_type, research_type, site,
):
    _existing(container_type, research_type, [1])
    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site),
        format='json',
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body['samples_skipped_existing'] == 1
    assert body['samples_created'] == 2
    assert Sample.objects.filter(research_type=research_type).count() == 3


@pytest.mark.django_db
def test_approve_all_existing_creates_no_samples(
    api_client, ocr_task, container_type, research_type, site,
):
    _existing(container_type, research_type, [1, 2, 3])
    resp = api_client.post(
        f'/api/v1/ocr/tasks/{ocr_task.pk}/approve/',
        _payload(container_type, research_type, site),
        format='json',
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body['samples_skipped_existing'] == 3
    assert body['samples_created'] == 0
    assert Sample.objects.filter(research_type=research_type).count() == 3