"""offline-uuid-4г: идемпотентность заполнения пробами по оп-ид."""

import uuid

import pytest

from apps.samples.catalogs import ResearchType
from apps.samples.models import Sample
from apps.storage.models import Container, ContainerType
from apps.storage.services.bulk_create import fill_container_with_samples

pytestmark = pytest.mark.django_db


def _container(number):
    ct, _ = ContainerType.objects.get_or_create(name="Ящик")
    return Container.objects.create(
        container_number=number,
        container_type=ct,
        status=Container.STATUS_PENDING_FILLING,
    )


def _groups():
    return [{
        "prefix": "TST", "middle": "-",
        "sequence_from": 1, "sequence_to": 3, "sequence_digits": 3,
        "status": "NORMAL",
    }]


def test_fill_without_op_id_creates_samples():
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    c = _container("A-1")
    samples = fill_container_with_samples(
        container=c, work_order_coded="WO-1",
        research_type_id=rt.pk, sample_groups=_groups(),
    )
    assert len(samples) == 3
    assert all(s.fill_op_id is None for s in samples)


def test_fill_with_op_id_is_idempotent():
    rt = ResearchType.objects.create(code="ХА", name="Химанализ")
    c = _container("A-2")
    op = uuid.uuid4()
    kw = dict(container=c, work_order_coded="WO-2", research_type_id=rt.pk, sample_groups=_groups(), fill_op_id=op)
    first = fill_container_with_samples(**kw)
    second = fill_container_with_samples(**kw)
    assert [s.pk for s in first] == [s.pk for s in second]
    assert Sample.objects.filter(container=c).count() == 3


def test_fill_new_op_id_creates_new_samples():
    rt = ResearchType.objects.create(code="ИЗ", name="Изотопы")
    c = _container("A-3")
    fill_container_with_samples(
        container=c, work_order_coded="WO-3", research_type_id=rt.pk,
        sample_groups=_groups(), fill_op_id=uuid.uuid4(),
    )
    second = fill_container_with_samples(
        container=c, work_order_coded="WO-3", research_type_id=rt.pk,
        sample_groups=_groups(), fill_op_id=uuid.uuid4(),
    )
    assert len(second) == 3
    assert Sample.objects.filter(container=c).count() == 6
