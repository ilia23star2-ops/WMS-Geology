"""Перекладывание проб между тарами (И-8, решение 1.115).

Контракт: Sample.id сохраняется, меняется container_id; исходная тара остаётся
ACTIVE с остатком; целевая попадает в рейс; аудит пишется по обеим тарам.
"""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.picking.models import Shipment, ShipmentContainerItem
from apps.samples.catalogs import ResearchType, Site
from apps.samples.models import Sample
from apps.storage.models import Container, ContainerType
from apps.users.models import AuditLog

User = get_user_model()


@pytest.fixture
def api_client(db):
    user = User.objects.create_user(username="repacker", password="p")
    user.is_superuser = True
    user.save()
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def container_factory(db):
    ct = ContainerType.objects.create(name="Коробка")

    def _make(status="ACTIVE"):
        return Container.objects.create(container_type=ct, status=status)

    return _make


@pytest.fixture
def sample_factory(db):
    site = Site.objects.get_or_create(code="TST", defaults={"name": "Т"})[0]
    rt = ResearchType.objects.get_or_create(code="ШЛ", defaults={"name": "Ш"})[0]

    def _make(container, number, status="IN_STORAGE", research_type=None):
        return Sample.objects.create(
            sample_number=number,
            research_type=research_type or rt,
            site=site,
            container=container,
            status=status,
        )

    return _make


@pytest.fixture
def shipment(db):
    return Shipment.objects.create(
        shipment_number="ОТ-100", direction=Shipment.DIRECTION_OUTBOUND,
    )


def _post(client, sh, payload):
    return client.post(
        f"/api/v1/shipments/{sh.id}/repack-samples/", payload, format="json",
    )


@pytest.mark.django_db
class TestRepackSamples:
    def test_moves_samples_keeps_ids_and_source_active(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        src = container_factory()
        dst = container_factory(status=Container.STATUS_PENDING_FILLING)
        s1 = sample_factory(src, "TST-001")
        s2 = sample_factory(src, "TST-002")
        rest = sample_factory(src, "TST-003")

        r = _post(api_client, shipment, {
            "from_container_id": src.id,
            "to_container_id": dst.id,
            "sample_ids": [s1.id, s2.id],
        })

        assert r.status_code == 200
        assert r.json()["moved_count"] == 2
        s1.refresh_from_db()
        s2.refresh_from_db()
        rest.refresh_from_db()
        src.refresh_from_db()
        assert s1.container_id == dst.id
        assert s2.container_id == dst.id
        assert rest.container_id == src.id
        assert src.status == Container.STATUS_ACTIVE

    def test_target_joins_shipment(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        src = container_factory()
        dst = container_factory()
        s = sample_factory(src, "TST-010")
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id,
            "sample_ids": [s.id],
        })
        assert r.status_code == 200
        assert ShipmentContainerItem.objects.filter(
            shipment=shipment, container=dst,
        ).exists()

    def test_audit_for_both_containers(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        src = container_factory()
        dst = container_factory()
        s = sample_factory(src, "TST-020")
        _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id,
            "sample_ids": [s.id],
        })
        assert AuditLog.objects.filter(entity_type="Container", entity_id=src.id).exists()
        assert AuditLog.objects.filter(entity_type="Container", entity_id=dst.id).exists()

    def test_same_container_rejected(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        c = container_factory()
        s = sample_factory(c, "TST-030")
        r = _post(api_client, shipment, {
            "from_container_id": c.id, "to_container_id": c.id, "sample_ids": [s.id],
        })
        assert r.status_code == 400

    def test_foreign_sample_rejected(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        src = container_factory()
        other = container_factory()
        dst = container_factory()
        s = sample_factory(other, "TST-040")
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id, "sample_ids": [s.id],
        })
        assert r.status_code == 400

    def test_missing_target_404(self, api_client, shipment, container_factory, sample_factory):
        src = container_factory()
        s = sample_factory(src, "TST-050")
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": 99999, "sample_ids": [s.id],
        })
        assert r.status_code == 404

    def test_empty_ids_rejected(self, api_client, shipment, container_factory):
        src = container_factory()
        dst = container_factory()
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id, "sample_ids": [],
        })
        assert r.status_code == 400

    def test_inbound_rejected(self, api_client, container_factory, sample_factory):
        sh = Shipment.objects.create(
            shipment_number="ПР-101", direction=Shipment.DIRECTION_INBOUND,
        )
        src = container_factory()
        dst = container_factory()
        s = sample_factory(src, "TST-060")
        r = _post(api_client, sh, {
            "from_container_id": src.id, "to_container_id": dst.id, "sample_ids": [s.id],
        })
        assert r.status_code == 400

    def test_sent_shipment_rejected(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        shipment.status = Shipment.STATUS_SENT
        shipment.save(update_fields=["status"])
        src = container_factory()
        dst = container_factory()
        s = sample_factory(src, "TST-070")
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id, "sample_ids": [s.id],
        })
        assert r.status_code == 400

    def test_research_type_conflict_rejected(
        self, api_client, shipment, container_factory, sample_factory,
    ):
        other_rt = ResearchType.objects.create(code="ГХ", name="Геохимия")
        src = container_factory()
        dst = container_factory()
        s = sample_factory(src, "TST-080")
        sample_factory(dst, "TST-081", research_type=other_rt)
        r = _post(api_client, shipment, {
            "from_container_id": src.id, "to_container_id": dst.id, "sample_ids": [s.id],
        })
        assert r.status_code == 400