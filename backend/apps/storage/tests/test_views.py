"""
Тесты API приложения storage (справочники + топология).

Справочники: ContainerComment.
Топология: Room, Rack, Cell, Pallet, Container.
"""

import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from apps.storage.catalogs import ContainerComment
from apps.storage.models import (
    Cell,
    Container,
    ContainerType,
    Pallet,
    Rack,
    Room,
    Section,
    Tier,
)


@pytest.fixture
def auth_client(db):
    user = User.objects.create_user(username="storage_api", password="test")

    user.is_superuser = True

    user.save()
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def anon_client():
    return APIClient()


@pytest.fixture
def room(db):
    return Room.objects.create(name="Комната 1")


@pytest.fixture
def rack(db, room):
    return Rack.objects.create(room=room, code="A")


@pytest.fixture
def section(db, rack):
    return Section.objects.create(rack=rack, code="S1")


@pytest.fixture
def tier(db, section):
    return Tier.objects.create(section=section, code="A", level_number=1)


@pytest.fixture
def cell(db, tier):
    return Cell.objects.create(
        tier=tier, code="1", full_address="Комната 1 / A / S1 / A / 1",
    )


@pytest.fixture
def container_type(db):
    return ContainerType.objects.create(name="Коробка")


@pytest.fixture
def container_comment(db):
    return ContainerComment.objects.create(text="Повреждена")


# ============================================================
# Аутентификация
# ============================================================
def test_requires_auth(anon_client, db):
    response = anon_client.get("/api/v1/storage/rooms/")
    assert response.status_code in (401, 403)


# ============================================================
# ContainerComment API
# ============================================================
def test_container_comment_create(auth_client, db):
    response = auth_client.post(
        "/api/v1/storage/container-comments/",
        {"text": "Повреждена"}, format="json",
    )
    assert response.status_code == 201
    assert response.data["text"] == "Повреждена"
    assert response.data["is_active"] is True


def test_container_comment_list(auth_client, db):
    ContainerComment.objects.create(text="Повреждена")
    ContainerComment.objects.create(text="Влажная", is_active=False)
    response = auth_client.get("/api/v1/storage/container-comments/")
    assert response.status_code == 200
    assert response.data["count"] == 2


def test_container_comment_filter_is_active(auth_client, db):
    ContainerComment.objects.create(text="Повреждена")
    ContainerComment.objects.create(text="Влажная", is_active=False)
    response = auth_client.get(
        "/api/v1/storage/container-comments/?is_active=true"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_container_comment_update(auth_client, db):
    cc = ContainerComment.objects.create(text="Повреждена")
    response = auth_client.patch(
        f"/api/v1/storage/container-comments/{cc.pk}/",
        {"text": "Сильно повреждена"}, format="json",
    )
    assert response.status_code == 200
    cc.refresh_from_db()
    assert cc.text == "Сильно повреждена"


def test_container_comment_delete(auth_client, db):
    cc = ContainerComment.objects.create(text="Повреждена")
    response = auth_client.delete(
        f"/api/v1/storage/container-comments/{cc.pk}/"
    )
    assert response.status_code == 204


# ============================================================
# Room API
# ============================================================
def test_rooms_list_authenticated(auth_client, room):
    response = auth_client.get("/api/v1/storage/rooms/")
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_room_create(auth_client, db):
    response = auth_client.post(
        "/api/v1/storage/rooms/", {"name": "Новая комната"}, format="json",
    )
    assert response.status_code == 201


def test_room_retrieve(auth_client, room):
    response = auth_client.get(f"/api/v1/storage/rooms/{room.pk}/")
    assert response.status_code == 200
    assert response.data["name"] == "Комната 1"


def test_room_update(auth_client, room):
    response = auth_client.patch(
        f"/api/v1/storage/rooms/{room.pk}/",
        {"name": "Обновлённая"}, format="json",
    )
    assert response.status_code == 200
    room.refresh_from_db()
    assert room.name == "Обновлённая"


def test_room_delete(auth_client, room):
    response = auth_client.delete(f"/api/v1/storage/rooms/{room.pk}/")
    assert response.status_code == 204
    assert not Room.objects.filter(pk=room.pk).exists()


def test_rooms_pagination(auth_client, db):
    for i in range(60):
        Room.objects.create(name=f"Комната {i:02d}")
    response = auth_client.get("/api/v1/storage/rooms/")
    assert response.status_code == 200
    assert response.data["count"] == 60
    assert len(response.data["results"]) == 50


# ============================================================
# Rack, Cell
# ============================================================
def test_rack_list_filter_by_room(auth_client, room):
    room2 = Room.objects.create(name="Комната 2")
    Rack.objects.create(room=room, code="A")
    Rack.objects.create(room=room2, code="B")
    response = auth_client.get(
        f"/api/v1/storage/racks/?room_id={room.pk}"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_cell_list_filter_by_tier(auth_client, tier, cell):
    other_section = Section.objects.create(rack=tier.section.rack, code="S2")
    other_tier = Tier.objects.create(section=other_section, code="B", level_number=2)
    Cell.objects.create(tier=other_tier, code="1", full_address="Другой")
    response = auth_client.get(
        f"/api/v1/storage/cells/?tier_id={tier.pk}"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_cell_list_filter_is_active(auth_client, cell):
    Cell.objects.create(
        tier=cell.tier, code="2",
        full_address="Комната 1 / A / S1 / A / 2", is_active=False,
    )
    response = auth_client.get("/api/v1/storage/cells/?is_active=false")
    assert response.status_code == 200
    assert response.data["count"] == 1


# ============================================================
# Pallet
# ============================================================
def test_pallet_create_with_cell(auth_client, cell):
    response = auth_client.post(
        "/api/v1/storage/pallets/", {"cell": cell.pk}, format="json",
    )
    assert response.status_code == 201


def test_pallet_create_xor_validation(auth_client, cell, room):
    response = auth_client.post(
        "/api/v1/storage/pallets/",
        {"cell": cell.pk, "floor_room": room.pk}, format="json",
    )
    assert response.status_code == 400


# ============================================================
# Container API
# ============================================================
def test_container_create(auth_client, container_type):
    response = auth_client.post(
        "/api/v1/storage/containers/",
        {"container_number": "T-API-001", "container_type": container_type.pk},
        format="json",
    )
    assert response.status_code == 201


def test_container_xor_validation(auth_client, container_type, room):
    pallet = Pallet.objects.create()
    response = auth_client.post(
        "/api/v1/storage/containers/",
        {
            "container_number": "T-API-002",
            "container_type": container_type.pk,
            "pallet": pallet.pk,
            "floor_room": room.pk,
        },
        format="json",
    )
    assert response.status_code == 400


def test_container_list_filter_by_status(auth_client, container_type):
    Container.objects.create(
        container_number="T-001", container_type=container_type,
        status=Container.STATUS_ACTIVE,
    )
    Container.objects.create(
        container_number="T-002", container_type=container_type,
        status=Container.STATUS_ISSUED,
    )
    response = auth_client.get("/api/v1/storage/containers/?status=ISSUED")
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_container_list_filter_by_type(auth_client, container_type):
    other_type = ContainerType.objects.create(name="Ящик")
    Container.objects.create(
        container_number="T-100", container_type=container_type,
    )
    Container.objects.create(
        container_number="T-101", container_type=other_type,
    )
    response = auth_client.get(
        f"/api/v1/storage/containers/?container_type_id={container_type.pk}"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


# ============================================================
# Container — фильтры новых полей
# ============================================================
def test_container_list_filter_by_comment_template(
    auth_client, container_type, container_comment,
):
    cc2 = ContainerComment.objects.create(text="Влажная")
    Container.objects.create(
        container_number="T-200", container_type=container_type,
        comment_template=container_comment,
    )
    Container.objects.create(
        container_number="T-201", container_type=container_type,
        comment_template=cc2,
    )
    response = auth_client.get(
        f"/api/v1/storage/containers/?comment_template_id={container_comment.pk}"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_container_list_filter_by_pending_placement(
    auth_client, container_type,
):
    Container.objects.create(
        container_number="T-300", container_type=container_type,
        status=Container.STATUS_PENDING_PLACEMENT,
    )
    Container.objects.create(
        container_number="T-301", container_type=container_type,
        status=Container.STATUS_ACTIVE,
    )
    response = auth_client.get(
        "/api/v1/storage/containers/?status=PENDING_PLACEMENT"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1


def test_container_comment_returns_in_serializer(
    auth_client, container_type, container_comment,
):
    Container.objects.create(
        container_number="T-400", container_type=container_type,
        comment="Особый случай", comment_template=container_comment,
    )
    response = auth_client.get("/api/v1/storage/containers/?container_number=T-400")
    assert response.status_code == 200
    assert response.data["count"] == 1
    item = response.data["results"][0]
    assert item["comment"] == "Особый случай"
    assert item["comment_template_text"] == "Повреждена"


# ============================================================
# ContainerType API
# ============================================================
def test_container_type_create(auth_client, db):
    response = auth_client.post(
        "/api/v1/storage/container-types/",
        {"name": "Кернобокс", "max_on_standard_pallet": 3, "is_core": True},
        format="json",
    )
    assert response.status_code == 201
    assert response.data["is_core"] is True

# ============================================================
# ContainerType — лаборатория (bundle-8b)
# ============================================================
def test_container_type_create_with_laboratory(auth_client, db):
    from apps.samples.catalogs import Organization
    lab = Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")
    response = auth_client.post(
        "/api/v1/storage/container-types/",
        {
            "name": "Коробка лаборатории",
            "laboratory": lab.pk,
            "max_on_standard_pallet": 8,
        },
        format="json",
    )
    assert response.status_code == 201
    assert response.data["laboratory"] == lab.pk
    assert response.data["laboratory_name"] == "Лаборатория 1"


def test_container_type_create_common(auth_client, db):
    response = auth_client.post(
        "/api/v1/storage/container-types/",
        {"name": "Общая коробка"},
        format="json",
    )
    assert response.status_code == 201
    assert response.data["laboratory"] is None
    assert response.data["laboratory_name"] is None


def test_container_type_filter_by_laboratory_id(auth_client, db):
    from apps.samples.catalogs import Organization
    lab = Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")
    other_lab = Organization.objects.create(code="ЛАБ-2", name="Лаборатория 2")

    ContainerType.objects.create(name="Общая")  # NULL
    ContainerType.objects.create(name="Лаба 1", laboratory=lab)
    ContainerType.objects.create(name="Лаба 2", laboratory=other_lab)

    # Должны быть: Общая + Лаба 1
    response = auth_client.get(
        f"/api/v1/storage/container-types/?laboratory_id={lab.pk}"
    )
    assert response.status_code == 200
    assert response.data["count"] == 2


def test_container_type_filter_laboratory_isnull_true(auth_client, db):
    from apps.samples.catalogs import Organization
    lab = Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")
    ContainerType.objects.create(name="Общая")
    ContainerType.objects.create(name="Лаба 1", laboratory=lab)

    response = auth_client.get(
        "/api/v1/storage/container-types/?laboratory_isnull=true"
    )
    assert response.status_code == 200
    assert response.data["count"] == 1
    assert response.data["results"][0]["name"] == "Общая"


def test_container_type_filter_is_core(auth_client, db):
    ContainerType.objects.create(name="Обычная", is_core=False)
    ContainerType.objects.create(name="Керн", is_core=True)
    response = auth_client.get("/api/v1/storage/container-types/?is_core=true")
    assert response.status_code == 200
    assert response.data["count"] == 1
    
# ============================================================
# Container — PDF этикетки (2.1-bundle-3)
# ============================================================
def test_container_label_pdf_requires_auth(anon_client, db):
    """Без аутентификации — 401/403."""
    response = anon_client.get("/api/v1/storage/containers/1/label.pdf/")
    assert response.status_code in (401, 403)


def test_container_label_pdf_404_for_missing_container(auth_client, db):
    """Несуществующая тара — 404."""
    response = auth_client.get(
        "/api/v1/storage/containers/99999/label.pdf/"
    )
    assert response.status_code == 404


def test_container_label_pdf_returns_pdf(auth_client, container_type):
    """Пустая тара — валидный PDF."""
    c = Container.objects.create(
        container_number="T-PDF-001", container_type=container_type,
    )
    response = auth_client.get(
        f"/api/v1/storage/containers/{c.pk}/label.pdf/"
    )
    assert response.status_code == 200
    assert response["Content-Type"] == "application/pdf"


def test_container_label_pdf_signature(auth_client, container_type):
    """Первые 4 байта ответа — %PDF."""
    c = Container.objects.create(
        container_number="T-PDF-002", container_type=container_type,
    )
    response = auth_client.get(
        f"/api/v1/storage/containers/{c.pk}/label.pdf/"
    )
    content = b"".join(response.streaming_content)
    assert content[:4] == b"%PDF"


def test_container_label_pdf_content_disposition(auth_client, container_type):
    """Заголовок Content-Disposition содержит номер тары."""
    c = Container.objects.create(
        container_number="T-PDF-003", container_type=container_type,
    )
    response = auth_client.get(
        f"/api/v1/storage/containers/{c.pk}/label.pdf/"
    )
    assert "T-PDF-003" in response["Content-Disposition"]


def test_container_label_pdf_with_samples(
    auth_client, container_type, db,
):
    """Тара с пробами — PDF валидный."""
    from apps.samples.catalogs import ResearchType
    from apps.samples.models import Sample

    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    c = Container.objects.create(
        container_number="T-PDF-004", container_type=container_type,
    )
    for i in range(1, 4):
        Sample.objects.create(
            sample_number=f"TAA-{i:03d}",
            research_type=rt,
            container=c,
        )
    response = auth_client.get(
        f"/api/v1/storage/containers/{c.pk}/label.pdf/"
    )
    assert response.status_code == 200
    content = b"".join(response.streaming_content)
    assert content[:4] == b"%PDF"


# ============================================================
# Container — fill-samples (2f-7f)
# ============================================================
def test_fill_samples_retains_draft_fields(auth_client, container_type):
    """
    Проверяет, что после заполнения тары пробами, черновые поля
    (draft_work_order_coded, draft_work_order_incoming, draft_research_type_id,
    draft_site_id) не обнуляются, а сохраняются согласно переданным данным.
    """
    from apps.samples.catalogs import ResearchType, Site
    
    rt = ResearchType.objects.create(code="ШЛ", name="Шлифы")
    site = Site.objects.create(code="TST", name="Тест")
    
    # Создаём пустую тару-заготовку
    c = Container.objects.create(
        container_type=container_type,
    )
    
    payload = {
        "container_number": "T-FIX-001",
        "work_order_coded": "CODED-123",
        "work_order_incoming": "INC-456",
        "research_type_id": rt.pk,
        "site_id": site.pk,
        "sample_groups": [
            {
                "prefix": "TAA",
                "middle": "123",
                "sequence_from": 1,
                "sequence_to": 2
            }
        ]
    }
    
    response = auth_client.post(
        f"/api/v1/storage/containers/{c.pk}/fill-samples/",
        payload,
        format="json"
    )
    
    assert response.status_code == 201
    
    # Проверяем, что draft-поля не потерялись (баг 2f-7f)
    c.refresh_from_db()
    assert c.draft_work_order_coded == "CODED-123"
    assert c.draft_work_order_incoming == "INC-456"
    assert c.draft_research_type_id == rt.pk
    assert c.draft_site_id == site.pk