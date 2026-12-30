"""print-batch-topology П1а: цели топологии в партии печати."""
import pytest
from django.db import IntegrityError, transaction

from apps.labels.models import PrintBatch, PrintBatchItem
from apps.labels.serializers import (
    AddTargetsSerializer,
    PrintBatchItemSerializer,
)
from apps.storage.models import (
    Cell, Container, ContainerType, Rack, Room, Section, Tier, Zone, ZoneRow,
)


def _batch(num="ПЕЧ-2026-901"):
    return PrintBatch.objects.create(batch_number=num)


def _cell(suffix="1"):
    room = Room.objects.create(name=f"Комната {suffix}")
    rack = Rack.objects.create(room=room, code=f"R{suffix}")
    section = Section.objects.create(rack=rack, code=suffix)
    tier = Tier.objects.create(section=section, code="A")
    return Cell.objects.create(
        tier=tier, code=suffix,
        full_address=f"Комната {suffix} / R{suffix} / {suffix} / A / {suffix}",
    )


def _container():
    ct = ContainerType.objects.create(name="Ящик")
    return Container.objects.create(container_number="T-1", container_type=ct)


@pytest.mark.django_db
def test_item_cell_only_ok():
    batch = _batch()
    cell = _cell()
    item = PrintBatchItem.objects.create(batch=batch, cell=cell)
    assert item.target_type == "CELL"


@pytest.mark.django_db
def test_item_two_targets_fails():
    batch = _batch()
    cell = _cell()
    container = _container()
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            PrintBatchItem.objects.create(
                batch=batch, cell=cell, container=container,
            )


@pytest.mark.django_db
def test_item_no_target_fails():
    batch = _batch()
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            PrintBatchItem.objects.create(batch=batch)


@pytest.mark.django_db
def test_unique_batch_cell():
    batch = _batch()
    cell = _cell()
    PrintBatchItem.objects.create(batch=batch, cell=cell)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            PrintBatchItem.objects.create(batch=batch, cell=cell)


@pytest.mark.django_db
def test_str_cell_uses_address():
    batch = _batch()
    cell = _cell()
    item = PrintBatchItem.objects.create(batch=batch, cell=cell)
    assert cell.full_address in str(item)


@pytest.mark.django_db
def test_serializer_container_item_compat():
    batch = _batch()
    container = _container()
    item = PrintBatchItem.objects.create(batch=batch, container=container)
    data = PrintBatchItemSerializer(item).data
    assert data["target_type"] == "CONTAINER"
    assert data["container_number"] == "T-1"
    assert data["cell"] is None


@pytest.mark.django_db
def test_serializer_cell_item():
    batch = _batch()
    cell = _cell()
    item = PrintBatchItem.objects.create(batch=batch, cell=cell)
    data = PrintBatchItemSerializer(item).data
    assert data["target_type"] == "CELL"
    assert data["target_label"] == cell.full_address
    assert data["container_number"] is None


@pytest.mark.django_db
def test_serializer_section_address():
    batch = _batch()
    cell = _cell()
    section = cell.tier.section
    item = PrintBatchItem.objects.create(batch=batch, section=section)
    data = PrintBatchItemSerializer(item).data
    assert data["target_type"] == "SECTION"
    assert data["target_label"] == "Комната 1 / R1 / 1"


@pytest.mark.django_db
def test_add_targets_expands_rack_active_only():
    room = Room.objects.create(name="Кернохранилище")
    rack = Rack.objects.create(room=room, code="R1")
    cells = []
    for sec_code in ("A", "B"):
        section = Section.objects.create(rack=rack, code=sec_code)
        tier = Tier.objects.create(section=section, code="A")
        for code in ("1", "2"):
            cells.append(Cell.objects.create(
                tier=tier, code=code,
                full_address=f"Кернохранилище / R1 / {sec_code} / A / {code}",
            ))
    section_b = rack.sections.get(code="B")
    Cell.objects.create(
        tier=section_b.tiers.first(), code="3",
        full_address="Кернохранилище / R1 / B / A / 3",
        is_active=False,
    )
    ser = AddTargetsSerializer(data={"rack_ids": [rack.id]})
    assert ser.is_valid(), ser.errors
    assert len(ser.validated_data["cell_ids"]) == 4
    assert set(ser.validated_data["cell_ids"]) == {c.id for c in cells}


@pytest.mark.django_db
def test_add_targets_dedup_rack_and_explicit():
    cell = _cell()
    rack = cell.tier.section.rack
    ser = AddTargetsSerializer(data={
        "rack_ids": [rack.id], "cell_ids": [cell.id, cell.id],
    })
    assert ser.is_valid(), ser.errors
    assert ser.validated_data["cell_ids"] == [cell.id]


@pytest.mark.django_db
def test_add_targets_empty_invalid():
    ser = AddTargetsSerializer(data={})
    assert not ser.is_valid()


@pytest.mark.django_db
def test_add_targets_missing_section_invalid():
    ser = AddTargetsSerializer(data={"section_ids": [999999]})
    assert not ser.is_valid()