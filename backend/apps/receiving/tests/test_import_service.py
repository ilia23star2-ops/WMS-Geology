"""
Тесты сервиса импорта.

Покрывают:
- базовое создание Receipt + ReceiptItem;
- фильтр по дате (`target_date`);
- установку `expected_date`;
- обработку дубликата (`cancel` / `overwrite` / `create`);
- ошибки (нет участка, нет типа исследования).

Изменения (receiving-1a):
- `ParsedRow.date` → `ParsedCell.dates` (список дат).

Изменения (receiving-1a-2):
- У `ParsedCell` обязательное поле `container_type_name`.
"""

from datetime import date

import pytest

from apps.receiving.models import ImportSession, Receipt, ReceiptItem
from apps.receiving.parsers.types import (
    ParsedCell,
    ParsedRow,
    ParsedSheet,
    ParsedWorkbook,
)
from apps.receiving.services import apply_import, build_receipt_from_parsed
from apps.samples.catalogs import Organization, ResearchType, Site


@pytest.fixture
def session(db):
    return ImportSession.objects.create(file="imports/test.xlsx")


@pytest.fixture
def site(db):
    return Site.objects.create(
        code="TST",
        name="Тестовый",
        match_patterns=["TST", "Тест"],
    )


@pytest.fixture
def research_types(db):
    ResearchType.objects.create(code="ШЛ", name="Шлифы")
    ResearchType.objects.create(code="ХА", name="Хим")
    return ResearchType.objects.all()


@pytest.fixture
def laboratory(db):
    return Organization.objects.create(code="ЛАБ-1", name="Лаборатория 1")


def _make_parsed(
    sheet_name: str = "Тестовый",
    rows: list | None = None,
) -> ParsedWorkbook:
    if rows is None:
        rows = [
            ParsedRow(
                work_order_number="Тест001",
                cells=[
                    ParsedCell(
                        research_type_code="ШЛ",
                        containers_count=5,
                        container_type_name="Ящики",
                    ),
                    ParsedCell(
                        research_type_code="ХА",
                        containers_count=3,
                        container_type_name="Ящики",
                    ),
                ],
            ),
            ParsedRow(
                work_order_number="Тест002",
                cells=[
                    ParsedCell(
                        research_type_code="ШЛ",
                        containers_count=2,
                        container_type_name="Ящики",
                    ),
                ],
            ),
        ]
    return ParsedWorkbook(sheets=[
        ParsedSheet(sheet_name=sheet_name, rows=rows),
    ])


# ============================================================
# Базовое создание
# ============================================================
def test_build_receipt_success(db, session, site, research_types):
    parsed = _make_parsed()
    receipts, errors = build_receipt_from_parsed(parsed, session)
    assert len(receipts) == 1
    assert errors == []
    receipt = receipts[0]
    assert receipt.site == site
    assert receipt.status == Receipt.STATUS_EXPECTED
    assert receipt.expected_date is None
    assert receipt.items.count() == 3


def test_build_receipt_with_expected_date(db, session, site, research_types):
    parsed = _make_parsed()
    target = date(2026, 10, 12)
    receipts, _ = build_receipt_from_parsed(
        parsed, session, expected_date=target,
    )
    assert receipts[0].expected_date == target


def test_build_receipt_with_laboratory(
    db, session, site, research_types, laboratory,
):
    parsed = _make_parsed()
    receipts, _ = build_receipt_from_parsed(parsed, session, laboratory)
    assert receipts[0].laboratory == laboratory


def test_build_receipt_site_not_found(db, session, research_types):
    parsed = _make_parsed(sheet_name="НЕИЗВЕСТНЫЙ")
    receipts, errors = build_receipt_from_parsed(parsed, session)
    assert receipts == []
    assert len(errors) == 1
    assert "Участок не найден" in errors[0]["error"]


def test_build_receipt_research_type_not_found(db, session, site):
    ResearchType.objects.create(code="ШЛ", name="Шлифы")
    parsed = _make_parsed()
    receipts, errors = build_receipt_from_parsed(parsed, session)
    assert len(receipts) == 1
    assert len(errors) == 1
    assert "ХА" in errors[0]["error"]
    assert receipts[0].items.count() == 2


def test_build_receipt_creates_work_orders(db, session, site, research_types):
    from apps.work_orders.models import WorkOrder
    parsed = _make_parsed()
    build_receipt_from_parsed(parsed, session)
    assert WorkOrder.objects.filter(order_number="Тест001").exists()
    assert WorkOrder.objects.filter(order_number="Тест002").exists()


def test_build_receipt_links_work_order_to_site(
    db, session, site, research_types,
):
    parsed = _make_parsed()
    build_receipt_from_parsed(parsed, session)
    from apps.work_orders.models import WorkOrder
    wo = WorkOrder.objects.get(order_number="Тест001")
    assert wo.site == site


def test_build_receipt_item_fields(db, session, site, research_types):
    parsed = _make_parsed()
    receipts, _ = build_receipt_from_parsed(parsed, session)
    items = receipts[0].items.all()
    item_shl = items.filter(research_type__code="ШЛ").first()
    assert item_shl.expected_samples_count == 5
    assert item_shl.expected_work_order_number == "Тест001"
    assert item_shl.expected_research_type_code == "ШЛ"
    assert item_shl.expected_site_code == "TST"
    assert item_shl.work_order.order_number == "Тест001"
    assert item_shl.site == site
    assert item_shl.status == ReceiptItem.STATUS_EXPECTED


# ============================================================
# Фильтр по дате
# ============================================================
def test_apply_import_filter_by_date(db, session, site, research_types):
    rows = [
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
        ParsedRow(
            work_order_number="Тест002",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=3,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 13)],
                ),
            ],
        ),
    ]
    parsed = _make_parsed(rows=rows)

    receipts, errors = apply_import(
        parsed, session, target_date=date(2026, 10, 12),
    )
    assert errors == []
    assert len(receipts) == 1
    assert receipts[0].expected_date == date(2026, 10, 12)

    items = receipts[0].items.all()
    assert items.count() == 1
    assert items.first().expected_work_order_number == "Тест001"


def test_apply_import_date_not_found(db, session, site, research_types):
    rows = [
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
    ]
    parsed = _make_parsed(rows=rows)

    receipts, errors = apply_import(
        parsed, session, target_date=date(2026, 10, 20),
    )
    session.refresh_from_db()
    assert receipts == []
    assert session.status == ImportSession.STATUS_ERROR


def test_apply_import_filter_across_sheets(db, session, research_types):
    Site.objects.create(code="TST", name="Тестовый")
    Site.objects.create(code="СЕВ", name="Северный")

    rows_tst = [
        ParsedRow(
            work_order_number="T-1",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=1,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
    ]
    rows_sev = [
        ParsedRow(
            work_order_number="S-1",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=2,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
        ParsedRow(
            work_order_number="S-2",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=3,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 13)],
                ),
            ],
        ),
    ]

    parsed = ParsedWorkbook(sheets=[
        ParsedSheet(sheet_name="Тестовый", rows=rows_tst),
        ParsedSheet(sheet_name="Северный", rows=rows_sev),
    ])

    receipts, errors = apply_import(
        parsed, session, target_date=date(2026, 10, 12),
    )
    assert errors == []
    assert len(receipts) == 2

    total_items = sum(r.items.count() for r in receipts)
    assert total_items == 2


# ============================================================
# Дубликат
# ============================================================
def test_apply_import_duplicate_cancel(db, session, site, research_types):
    Receipt.objects.create(
        receipt_number="EXISTING-001",
        site=site,
        expected_date=date(2026, 10, 12),
        status=Receipt.STATUS_EXPECTED,
    )
    parsed = _make_parsed(rows=[
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
    ])

    receipts, errors = apply_import(
        parsed, session,
        target_date=date(2026, 10, 12),
        duplicate_action="cancel",
    )
    assert receipts == []
    assert len(errors) == 1
    assert errors[0]["error"] == "DUPLICATE_DATE"
    assert errors[0]["existing_receipt_number"] == "EXISTING-001"

    session.refresh_from_db()
    assert session.status == ImportSession.STATUS_ERROR

    assert Receipt.objects.filter(
        receipt_number="EXISTING-001",
    ).exists()


def test_apply_import_duplicate_overwrite(db, session, site, research_types):
    old = Receipt.objects.create(
        receipt_number="EXISTING-OLD",
        site=site,
        expected_date=date(2026, 10, 12),
        status=Receipt.STATUS_EXPECTED,
    )
    parsed = _make_parsed(rows=[
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
    ])

    receipts, errors = apply_import(
        parsed, session,
        target_date=date(2026, 10, 12),
        duplicate_action="overwrite",
    )
    assert len(receipts) == 1
    assert errors == []
    assert not Receipt.objects.filter(pk=old.pk).exists()
    assert receipts[0].expected_date == date(2026, 10, 12)


def test_apply_import_duplicate_create(db, session, site, research_types):
    Receipt.objects.create(
        receipt_number="EXISTING-001",
        site=site,
        expected_date=date(2026, 10, 12),
        status=Receipt.STATUS_EXPECTED,
    )
    parsed = _make_parsed(rows=[
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
    ])

    receipts, errors = apply_import(
        parsed, session,
        target_date=date(2026, 10, 12),
        duplicate_action="create",
    )
    assert len(receipts) == 1
    assert errors == []
    assert Receipt.objects.filter(
        expected_date=date(2026, 10, 12),
    ).count() == 2


# ============================================================
# Без target_date
# ============================================================
def test_apply_import_without_target_date(db, session, site, research_types):
    rows = [
        ParsedRow(
            work_order_number="Тест001",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=5,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 12)],
                ),
            ],
        ),
        ParsedRow(
            work_order_number="Тест002",
            cells=[
                ParsedCell(
                    research_type_code="ШЛ",
                    containers_count=3,
                    container_type_name="Ящики",
                    dates=[date(2026, 10, 13)],
                ),
            ],
        ),
    ]
    parsed = _make_parsed(rows=rows)

    receipts, errors = apply_import(parsed, session)
    assert errors == []
    assert len(receipts) == 1
    assert receipts[0].expected_date is None
    assert receipts[0].items.count() == 2


# ============================================================
# Общие проверки apply_import
# ============================================================
def test_apply_import_success(db, session, site, research_types):
    parsed = _make_parsed()
    receipts, errors = apply_import(parsed, session)
    session.refresh_from_db()
    assert errors == []
    assert session.status == ImportSession.STATUS_APPLIED
    assert session.receipt == receipts[0]


def test_apply_import_with_errors(db, session, site):
    ResearchType.objects.create(code="ШЛ", name="Шлифы")
    parsed = _make_parsed()
    receipts, errors = apply_import(parsed, session)
    session.refresh_from_db()
    assert len(errors) == 1
    assert session.status == ImportSession.STATUS_PARSED
    assert session.receipt == receipts[0]


def test_apply_import_no_sheets(db, session):
    parsed = ParsedWorkbook()
    receipts, errors = apply_import(parsed, session)
    session.refresh_from_db()
    assert receipts == []
    assert session.status == ImportSession.STATUS_ERROR


def test_apply_import_site_not_found(db, session, research_types):
    parsed = _make_parsed(sheet_name="НЕИЗВЕСТНЫЙ")
    receipts, errors = apply_import(parsed, session)
    session.refresh_from_db()
    assert receipts == []
    assert session.status == ImportSession.STATUS_ERROR


def test_apply_import_idempotent_work_orders(db, session, site, research_types):
    from apps.work_orders.models import WorkOrder
    parsed = _make_parsed()
    apply_import(parsed, session)
    count_after_first = WorkOrder.objects.count()

    session2 = ImportSession.objects.create(file="imports/test2.xlsx")
    apply_import(parsed, session2)
    assert WorkOrder.objects.count() == count_after_first