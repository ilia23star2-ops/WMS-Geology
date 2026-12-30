# API.md — контракты API

> **Обновлено:** 2026-12-18 · **Блоков:** 2

> Базовый URL: `/api/v1/`
> Формат: JSON, UTF-8.
> Аутентификация: JWT.
> Пагинация: `?page=1&per_page=50`, ответ — `{count, next, previous, results}`.

---

<!-- b:tldr -->
## ⚡ Коротко

- **Что здесь:** контракты REST API — эндпоинты, форматы запросов/ответов, фильтры.
- **Ресурсы:** пробы, наряд-заказы, топология, тара/поддоны, партии печати, приёмка рейсов, импорт, выборка/отправка.
- **Формат:** JSON, JWT, пагинация; формат ошибок единый.
- **Связано:** схема данных — [DATABASE](DATABASE.md), сценарии — [SCENARIOS](SCENARIOS.md).

<!-- b:body -->

## Healthcheck

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/health/` | `200` без авторизации, `{status, service, time}` |

**`GET /health/`** — вне `/api/v1/`, без JWT. Используется Mobile (`c-6c`) для auto-detect сети. Не обращается к БД.

**Пример ответа:**

```json
{
  "status": "ok",
  "service": "wms-geology",
  "time": "2026-11-02T12:00:00.000000+00:00"
}
```

---

## Аутентификация

| Метод | Путь | Что делает |
|---|---|---|
| `POST` | `/auth/login` | Логин → access/refresh токены |
| `POST` | `/auth/refresh` | Обновление access-токена |
| `POST` | `/auth/logout` | Logout (blacklist refresh) |
| `GET` | `/auth/me` | Текущий пользователь |
| `POST` | `/auth/code-login/` | Одноразовый код → JWT |
| `POST` | `/auth/offline-login/` | Offline-токен → JWT (привязка к `device_id`) |
| `GET` | `/auth/access-tokens/` | Список токенов (свои + созданные) |
| `POST` | `/auth/access-tokens/` | Создать токен (QR) |
| `POST` | `/auth/access-tokens/{id}/revoke/` | Отозвать |

---

## Пробы (`Samples`)

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/samples` | Список с фильтрами |
| `GET` | `/samples/{id}` | Одна проба |
| `POST` | `/samples` | Создать пробу |
| `PATCH` | `/samples/{id}` | Обновить |
| `DELETE` | `/samples/{id}` | Удалить (hard; 409 при `ProtectedError`) |
| `POST` | `/samples/{id}/dispose/` | Утилизировать (soft) |
| `POST` | `/samples/{id}/restore/` | Вернуть из утилизации |
| `GET` | `/samples/grouped/` | Сгруппированный список |

**Фильтры `GET /samples`:**
- `q` — частичный поиск по номеру (`icontains`);
- `sample_number` — частичный поиск (`icontains`);
- `research_type` — ID типа исследования;
- `research_type_code` — код типа (ШЛ, ХА);
- `work_order` — номер Н/З (входящий **или** зашифрованный);
- `site`, `site_code` — участок;
- `well_id`, `container_id`, `status`;
- `no_work_order=true` — пробы без Н/З;
- `show_disposed=true` — показать утилизированные;
- **`updated_since=<ISO 8601>`** — только с `updated_at > момента` (c-6b);
- `page`, `per_page` — пагинация.

**`updated_since` (`c-6b`):**
- ISO 8601 с таймзоной (UTC, `Z` или `+00:00`).
- Naive datetime → 400 (`{"updated_since": ["updated_since должен содержать таймзону..."]}`).
- Невалидный ISO → 400.
- Пусто → без фильтра (полный Pull).

**Пример `GET /samples?q=34076001`:**

```json
{
  "count": 3,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 1,
      "sample_number": "TAA-A34076001-001",
      "research_type": 1,
      "research_type_name": "Шлифы",
      "container": 10,
      "container_number": "T-001",
      "current_work_order": 11,
      "current_work_order_number": "TST0001",
      "status": "IN_STORAGE",
      "current_location": "Комната 1 / Стеллаж A / Пролёт 1 / Ярус 2 / Ячейка 1",
      "updated_at": "2026-11-02T10:00:00Z"
    }
  ]
}
```

**`current_location`** — вычисляемое поле:
- тара на поддоне в ячейке → `cell.full_address`;
- тара на полу в комнате → «На полу: <комната>»;
- тара без места → «Место не указано».

**Пример `POST /samples`:**

```json
{
  "sample_number": "TAA-A34076001-001",
  "research_type": 1,
  "container": 10,
  "well": 5,
  "depth_from": 120.5,
  "depth_to": 121.0,
  "site": 1,
  "current_work_order": 11
}
```

### `POST /samples/{id}/dispose/`

Soft-утилизация. `status=DISPOSED`, `disposed_at=now`, `disposed_by=user`, `disposal_reason` (опционально).

**Тело:** `{"disposal_reason": "Разбита"}` (опционально).

**Ответ 200:** `SampleSerializer`.

**Ошибки:** 404 — не найдена; 400 — уже утилизирована.

### `POST /samples/{id}/restore/`

Возврат. Сбрасывает `disposed_*`, `status=IN_STORAGE`.

**Тело:** `{}`.

**Ответ 200:** `SampleSerializer`.

**Ошибки:** 404 — не найдена; 400 — не в `DISPOSED`.

### `DELETE /samples/{id}/`

Hard-delete. `ProtectedError` (`PickListItem`, `ShipmentItem`) → 409.

### `GET /samples/grouped/`

Сгруппированный список. Группа = `(Н/З, ТИ)`. Пагинация по группам (20).

**Формат ответа:**

```json
{
  "count": 120,
  "next": null,
  "previous": null,
  "page_size": 20,
  "results": [
    {
      "work_order": {"id": 5, "number": "TST0001", "type": "CODED"},
      "research_type": {"id": 1, "code": "ШЛ", "name": "Шлифы"},
      "total_samples": 31,
      "containers": [
        {
          "container": {
            "id": 10,
            "number": "T-001",
            "status": "ACTIVE",
            "cell_id": 15,
            "pallet_id": 3
          },
          "location": "Комната 1 / A / S1 / A / 5",
          "samples": [
            {
              "id": 1,
              "sample_number": "TAA-A34076001-001",
              "status": "IN_STORAGE",
              "updated_at": "2026-11-02T10:00:00Z"
            }
          ]
        }
      ]
    }
  ]
}
```

Все фильтры `GET /samples` работают и для `grouped`.

---

## Наряд-заказы (`WorkOrders`)

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/work-orders` | Список |
| `GET` | `/work-orders/{id}` | Один Н/З со связанными |
| `POST` | `/work-orders` | Создать |
| `PATCH` | `/work-orders/{id}` | Обновить |
| `POST` | `/work-orders/{id}/link` | Связать INCOMING ↔ CODED |

**Фильтры:** `order_number`, `order_type`, `status`.

---

## Топология склада

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/storage/rooms` | Список комнат |
| `GET` | `/storage/racks?room_id=` | Стеллажи |
| `GET` | `/storage/sections?rack_id=` | Пролёты |
| `GET` | `/storage/tiers?section_id=` | Ярусы |
| `GET` | `/storage/cells?tier_id=` | Ячейки |
| `GET` | `/storage/cells/{id}` | Одна ячейка |
| `POST` | `/storage/cells` | Создать |
| `GET` | `/storage/sections/{id}/qr.pdf/` | PDF с QR секции |
| `GET` | `/storage/cells/{id}/qr.pdf/` | PDF с QR ячейки |
| `POST` | `/storage/sections/qr-batch/` | PDF с партией QR |

**QR топологии:** `Section.qr_code` / `Cell.qr_code` автогенерируются (`WMSG:SECTION:<id>` / `WMSG:CELL:<id>`). PDF: A4, QR 65×65, адрес под QR.

**`POST /storage/sections/qr-batch/`** — тело `{"items": [{"type": "SECTION"|"CELL", "id": int}, ...]}`.

---

**Поля ячейки в ответе списка (`GET /storage/cells`):** `containers_count` — число тар не-DISPOSED на поддоне; `capacity_limit` — лимит ячейки: `capacity_override` поддона по типу первой тары, иначе `max_on_standard_pallet` типа; `null` без поддона или тар. Тип тары: `max_on_floor_pallet` (NULL — как на стандартном). `section_code` / `tier_code` — коды секции и яруса (подписи на карточках/плитках).

## Тара и поддоны

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/storage/containers` | Список |
| `GET` | `/storage/containers/{id}` | Одна тара + пробы внутри |
| `POST` | `/storage/containers` | Создать одну |
| `PATCH` | `/storage/containers/{id}` | Обновить |
| `DELETE` | `/storage/containers/{id}` | Удалить (409 / `?force=true`) |
| `GET` | `/storage/containers/{id}/label.pdf/` | PDF-этикетка |
| `POST` | `/storage/containers/bulk-create/` | N тар-заготовок |
| `POST` | `/storage/containers/{id}/fill-samples/` | Заполнить пробами |
| `POST` | `/storage/containers/bulk-place/` | Разместить (ячейка / пол) |
| `POST` | `/storage/containers/create-in-cell/` | Создать тару в ячейке |
| `GET` | `/storage/pallets` | Список поддонов |
| `POST` | `/storage/pallets` | Создать поддон |
| `GET` | `/storage/containers/{id}/history/` | Аудит тары |

**Фильтры контейнеров:**
- `pallet_id`, `floor_room_id`, `container_type_id`, `status`, `comment_template_id`;
- `draft_work_order_coded` (icontains), `draft_research_type_id`;
- **`updated_since=<ISO 8601>`** — только с `updated_at > момента` (c-6b).

**c-2.x-lifecycle-1:** `ContainerType.is_disposable` (boolean). `Container.status` + `DISPOSED` (утилизирована). `GET /storage/containers/?show_disposed=true` — показать утилизированные (по умолчанию скрыты, как Sample).

**Статусы контейнера:**
- `PENDING_FILLING` — «Ожидает заполнения» (создана, проб нет);
- `PENDING_PLACEMENT` — «Ожидает размещения» (пробы есть, места нет);
- `ACTIVE` — «Размещена»;
- `IN_TRANSIT` — «В пути»;
- `ISSUED` — «Выдана».

**`ContainerSerializer` (c-6a, денормализация):**
- `container_type` (ID) + `container_type_name` (строка);
- `floor_room` (ID) + `floor_room_name` (строка);
- `pallet` (ID) + `cell_id` (ID) + `cell_full_address` (строка);
- `comment_template` (ID) + `comment_template_text` (строка);
- `draft_site` (ID) + `draft_site_name` (строка);
- `draft_research_type` (ID) + `draft_research_type_name` (строка);
- `print_batch_status` — статус последней не-CANCELLED партии (`null` / `DRAFT` / `READY` / `PRINTED`).

**`?updated_since=` (c-6b):** ISO с таймзоной; naive / невалидный → 400; пусто — полный Pull.

**`DELETE /storage/containers/{id}/`:** `ProtectedError` (`PrintBatchItem`, пробы) → 409. `?force=true` — сначала удалить пробы, потом тару, одной транзакцией.

### `POST /storage/containers/bulk-create/`

Создать N тар-заготовок. Пробы добавляются отдельно (`fill-samples`).

**Тело:**

```json
{
  "containers": [
    {"container_number": "T-BULK-001", "container_type_id": 1},
    {"container_type_id": 1}
  ],
  "draft_site_id": 1,
  "draft_research_type_id": 1,
  "draft_work_order_coded": "TST0001",
  "draft_work_order_incoming": "02-Тест001"
}
```

**Логика:**
- Каждая тара — `PENDING_FILLING`.
- `container_number` опционален (`NULL` — заготовка).
- Draft-поля сохраняются.
- `status` в теле не принимается.

**Ответ 201:** `{created_containers: [...], total_containers: N}`.

**Ошибки:** 400 — номер уже есть, `container_type_id` не найден, номера не уникальны в запросе, пустой `containers`.

### `POST /storage/containers/{id}/fill-samples/`

Заполнить тару пробами.

**Тело:**

```json
{
  "container_number": "T-FILL-001",
  "work_order_coded": "TST0001",
  "work_order_incoming": "02-Тест001",
  "research_type_id": 1,
  "site_id": 1,
  "sample_groups": [
    {
      "prefix": "TAA-A",
      "middle": "34076",
      "sequence_from": 1,
      "sequence_to": 5,
      "sequence_digits": 3,
      "well_name": null,
      "status": "NORMAL"
    },
    {
      "prefix": "TST",
      "middle": "124",
      "sequence_from": 1,
      "sequence_to": 3,
      "well_name": "124",
      "status": "SELECTED"
    }
  ]
}
```

**Логика:**
- Найти/создать `WorkOrder` (CODED). Если `work_order_incoming` — связать INCOMING ↔ CODED.
- Одна тара = один ТИ. Пробы другого ТИ — 400.
- `container_number` опционален; если задан и пуст — присвоить; если уже есть — не перезаписывать.
- Статус: `PENDING_FILLING → PENDING_PLACEMENT`.
- Статусы проб синхронизируются (кроме `SELECTED`, `DISPOSED`).
- Draft-поля обновляются из запроса (1.69).

**Ответ 201:**

```json
{
  "container_id": 10,
  "container_number": "T-FILL-001",
  "created_samples": [
    {"id": 1, "sample_number": "TAA-A34076001", "status": "PENDING_PLACEMENT"},
    {"id": 2, "sample_number": "TAA-A34076002", "status": "PENDING_PLACEMENT"}
  ],
  "total_samples": 2
}
```

**Ошибки:** 404 — тара не найдена; 400 — `research_type_id`/`site_id` не найдены, `sequence_from > sequence_to`, диапазон > 1000, пробы другого ТИ.

### `POST /storage/containers/bulk-place/`

Разместить тары в ячейку (через поддон) или на пол.

**Тело:**

```json
{"container_ids": [10, 11, 12], "cell_id": 5}
```

или

```json
{"container_ids": [10], "floor_room_id": 2}
```

**Логика:** `cell_id` — поддон создаётся, если нет; `floor_room_id` — на пол. Статус → `ACTIVE`.

**Ответ 200:** `{"message": "..."}`.

### `POST /storage/containers/create-in-cell/`

Атомарно: создать тару + заполнить + привязать к ячейке.

**Тело:**

```json
{
  "cell_id": 5,
  "container_type_id": 1,
  "container_number": "T-123",
  "work_order_coded": "Sev00544",
  "research_type_id": 1,
  "site_id": 1,
  "sample_groups": [...]
}
```

**Ответ 201:** `{container_id, container_number, total_samples}`.

### `GET /storage/containers/{id}/history/`

Аудит тары. Возвращает `AuditLog` по `entity_type="Container"`, `entity_id=id`, `-created_at`.

**Формат:**

```json
[
  {
    "id": 1,
    "user": 1,
    "username": "admin",
    "action": "CREATE",
    "action_display": "Создана",
    "entity_type": "Container",
    "entity_id": 42,
    "old_value": null,
    "new_value": {"status": "PENDING_FILLING", "container_number": "T-001", "container_type_id": 3, "pallet_id": null, "floor_room_id": null, "sample_count": 0},
    "created_at": "2026-11-02T10:00:00Z"
  }
]
```

**Действия:** `CREATE`, `UPDATE`, `DELETE`, `FILL_SAMPLES`, `PLACE`, `CREATE_IN_CELL`.

---

## Партии печати (`PrintBatch`)

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/labels/print-batches` | Список партий |
| `GET` | `/labels/print-batches/{id}` | Одна партия с items |
| `POST` | `/labels/print-batches` | Создать черновик |
| `PATCH` | `/labels/print-batches/{id}` | Изменить (`name`, `comment` — в любом статусе) |
| `DELETE` | `/labels/print-batches/{id}` | Hard-delete (только `DRAFT` / `CANCELLED`) |
| `POST` | `/labels/print-batches/{id}/add-containers/` | Добавить тары |
| `POST` | `/labels/print-batches/{id}/remove-container/` | Убрать тару |
| `POST` | `/labels/print-batches/{id}/mark-ready/` | `DRAFT → READY` |
| `POST` | `/labels/print-batches/{id}/cancel/` | Отмена (soft) |
| `GET` | `/labels/print-batches/{id}/pdf/` | PDF (`READY → PRINTED` авто) |
| `GET` | `/labels/print-batches/{id}/companion.pdf/` | Сопроводительный лист |
| `POST` | `/labels/print-batches/{id}/mark-printed/` | Ручная пометка `PRINTED` |

**Ограничения:**
- `PUT` — запрещён (405).
- Изменять/наполнять — только `DRAFT`.
- Отменить — `DRAFT` и `READY`, нельзя `PRINTED` и `CANCELLED`.

**Фильтры:** `?status=`, `?print_type=`.

---

## Приёмка рейсов (`Receiving`)

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/receipts` | Список партий |
| `GET` | `/receipts/{id}` | Одна партия |
| `POST` | `/receipts/{id}/confirm` | Подтвердить (ручной override) |
| `POST` | `/receipts/{id}/cancel` | Отменить |
| `GET` | `/receipts/{id}/conflicts/` | Неразобранные `NEEDS_CONFIRMATION` |
| `POST` | `/receipts/{id}/resolve-conflicts/` | Разобрать конфликты |
| `POST` | `/receipts/{id}/check/` | Сверка тары (batch) |
| `POST` | `/receipts/{id}/complete/` | Завершить приёмку |
| `GET` | `/receipts/{id}/act/` | PDF «Акт приёмки» (только `CONFIRMED`) |
| `GET` | `/receipt-items` | Строки партии |
| `DELETE` | `/receipt-items/{id}` | Удалить строку (каскад) |
| `GET` | `/import-sessions` | Сессии импорта |
| `POST` | `/import-sessions/upload/` | Excel → Receipt + ReceiptItem |
| `POST` | `/import-sessions/import-shipment/` | Excel → Shipment + Receipt + Container |

**Фильтры `GET /receipts`:** `status`, `laboratory_id`, `site_id`, `shipment_id`.
**Фильтры `GET /receipt-items`:** `receipt_id`, `status`, `container_id`.

### `GET /receipts/{id}/conflicts/`

Неразобранные (`code=NEEDS_CONFIRMATION`, `resolved != true`). С полями вопроса, `question_index`, `suggested_count`.

### `POST /receipts/{id}/resolve-conflicts/`

**Тело:** `{"conflicts": [{"question_index": 3, "containers_count": 2}]}`.

Создаёт N `ReceiptItem` (без `Container`), помечает вопрос `resolved`.

**Ответ 200:** `{receipt_id, created_items_count, resolved_conflicts_count, total_conflicts_count, errors: []}`.

**Ошибки 400:** невалидный индекс, уже разобран, `containers_count > declared_count`, дубликат `question_index`.

### `POST /receipts/{id}/check/`

**Тело:**

```json
{"items": [{"item_id": 101, "matched": true, "container_number": "1"}, {"item_id": 102, "matched": false}]}
```

**Логика:**
- `matched=true` → `Container` со статусом **`PENDING_FILLING`**, присвоить номер, `ReceiptItem.status=MATCHED`.
- `matched=false` → удалить `Container` (если нет проб), `ReceiptItem.status=MISSING`.
- `Receipt.status=IN_PROGRESS`.

**Ответ 200:** `{receipt_id, total_items_count, matched_count, missing_count, errors: []}`.

**Ошибки 400:** строка не из партии, `container_type` не заполнен, дубликат номера.

### `POST /receipts/{id}/complete/`

**Проверки:** нет неразобранных `NEEDS_CONFIRMATION`; нет `ReceiptItem.status=EXPECTED`.

**Действия:** `Receipt.status=CONFIRMED`, `received_at=now`; `Shipment.status=RECEIVED` или `PARTIALLY_RECEIVED`.

**Ответ 200:** `{receipt_id, status, total_items_count, matched_count, missing_count, other_count, shipment_id, shipment_status, errors: []}`.

**Ошибки 400:** остались конфликты; `EXPECTED`; партия пуста; уже `CONFIRMED`/`CANCELLED`.

### `GET /receipts/{id}/act/`

PDF «Акт приёмки». Только `Receipt.status=CONFIRMED`.

**Ответ 200:** `application/pdf`, `Content-Disposition: inline; filename="act_<receipt_number>.pdf"`.

**Ошибки 400:** статус не `CONFIRMED`.

### `DELETE /receipt-items/{id}/`

Каскад: пробы → тара → строка. Одна транзакция.

**Ошибки:** 404 — нет; 409 — проба защищена (`PickListItem` / `ShipmentItem`) или тара защищена (`PrintBatchItem`).

### `POST /import-sessions/upload/`

Старый импорт: `Receipt` + `ReceiptItem`, **без** `Shipment` и `Container`.

**Form-data:**
- `file` — обязателен (`.xlsx` / `.xlsm`);
- `target_date` — обязателен (ISO `2026-10-12` или рус. `12.10.2026`);
- `duplicate_action` — `cancel` / `overwrite` / `create` (default `cancel`).

**Ответ 200:** `{import_session_id, status, file_format, sheets_count, rows_count, containers_count, parse_errors, receipts}`.
**Ответ 409:** `DUPLICATE_DATE`.

### `POST /import-sessions/import-shipment/`

Новый импорт: создаёт рейс целиком.
- `Shipment` (INBOUND, SENT, site=NULL);
- один `Receipt` (`site=NULL`, `shipment=shipment`);
- `ReceiptItem` на каждую тару (`expected_samples_count=1`);
- `Container` (`status=IN_TRANSIT`, `container_number=NULL`, draft-поля).

**Form-data:**
- `file` — обязателен (`.xlsx` / `.xlsm`);
- `target_date` — обязателен;
- `shipment_number` — опционален (`Р-{year}-NNN` по умолчанию);
- `laboratory_id` — опционален.

**Спорные ячейки** — в `parse_errors` с `code=NEEDS_CONFIRMATION` и `reason`: `no_dates`, `multi_date_match`, `target_date_not_matched`. Такие ячейки **пропускаются**, `status=PARSED` (не `APPLIED`).

**Ответ 200:** `{import_session_id, status, shipment_id, shipment_number, receipt_id, receipt_number, containers_count, questions_count, parse_errors}`.

**Ошибки:** 400 — нет файла / плохая дата / неподдерживаемый формат; 200 + `status=ERROR`, `shipment_id=null` — нечего создавать.

**Формат Excel:**
- 1–2 строки «шапки» до заголовков (`MAX_HEADER_SEARCH=20`).
- Строка заголовков: `№ Наряд-заказа` / `Н/З` / `Наряд` + блоки типов + `Дата`.
- **Сразу после заголовков** — строка **типа тары** (`Ящики`, `Биг-бэг`). Обязательна для каждой колонки типа.
- Каждый блок «типы + Дата» — своя дата. В ячейке «Дата» — список через запятую.
- Количество тары: число или `1+1` (сумма).
- Дата без года (`13.08`) — текущий год.

---

## Формат ошибок

Единый для всех 4xx/5xx:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Номер пробы обязателен",
    "details": {"sample_number": "required"}
  }
}
```

Коды: `VALIDATION_ERROR`, `NOT_FOUND`, `PERMISSION_DENIED`, `CONFLICT`, `INTERNAL_ERROR`.

**Исключение** — custom actions, возвращающие простую форму:

```json
{"error": "<строка>"}
```

Так делают: `check`, `complete`, `act`, `dispose`, `restore`, `destroy` (409), `delete receipt-item` (409), `qr-batch` (400/404), `bulk-place`, `create-in-cell`.

**`?updated_since=` (c-6b) — DRF ValidationError:**

```json
{"updated_since": ["updated_since должен содержать таймзону (UTC, суффикс Z)."]}
```

---

## Отправка (Shipments, c-2.x-shipments-1)

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/shipments` | Список рейсов (фильтры: direction, status, laboratory_id, site_id) |
| `GET` | `/shipments/{id}` | Один рейс с `container_items` |
| `POST` | `/shipments` | Создать рейс (DRAFT) |
| `PATCH` | `/shipments/{id}` | Обновить (`name`, `shipment_date`, `laboratory`…) |
| `DELETE` | `/shipments/{id}` | Удалить рейс |
| `POST` | `/shipments/{id}/add-containers/` | Добавить тары (OUTBOUND, DRAFT/ASSEMBLED) |
| `POST` | `/shipments/{id}/remove-container/` | Убрать тару (OUTBOUND, DRAFT/ASSEMBLED) |
| `POST` | `/shipments/{id}/add-from-pick-list/` | Добавить пробы из выборки (пробы, не тары) |
| `POST` | `/shipments/{id}/assemble/` | DRAFT → ASSEMBLED |
| `POST` | `/shipments/{id}/send/` | DRAFT/ASSEMBLED → SENT (тары и пробы → IN_TRANSIT) |
| `POST` | `/shipments/{id}/cancel/` | Отмена (до RECEIVED) |
| `POST` | `/shipments/{id}/repack-samples/` | Переложить часть проб в другую тару (OUTBOUND, DRAFT/ASSEMBLED) |

**Статусы:** `DRAFT` / `ASSEMBLED` / `SENT` / `RECEIVED` / `PARTIALLY_RECEIVED` / `RETURNED` / `CANCELLED` / `LOST`.

**Направления:** `OUTBOUND` (мы → лаборатория), `INBOUND` (лаборатория → мы).

**Модель:** `Shipment` содержит `name` (опционально), `container_items` (список тар через `ShipmentContainerItem` — только для OUTBOUND).

**Поведение `send`:** для каждой тары в рейсе: `Container.status = IN_TRANSIT`; все пробы внутри синхронизируются (`Sample.status = IN_TRANSIT`, см. решение 1.110).

**Поведение `repack-samples`** (И-8, решение 1.115): тело `{from_container_id, to_container_id, sample_ids[]}`. Проба остаётся той же (`Sample.id`), меняется `container_id`; исходная тара остаётся `ACTIVE` с остатком; статусы прибывших проб приводятся к статусу целевой тары; целевая тара добавляется в рейс. Аудит — по обеим тарам (`AuditLog.action = repack_samples`). Ответ: `{shipment, moved_count, to_container_id, added_to_shipment}`.

**Ошибки `repack-samples`:** 400 — не OUTBOUND; статус не DRAFT/ASSEMBLED; пустой `sample_ids`; одинаковые тары; пробы не в исходной таре; конфликт типа исследования («одна тара = один ТИ»). 404 — тара или пробы не найдены. Формат `{"error": "..."}`.

---

## Открытые вопросы

- Версионирование API в URL или заголовке? → сейчас в URL.
- Лимит `per_page`? → предложить 200.
- Глобальный `/search` — пока не реализован. Используются фильтры `GET /samples?q=` и `?work_order=`.
- `POST /receiving/items/{id}/fill/` — заполнение заготовки приёмки — в разработке.
- GET/POST /api/v1/ocr/batches/ — поле username (read-only, имя пользователя) в дополнение к user id (6e-3-backend-4a).

- PATCH /api/v1/ocr/batches/{id}/ {status: SENT} — 400, если в пакете есть фото в статусах PENDING/PROCESSING/ERROR (6e-3-backend-4c).

## OCR: вердикты резолвера (6e-4-resolve-3)

Ответы `POST /api/v1/ocr/recognize/` и `POST /api/v1/ocr/tasks/{id}/zones/`
содержат добавочное поле `zone_verdicts` — список вердиктов по извлечённым
полям. Поле добавочное: старые клиенты игнорируют его.

Элемент списка:

| Поле | Тип | Значение |
|---|---|---|
| zone_type | str | тип зоны: site / research_type / work_order_coded / work_order_incoming |
| raw | str | сырой токен из extracted |
| canonical | str | токен после канонизации (canon.py) |
| value | str или null | найденное значение справочника |
| resolved | bool | однозначное совпадение со справочником |
| needs_input | bool | не найдено или неоднозначно — нужен человек |
| reason | str | причина при needs_input; «из памяти исправлений» — значение из OcrMemoryEntry |

`POST /api/v1/ocr/tasks/{id}/zones/` теперь также возвращает `extracted`
(пересчёт по сохранённым зонам), чтобы web показывал свежие значения
сразу после переразметки.

## Зоны (напольное хранение), 2026-11-27

- CRUD: `/storage/zones/`, `/storage/zone-rows/`, `/storage/floor-places/` (стандартные ViewSet).
- Поля зоны: id, room, code, name, qr_code, description. Ряд: id, zone, code, orientation, qr_code, description. Место: id, row, code, description.
- `GET /storage/zones/{id}/scheme/` — `{ id, code, rows: [ { id, code, orientation, places: [ { id, code, count, levels: [ { container_id, level } ] } ] } ] }`; `count` — число ACTIVE-тар на месте.
- Container: в ответах списка/детали + `floor_place_id`, `floor_level`.


### offline-uuid-1: UUID тары
- `POST /storage/containers/bulk-create/`: каждая тара может содержать `uuid` (UUID клиента). Повтор запроса с тем же `uuid` не создаёт дубль — возвращается существующая тара.
- `uuid` присутствует в ответе и в `ContainerSerializer` (read-only).


### research-types-rework (2026-12-28)
- `ResearchType`: + `match_patterns` (JSONB, слова поиска), − `sort_order`; ordering `code`; миграция samples 0015 (решение 1.155).
- `GET/POST/PATCH /api/v1/samples/research-types/`: `match_patterns` в ответах и телах; `sort_order` больше не принимается и не отдаётся.

### offline-uuid-4: UUID справочников
- `POST /research-types/`, `POST /sites/`, `POST /laboratories/`, `POST /storage/container-types/` принимают необязательное поле `uuid` (UUID клиента).
- Повтор запроса с тем же `uuid` **не создаёт дубль** — возвращается существующая запись (идемпотентность через UuidIdempotentCreateMixin).
- `uuid` присутствует в ответах справочников; если не передан — генерируется сервером.
- Миграции: samples 0011, storage 0016 (трёхшаговые: AddField null → uuid каждой строке → unique).


### offline-uuid-4в: UUID топологии
- `POST /storage/rooms/`, `/storage/racks/`, `/storage/sections/`, `/storage/tiers/`, `/storage/cells/` принимают необязательное поле `uuid`; оно есть в ответах.
- Идемпотентность работает **до** валидаторов уникальности: идентичный повтор (тот же uuid и тот же code/пара родитель+code) возвращает существующую запись, а не 400. Исправление распространяется и на справочники из 4а.
- Миграция storage 0017 — трёхшаговая, uuid роздан всем существующим строкам топологии.


### unlock-address: адрес ячейки собирает сервер
- `POST /storage/cells/`: `full_address` теперь необязательное. Если клиент его не прислал, сервер собирает адрес по родителям в формате веба: `Комната / Стеллаж / Секция / Ярус / Ячейка` (комната по имени, остальные по коду).
- Присланный клиентом адрес сохраняется как есть (веб продолжает присылать свой).
- Функция: `apps/storage/services/topology_address.py: cell_full_address(tier, code)`.


### offline-uuid-4г: идемпотентность заполнения пробами по op_id
- POST /storage/containers/{id}/fill-samples/ принимает необязательное поле "op_id" (UUID операции).
- Повтор запроса с тем же "op_id" и той же тарой возвращает уже созданные пробы, не создавая дублей (дедупликация по fill_op_id на Sample).
- Если "op_id" не передан — сервер генерирует новые пробы без привязки к операции (обратная совместимость).
- Миграция: samples 0012 (добавлено поле fill_op_id, nullable, индекс).


### offline-uuid-4д: зоны/ряды/стопки по схеме эпика
- `POST /storage/zones/`, `/storage/zone-rows/`, `/storage/floor-places/` принимают необязательное поле `uuid`; идемпотентность работает до валидаторов уникальности: идентичный повтор возвращает существующую запись, а не 400.
- Миграция 0018 — трёхшаговая, роздан всем существующим строкам.

## samples: check-existing (3.x-migration, 2026-12-14)
POST /api/v1/samples/check-existing/ — пакетная сверка номеров проб с БД.
Тело: numbers (список строк, обязательно, максимум 2000), work_order (номер Н/З, опц.), well_name (скважина, опц.), research_type (id типа, опц.).
Ответ 200: existing[] с id, sample_number, research_type, container_number, status, well_name, work_order_number.
400: numbers не список строк или больше 2000. Пустой numbers → existing: [].
RBAC как у чтения (IsWorkerOrLabWorkerOrHigher); утилизированные исключены; lab_worker видит только свою лабораторию.
Номер пробы не уникален: сверка сужается типом исследования / нарядом / скважиной.

## ocr: approve — скип существующих (3.x-migration, 2026-12-14)
POST /api/v1/ocr/tasks/{id}/approve/ — ответ дополнен полем samples_skipped_existing (int): сколько номеров пропущено, т.к. уже существуют в БД в рамках типа исследования.
samples_created — только новые пробы. Существующие номера вырезаются из групп, непрерывные остатки передаются в fill отдельными поддиапазонами.
Идемпотентность на уровне задачи прежняя (status DONE → ошибка повторного подтверждения).

## ocr: char-rules — выученные правила (learned-ui, 2026-12-21)
GET /api/v1/ocr/char-rules/ — ответ: applied[] (пары с hit_count>=2, контракт прежний) + rules[] (все пары sample_char: id, from, to, hit_count, applied, created_by, created_at, last_used_at) для экрана управления.
POST /api/v1/ocr/char-rules/ — тело: edits[] {original, clean}; обучение пар «буква→цифра»; ответ: learned (int), applied[], rules[].
POST /api/v1/ocr/char-rules/{id}/reset/ — откат: hit_count=0, пара падает ниже порога и не применяется; строка сохраняется. 200: {ok, rules[]}; 404: не найдено. Без миграции.
RBAC: IsAuthenticated на всех трёх. Мобилка endpoint не использует.

## Виды подготовки участка (SitePreparations)

**Ресурс:** `SitePreparation` — пара (участок, организация) с необязательным кодом-префиксом Н/З и графом типов исследования (узлы + рёбра-последовательность).

**Endpoint:** `/api/v1/site-preparations/`

**Фильтры:**
- `?site=<id>` — виды подготовки для конкретного участка
- `?organization=<id>` — виды подготовки для конкретной организации

**Методы:**

| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/v1/site-preparations/` | Список видов подготовки |
| POST | `/api/v1/site-preparations/` | Создание с графом (steps + edges) |
| GET | `/api/v1/site-preparations/{id}/` | Деталь вида подготовки с графом |
| PUT | `/api/v1/site-preparations/{id}/` | Полное замещение (граф передаётся целиком) |
| PATCH | `/api/v1/site-preparations/{id}/` | Частичное обновление; PATCH без steps/edges не трогает граф |
| DELETE | `/api/v1/site-preparations/{id}/` | Удаление вида подготовки (каскадно удаляет шаги и рёбра) |

**Поля POST/PUT:**
- `site` (int, обязательное) — ID участка
- `organization` (int, обязательное) — ID организации (должна входить в общий список участка)
- `code` (string, опциональное) — код-префикс Н/З для этой пары
- `steps` (array, опциональное) — узлы графа, объекты `{"research_type": "<код ТИ>"}`; типы должны входить в общий список участка
- `edges` (array, опциональное) — рёбра графа, объекты `{"from_research_type": "<код>", "to_research_type": "<код>"}`; оба кода должны присутствовать в steps

**Формат ошибок 400:**
- `{"organization": "Организация не входит в общий список участка."}`
- `{"steps": "Тип ГД не входит в общий список участка."}`
- `{"edges": "Цикл в графе подготовки: узел АД."}`
- `{"edges": "Ребро из ИНОЕ: нет такого шага."}`

**PATCH без графа:** `{"code": "12-Тест0002"}` → 200, граф остаётся прежним.

<!-- toc:auto -->

- [⚡ Коротко](#коротко)
- [Healthcheck](#healthcheck)
- [Аутентификация](#аутентификация)
- [Пробы (Samples)](#пробы-samples)
- [Наряд-заказы (WorkOrders)](#наряд-заказы-workorders)
- [Топология склада](#топология-склада)
- [Тара и поддоны](#тара-и-поддоны)
- [Партии печати (PrintBatch)](#партии-печати-printbatch)
- [Приёмка рейсов (Receiving)](#приёмка-рейсов-receiving)
- [Формат ошибок](#формат-ошибок)
- [Отправка (Shipments, c-2.x-shipments-1)](#отправка-shipments-c-2x-shipments-1)
- [Открытые вопросы](#открытые-вопросы)
- [OCR: вердикты резолвера (6e-4-resolve-3)](#ocr-вердикты-резолвера-6e-4-resolve-3)
- [Зоны (напольное хранение), 2026-11-27](#зоны-напольное-хранение-2026-11-27)
- [samples: check-existing (3.x-migration, 2026-12-14)](#samples-check-existing-3x-migration-2026-12-14)
- [ocr: approve — скип существующих (3.x-migration, 2026-12-14)](#ocr-approve-скип-существующих-3x-migration-2026-12-14)
- [Виды подготовки участка (SitePreparations)](#виды-подготовки-участка-sitepreparations)
- [ocr: char-rules — выученные правила (learned-ui, 2026-12-21)](#ocr-char-rules-выученные-правила-learned-ui-2026-12-21)

## OCR: напольное хранение (cell-manual-floor, 2026-12-30)

- `POST /api/v1/ocr/recognize/`: новое опциональное поле `floor_place_id` (int) — напольная стопка вместо ячейки. Вместе с `cell_id` → 400; не число → 400; несуществующий id → 400.
- Автоимя пакета: без `name` и с `floor_place_id` — адрес стопки «Комната / Z1 / ряд R1 / место 5» + дата.
- `POST /api/v1/ocr/tasks/{id}/approve/`: новое опциональное поле `floor_place_id`. Приоритет места: payload.cell_id > payload.floor_place_id > task.floor_place_id > task.cell_id > batch.cell_id; оба в payload → 400.
- Размещение в стопку: уровень = max(floor_level)+1, floor_room из стопки, статус ACTIVE, аудит PLACE; в аудите approve + placed_to_floor_place_id.
- Ответ задачи: новые поля `floor_place` (int|null) и `floor_place_address` (str|null).
- Мобилка: пикер «Стеллаж / Напольное» (Зона → Ряд → Стопка из scheme зоны); удаление записи из сессии с подтверждением.

## Партии печати: цели топологии (print-batch-topology, 2026-12-30)

- `POST /api/v1/labels/print-batches/{id}/add-targets/` — только DRAFT. Тело: `rack_ids` / `cell_ids` / `section_ids` / `zone_ids` / `zone_row_ids` (хотя бы один непустой список).
- `rack_ids` раскрывается сервером во все активные ячейки стеллажа (порядок по full_address); списки дедуплицируются.
- Идемпотентно: уже добавленные цели пропускаются; ответ = партия + `added` / `skipped`.
- `POST /api/v1/labels/print-batches/{id}/remove-target/` — тело `{item_id}`; только DRAFT; 404 если элемента нет в партии; 400 без item_id.
- Элемент партии: `container` теперь nullable; новые поля `cell` / `section` / `zone` / `zone_row`, `target_type` (CONTAINER/CELL/SECTION/ZONE/ZONE_ROW), `target_label` (адрес/номер); `container_number` = null у целей топологии.
- PDF: `QR_ONLY` со смешанными целями — страницы QR тар, затем страницы топологии (сетка 2×3, QR 65 мм + адрес). `LABELS` с целями топологии → 400 «Только QR» (pdf и mark-printed).
- 400: пустые списки, несуществующие id, не-DRAFT; в стеллажах нет активных ячеек и других целей нет.
