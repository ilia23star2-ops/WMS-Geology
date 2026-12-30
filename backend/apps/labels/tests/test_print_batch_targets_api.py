"""print-batch-topology П1б: API add-targets / remove-target + смешанный PDF."""
import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from apps.labels.models import PrintBatch
from apps.storage.models import (
    Cell, Container, ContainerType, Rack, Room, Section, Tier, Zone, ZoneRow,
)

BASE = "/api/v1/labels/print-batches/"


@pytest.fixture
def auth_client(db):
    user = User.objects.create_user(username="targets_api", password="test")
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def batch(db):
    return PrintBatch.objects.create(
        batch_number="ПЕЧ-2026-901", print_type=PrintBatch.PRINT_TYPE_QR_ONLY,
    )


def _rack_with_cells(active=2, inactive=1):
    room = Room.objects.create(name="Кернохранилище")
    rack = Rack.objects.create(room=room, code="R1")
    section = Section.objects.create(rack=rack, code="A")
    tier = Tier.objects.create(section=section, code="A")
    cells = []
    for i in range(1, active + inactive + 1):
        cells.append(Cell.objects.create(
            tier=tier, code=str(i),
            full_address=f"Кернохранилище / R1 / A / A / {i}",
            is_active=i <= active,
        ))
    return rack, cells


def _container():
    ct = ContainerType.objects.create(name="Ящик")
    return Container.objects.create(container_number="T-1", container_type=ct)


@pytest.mark.django_db
def test_add_targets_rack_expansion(auth_client, batch):
    rack, cells = _rack_with_cells()
    resp = auth_client.post(
        f"{BASE}{batch.pk}/add-targets/", {"rack_ids": [rack.id]}, format="json",
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["added"] == 2
    assert body["skipped"] == 0
    assert body["total_items"] == 2
    assert all(i["target_type"] == "CELL" for i in body["items"])


@pytest.mark.django_db
def test_add_targets_idempotent(auth_client, batch):
    rack, _ = _rack_with_cells()
    url = f"{BASE}{batch.pk}/add-targets/"
    auth_client.post(url, {"rack_ids": [rack.id]}, format="json")
    resp = auth_client.post(url, {"rack_ids": [rack.id]}, format="json")
    assert resp.status_code == 200
    body = resp.json()
    assert body["added"] == 0
    assert body["skipped"] == 2
    assert body["total_items"] == 2


@pytest.mark.django_db
def test_add_targets_all_kinds(auth_client, batch):
    rack, cells = _rack_with_cells()
    zone = Zone.objects.create(room=rack.room, code="Z1")
    row = ZoneRow.objects.create(zone=zone, code="R1")
    resp = auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {
            "cell_ids": [cells[0].id],
            "section_ids": [cells[0].tier.section_id],
            "zone_ids": [zone.id],
            "zone_row_ids": [row.id],
        },
        format="json",
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["added"] == 4
    types = {i["target_type"] for i in body["items"]}
    assert types == {"CELL", "SECTION", "ZONE", "ZONE_ROW"}


@pytest.mark.django_db
def test_add_targets_ready_400(auth_client, batch):
    rack, _ = _rack_with_cells()
    batch.status = PrintBatch.STATUS_READY
    batch.save(update_fields=["status"])
    resp = auth_client.post(
        f"{BASE}{batch.pk}/add-targets/", {"rack_ids": [rack.id]}, format="json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_add_targets_empty_400(auth_client, batch):
    resp = auth_client.post(f"{BASE}{batch.pk}/add-targets/", {}, format="json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_remove_target(auth_client, batch):
    _, cells = _rack_with_cells()
    resp = auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {"cell_ids": [cells[0].id]}, format="json",
    )
    item_id = resp.json()["items"][0]["id"]
    url = f"{BASE}{batch.pk}/remove-target/"
    resp = auth_client.post(url, {"item_id": item_id}, format="json")
    assert resp.status_code == 200
    assert resp.json()["total_items"] == 0
    resp = auth_client.post(url, {"item_id": item_id}, format="json")
    assert resp.status_code == 404


@pytest.mark.django_db
def test_remove_target_missing_field_400(auth_client, batch):
    resp = auth_client.post(
        f"{BASE}{batch.pk}/remove-target/", {}, format="json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_qr_only_mixed_pdf(auth_client, batch):
    container = _container()
    _, cells = _rack_with_cells()
    auth_client.post(
        f"{BASE}{batch.pk}/add-containers/",
        {"container_ids": [container.id]}, format="json",
    )
    auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {"cell_ids": [cells[0].id]}, format="json",
    )
    auth_client.post(f"{BASE}{batch.pk}/mark-ready/", {}, format="json")
    resp = auth_client.get(f"{BASE}{batch.pk}/pdf/")
    assert resp.status_code == 200
    assert resp["Content-Type"] == "application/pdf"
    batch.refresh_from_db()
    assert batch.status == PrintBatch.STATUS_PRINTED
    assert batch.total_items == 2
    # 1 страница тар + 1 страница топологии.
    assert batch.total_pages == 2


@pytest.mark.django_db
def test_labels_with_topology_pdf_400(auth_client, batch):
    batch.print_type = PrintBatch.PRINT_TYPE_LABELS
    batch.save(update_fields=["print_type"])
    _, cells = _rack_with_cells()
    auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {"cell_ids": [cells[0].id]}, format="json",
    )
    auth_client.post(f"{BASE}{batch.pk}/mark-ready/", {}, format="json")
    resp = auth_client.get(f"{BASE}{batch.pk}/pdf/")
    assert resp.status_code == 400
    assert "Только QR" in resp.json()["error"]
    resp = auth_client.post(f"{BASE}{batch.pk}/mark-printed/", {}, format="json")
    assert resp.status_code == 400
    batch.refresh_from_db()
    assert batch.status == PrintBatch.STATUS_READY


@pytest.mark.django_db
def test_mark_ready_topology_only(auth_client, batch):
    _, cells = _rack_with_cells()
    auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {"cell_ids": [cells[0].id]}, format="json",
    )
    resp = auth_client.post(f"{BASE}{batch.pk}/mark-ready/", {}, format="json")
    assert resp.status_code == 200
    assert resp.json()["status"] == PrintBatch.STATUS_READY


@pytest.mark.django_db
def test_item_serializer_fields(auth_client, batch):
    _, cells = _rack_with_cells()
    resp = auth_client.post(
        f"{BASE}{batch.pk}/add-targets/",
        {"cell_ids": [cells[0].id]}, format="json",
    )
    item = resp.json()["items"][0]
    assert item["target_label"] == cells[0].full_address
    assert item["container_number"] is None
    assert item["cell"] == cells[0].id