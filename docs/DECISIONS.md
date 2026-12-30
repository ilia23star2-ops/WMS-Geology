# DECISIONS.md — решения и глоссарий

> **Обновлено:** 2026-12-18 · **Блоков:** 5

> Здесь фиксируются принятые решения и термины проекта.
> Решение без причины — плохое решение. Причина обязательна.

---

<!-- b:tldr -->
## ⚡ Коротко

- **Что здесь:** принятые решения (причина обязательна) и глоссарий терминов.
- **Сводка:** 1.1–1.34 таблицей; детали — 1.75 и далее, каждое с датой, причиной и ценой.
- **Глоссарий:** данные · процесс · инфраструктура · UI; отдельно «что НЕ значат эти термины».
- **Правило:** устаревшее не удаляем — помечаем ⚠ и даём ссылку на замену (RULES §13.4).
- **Смежное:** очередь — [PLAN.md](PLAN.md), история заходов — [PROGRESS.md](PROGRESS.md), открытые проблемы — [ISSUES.md](ISSUES.md).

---
## 1. Решения

<!-- b:summaries -->
### 1.1–1.34 (сводка)

Полные формулировки — в истории git. Кратко:

- **1.1–1.13** — базовые: название, стек, WorkOrders self-ref, Sample как единица, M:N проба↔Н/З, QR, Уровень 1, фазы, система разработки, SSH.
- **1.14–1.19** — инфраструктура: портативный PG, `poetry run`, стандартный User, seeds ролей, Pallet «в пути», PROTECT для Container.
- **1.20–1.30** — топология v2: 4 яруса A–D, «тихий» Pallet, QR на секции/ячейке/таре, PickList, soft-delete утилизации, MoveOperation, вместимость, штрих-код ЛИМС, InventoryIssue, керн, помощник сортировки.
- **1.31–1.34** — PostgreSQL: пересоздание миграций, CHECK `move_item`, Docker Compose, JWT + OpenAPI.

**Статус:** ✅ действуют.

### 1.35–1.50 (сводка)

- **1.35–1.39** — справочники, паттерны, автоопределение участков и лабораторий.
- **1.40** — формат номера пробы (prefix/middle/sequence).
- **1.41** — оба Н/З на этикетке.
- **1.42** — отказ от `SampleDecryption`.
- **1.43** — UX ручного ввода.
- **1.44** — статусы проб на приёмке.
- **1.45–1.46** — формат этикетки (устарело, 1.55).
- **1.47** — статус `PENDING_PLACEMENT` (1.62).
- **1.48** — массовая печать (корзина → PDF).
- **1.49** — Excel: формат их.
- **1.50** — Акт приёмки (PDF).

**Статус:** ✅ действуют.

### 1.51–1.74 (сводка)

- **1.51** — ручной ввод доступен всегда.
- **1.52** — портал лабораторий.
- **1.53** — циклические импорты через строковые ссылки.
- **1.54** — `UniqueConstraint` с NULL.
- **1.55** — спецификация этикетки (модель 4d).
- **1.56** — `PrintBatch`: soft-delete через `CANCELLED`.
- **1.57** — `PrintBatchItem.container` — PROTECT.
- **1.58** — синхронизация статусов Sample ↔ Container через явный сервис.
- **1.59** — разделение bulk-create на два эндпоинта.
- **1.60** — Container: draft-поля + nullable `container_number`.
- **1.61** — `container_number` без глобальной уникальности.
- **1.62** — `PENDING_FILLING`.
- **1.63** — PDF QR топологии.
- **1.64** — каскадное удаление `ReceiptItem`.
- **1.65** — force-удаление тары.
- **1.66** — `Sample.SELECTED`.
- **1.67** — создание тары в ячейке.
- **1.68** — ID не переиспользуются.
- **1.69** — `fill-samples` обновляет draft-поля.
- **1.70** — аудит тары (`log_audit`).
- **1.71** — `print_batch_status` в сериализаторе.
- **1.72** — `ContainerDetailDialog`.
- **1.73** — proxy bypass рабочего ПК.
- **1.74** — JSON + gzip для sneakernet.

**Статус:** ✅ действуют.

<!-- b:details -->
### 1.75. 2026-10-30 — Денормализация сериализаторов для Mobile

**Решение:** добавить «денормализованные» поля-имена в сериализаторы (`container_type_name`, `floor_room_name`, `cell_full_address` и т.д.).

**Причина:** Mobile не тянет справочники отдельно; Web и Mobile используют одинаковые сериализаторы.

**Цена:** JSON больше на ~20–30%.

**Где:** `backend/apps/*/serializers.py`.
**Статус:** ✅ действует (реализовано в `c-6a`).

### 1.76. 2026-10-30 — Инкрементальный Pull (`?updated_since=`)

**Решение:** Mobile Pull поддерживает `?updated_since=`, отдаём только изменённые записи.

**Причина:** полный Pull 10k проб долго и много трафика.

**Где:** `backend/apps/storage/filters.py::apply_updated_since`, `views.py::ContainerViewSet` и `SampleViewSet`.
**Статус:** ✅ действует (реализовано в `c-6b`; на мобилке — `c-6b-updated-since-pull`).

### 1.77. 2026-10-30 — Offline-печать этикеток на Mobile

**Решение:** генерация PDF на клиенте (Dart `pdf`) без сервера.

**Причина:** мобилка должна работать без сервера; печать после оцифровки.

**Где:** `mobile/lib/services/label_service.dart`.
**Статус:** ✅ действует (реализовано в `c-7f-1` + `c-7f-2`).

### 1.78. 2026-11-02 — `GET /health/` вне `/api/v1/`, без авторизации

**Решение:** healthcheck на `/health/`, вне `/api/v1/`, без JWT. Отдаёт `{status, service, time}` (200).

**Причина:**
- Mobile (`c-6c`) пингует перед выбором `apiBaseUrl` — JWT ещё нет, нельзя требовать авторизацию.
- Не обращается к БД — отвечает, пока процесс Django жив.
- Простая проверка связи, не бизнес-эндпоинт.

**Где:** `backend/wms_geology/health.py`, `backend/wms_geology/urls.py`.
**Статус:** ✅ действует (реализовано в `c-6a`).

### 1.79. 2026-11-02 — `?updated_since=` только с таймзоной, naive → 400

**Решение:** `?updated_since=<ISO 8601>` на `/storage/containers/` и `/samples/`. С таймзоной (UTC, суффикс Z или +00:00). Naive datetime → 400. Невалидный ISO → 400. Пусто → без фильтра.

**Причина:** явная ошибка лучше молчаливого сдвига.

**Где:** `backend/apps/storage/filters.py`, `views.py` (`ContainerViewSet`, `SampleViewSet`).
**Статус:** ✅ действует (реализовано в `c-6b`).

### 1.80. 2026-11-02 — Auto-detect сети: probe /health/ → первый живой

**Решение:** при старте приложение параллельно пингует `GET /health/` на трёх адресах: `127.0.0.1` (USB), `192.168.0.77` (WiFi), `10.0.2.2` (эмулятор). Первый живой — в `apiBaseUrl`. `--dart-define=API_HOST` отменяет probe. Все мертвы → fallback `192.168.0.77`.

**Где:** `mobile/lib/services/network_probe.dart`, `mobile/lib/config.dart::AppConfig.resolve`, `mobile/lib/main.dart`.
**Статус:** ✅ действует (реализовано в `c-6c`).

### 1.81. 2026-11-02 — ScanWindow: `_pickBarcodeInScanWindow` + landscape swap

**Решение:** два механизма фильтрации области сканирования: native `scanWindow` + `_pickBarcodeInScanWindow` (по центру `corners`). Landscape-fix — swap effectiveSize в `mapImageToWidgetFrame`.

**Причина:** native `scanWindow` в `mobile_scanner 7.4.2` на Android не ограничивает область; `BarcodeCapture.rotation` не существует; `Barcode.scaleCorners` не учитывает landscape.

**Где:** `mobile/lib/utils/scan_window.dart`, `mobile/lib/screens/scanner_screen.dart`.
**Статус:** ✅ действует (`c-6d-fix` + `c-6d-fix-3`).

### 1.82. 2026-11-02 — `NetworkStatusProvider` (heartbeat `/health/` 10 с)

**Решение:** `Timer.periodic(10s)` → `GET /health/` текущего `AppConfig.apiHost`. При неудаче — `NetworkProbe.resolve()`. При смене хоста — `onBaseUrlChanged`.

**Причина:** `WidgetsBindingObserver` в `NetworkMonitor` давал регресс. Heartbeat 10 с — компромисс.

**Где:** `mobile/lib/providers/network_status_provider.dart`, `mobile/lib/widgets/network_badge.dart`, `mobile/lib/main.dart`.
**Статус:** ✅ действует.

### 1.83. 2026-11-02 — Синхронизация запрещена при офлайне / pendingOffline

**Решение:** кнопка «Синхронизация» на `HomeScreen` и все действия на `SyncScreen` `disabled`, если `!isOnline` или `isPendingOffline`.

**Где:** `mobile/lib/screens/home_screen.dart`, `mobile/lib/screens/sync_screen.dart`.
**Статус:** ✅ действует.

### 1.84. 2026-11-02 — Иконка сети на `LoginScreen`

**Решение:** `NetworkBadge` в `AppBar.actions` `LoginScreen`. `AppBar` прозрачный.

**Где:** `mobile/lib/screens/login_screen.dart`, `mobile/test/widget_test.dart`.
**Статус:** ✅ действует.

### 1.85. 2026-11-02 — Адаптив карточки тары (портрет / ландшафт)

**Решение:** `LayoutBuilder` + два layout'а (портрет — `AppBar` + `TabBar.bottom`; ландшафт — `Row` с левой панелью ~40%). Кнопки — в `bottomNavigationBar` + `SafeArea`.

**Где:** `mobile/lib/screens/container_detail_screen.dart`.
**Статус:** ✅ действует.

### 1.86. 2026-11-02 — Форма шапки тары в bottom sheet

**Решение:** ✏ в `AppBar.actions` открывает `showModalBottomSheet` с `ContainerEditForm`. Поля — `container_number`, `container_type`, `comment`, `position_on_pallet`, `draft_*`.

**Где:** `mobile/lib/widgets/container_edit_form.dart`, `mobile/lib/screens/container_detail_screen.dart`.
**Статус:** ✅ действует (модифицировано в `c-8b-fix-1` — см. 1.103).

### 1.87. 2026-11-02 — `FillContainerContent` на mobile (Dart-порт веба)

**Решение:** вкладка «Редактирование» — Dart-порт `FillContainerContent.tsx`.

**Где:** `mobile/lib/utils/sample_range_parser.dart`, `mobile/lib/utils/int_ranges.dart`, `mobile/lib/widgets/fill_container_content.dart`, `mobile/lib/widgets/range_edit_dialog.dart`.
**Статус:** ✅ действует.

### 1.88. 2026-11-02 — Вкладка «Пробы» как в вебе

**Решение:** поиск, чекбоксы, bulk-статус, `SampleStatusChip`, `SampleEditDialog` (edit/dispose/restore/delete).

**Где:** `mobile/lib/widgets/sample_status_chip.dart`, `mobile/lib/widgets/sample_edit_dialog.dart`, `mobile/lib/screens/container_detail_screen.dart`.
**Статус:** ✅ действует.

### 1.89. 2026-11-02 — История сканов с `Н/З · ТИ · номер`

**Решение:** `ScanHistoryService` хранит `List<ScanHistoryEntry>` в `shared_preferences`. Миграция со старого `scan_history_ids`.

**Где:** `mobile/lib/models/scan_history_entry.dart`, `mobile/lib/services/scan_history_service.dart`.
**Статус:** ✅ действует.

### 1.90. 2026-11-02 — Правило: перед `git add` — `git status --short | grep "mobile/lib"`

**Решение:** перед `git add` проверять `git status --short | grep "mobile/lib"`, включать `M`/`??` явными именами.

**Причина:** дважды за сессию (`c-7b`, `c-7h`) файлы остались uncommitted.

**Статус:** ✅ действует.

### 1.91. 2026-11-02 — Не выдавать код следующего захода, пока текущий не закоммичен

**Решение:** перед выдачей кода нового захода — `git status --short | grep "mobile/lib"` должно быть пусто.

**Причина:** три случая (`c-7b`, `c-7d`, `c-7h`) смешавшихся файлов. `flutter analyze`/`flutter test` проходят, но `git clone` с нуля ломается.

**Статус:** ✅ действует.

### 1.92. 2026-11-02 — Offline-place через `sync_queue` (c-7c)

**Решение:** `POST /storage/containers/bulk-place/` — онлайн + офлайн через `sync_queue`. `PlaceOutcome {online, queued}`.

**Кнопки в карточке тары — раздельные:**
- `[Предпросмотр]` — всегда.
- `[Разместить]` — `canPlace = PENDING_FILLING || PENDING_PLACEMENT`.
- `[Местоположение]` — `hasCell = cellId != null`.

**Где:** `mobile/lib/services/container_service.dart`, `mobile/lib/widgets/place_container_dialog.dart`, `mobile/lib/widgets/container_location_dialog.dart`, `mobile/lib/screens/container_detail_screen.dart`.
**Статус:** ✅ действует.

### 1.93. 2026-11-02 — Мобилка = полное двустороннее зеркало сервера

**Решение:** мобилка в офлайне видит всё, что на сервере; умеет создавать/менять локально с синхронизацией.

**Правила:**
1. **Pull тянет ВСЁ**: топология, справочники, `containers`, `samples`, **история всех тар**.
2. **Каждый справочник кэшируется** в SQLite с fallback.
3. **История кэшируется** через **pre-fetch в Pull**.
4. **Создание/редактирование справочника офлайн** — через `sync_queue`.

**Реализовано:** `c-7-offline-catalog` (1–2), `c-7e-1`/`c-7e-2`/`c-7e-3` (3), `c-8-catalog-create` (4, но `create` пока только онлайн — полное офлайн-создание = `c-8-catalog-create-offline`).

**Где:** `SyncService.pullAll`, `CatalogService`, `CatalogDao`, `ContainerHistoryDao`, `database.dart` (v8).
**Статус:** 🟡 правила 1–3 закрыты, 4 частично (`c-8-catalog-create` — online; `c-8-catalog-create-offline` — TODO).

### 1.94. 2026-11-02 — Мобилка: офлайн-редактирование серверных проб

**Решение:** `SampleService.update`/`dispose`/`restore`/`deleteSample` при `isNetworkError` → `sync_queue`:
- Локально обновить кэш (`updateLocalStatus`/`deleteById`).
- `sync_queue.enqueue(PATCH/POST/DELETE, endpoint, payload)`.
- `setPendingSyncLocal(id, true)` + `setPendingSync(containerId, true)`.
- `Sample.pendingSync` — флаг, `Sample.needsSync` — для UI.

**`SampleDao.saveAll` не перезаписывает** пробы с `_pending_sync = 1`. `fetchByContainerId` возвращает кэш при `hasPendingForContainer`. `_pending_sync` сбрасывается после Push или Pull (reconcile).

**Где:** `mobile/lib/models/sample.dart`, `sample_dao.dart`, `sample_service.dart`, `sample_edit_dialog.dart`, `container_detail_screen.dart`.
**Статус:** ✅ действует.

### 1.95. 2026-11-02 — Мобилка: офлайн-редактирование `sample_number` (офлайн-проб)

**Решение:** у офлайн-пробы (`id < 0`) `sample_number` редактируется. `SampleService.updateLocalOffline` + `SampleDao.updateLocalFields` + `_rebuildFillPayload`.

**Где:** `sample_edit_dialog.dart`, `sample_service.dart`, `sample_dao.dart`.
**Статус:** ✅ действует.

### 1.96. 2026-11-02 — Мобилка: счётчик на кнопке синхронизации

**Решение:** `SyncProvider.refresh()` после каждой офлайн-операции → `pendingCount` сразу отражает реальность. `SyncProvider.push()` / `syncAll()` → `PushResult?` → SnackBar «Отправлено: N» по реальному `sent`.

**Где:** `sync_provider.dart`, `sync_screen.dart`, `home_screen.dart`, `sample_edit_dialog.dart`, `container_detail_screen.dart`, `fill_container_content.dart`.
**Статус:** ✅ действует.

### 1.97. 2026-11-02 — Мобилка: автосинхронизация при возврате сети

**Решение:** `AuthGate` при `isOnline: false → true`:
1. **Push** — если `pendingCount + errorCount > 0`.
2. **Pull** — всегда.
3. **Один объединённый SnackBar** через `scaffoldMessengerKey`.

**Где:** `mobile/lib/main.dart` (`AuthGate._autoSync`), `sync_service.dart` (`PullStats`), `sync_provider.dart`, `sync_screen.dart`.
**Статус:** ✅ действует.

### 1.98. 2026-11-02 — Мобилка: инкрементальный Pull с `?updated_since=`

**Решение:** `SyncProvider._lastPullSince` — время последнего **успешного** Pull. При следующем Pull — `?updated_since=` в `/storage/containers/` и `/samples/`. `PullStats` = реальные изменения. `_lastPullSince` — в памяти (персистить — `ТД-62`).

**Где:** `sync_service.dart`, `sync_provider.dart`.
**Статус:** ✅ действует.

### 1.99. 2026-11-02 — Мобилка: natural sort проб

**Решение:** `naturalCompare(a, b)` — разбивает строку на куски `цифры | не-цифры`, цифры числами. Применяется в `SampleDao.getByContainerId`, `SampleService.fetchByContainerId`, `LabelData.fromContainer`.

**Где:** `mobile/lib/utils/natural_sort.dart`, `sample_dao.dart`, `sample_service.dart`, `label_data.dart`.
**Статус:** ✅ действует.

### 1.100. 2026-11-02 — Мобилка: тап на иконке сети → `pingNow()`

**Решение:** `NetworkBadge` — `IconButton` с `onPressed: () => pingNow()`. Спиннер во время пинга. `NetworkStatusProvider.pingNow()` — публичный.

**Где:** `network_badge.dart`, `network_status_provider.dart`.
**Статус:** ✅ действует.

### 1.101. 2026-11-03 — Мобилка: офлайн-создание тары (c-2d-2a)

**Решение:**
1. **`bulkCreate` при `isNetworkError`** создаёт тару локально с negative ID, кладёт в `sync_queue` с `localRef` (JSON-массив), возвращает `BulkCreateResult {count, queued}`. `pending_sync = true` → `cloud_off`.
2. **`SyncPusher` после `bulk-create`** строит маппинг `localId → serverId` **по индексу** `created_containers[i].id` (порядок гарантирован циклом `.create()`).
3. **`remapAllLocalRefs`** (идемпотентно) перемапливает `payload` (`container_id`, `container_ids[]`, `containers[].id`) и `local_ref` (int-строка, JSON-массив) в **PENDING + ERROR**.
4. **`ContainerDao.remapId`** — PK в `containers`. **`SampleDao.remapContainerId`** — колонка `container_id` + JSON `container` в `samples`.
5. **Локальный JSON тары — в серверном формате** (`container_type`, `draft_site`, `draft_research_type`), не `*_id`.
6. **`Container.fromJson`** — fallback на `*_id` (страховка от старых записей).
7. **История для negative-ID** не зовётся на сервер (`_loadHistory` guard).
8. **Проверка длины:** `created_containers.length != payload.containers.length` → маппинг пропускается, `debugPrint`.

**Причина:** без маппинга `fill-samples` / `bulk-place` на офлайн-тару уйдут с `container_id = -1` → 404. Индексный маппинг — потому что сервер не знает про `local_ref`. Полное решение (`local_ref` на сервере) — отложено.

**Где:** `mobile/lib/db/database.dart` (v8), `sync_queue_dao.dart` (`remapAllLocalRefs`), `container_dao.dart` (`remapId`), `sample_dao.dart` (`remapContainerId`), `services/sync_pusher.dart` (`_remapBulkCreate`), `services/container_service.dart` (`BulkCreateResult`), `models/container.dart` (`fromJson`), `screens/container_detail_screen.dart` (`_loadHistory`), `widgets/create_containers_dialog.dart`.
**Статус:** ✅ действует.

### 1.102. 2026-11-05 — Мобилка: офлайн-`fill-samples` / `bulk-place` на офлайн-тарах (c-2d-2c)

**Решение:**
1. **`SampleService.fillSamples`** при `containerId < 0` — сразу `sync_queue` (POST `/containers/{id}/fill-samples/`), `localRef = '$containerId'`. Сервер с negative ID не зовём (404 не `isNetworkError`).
2. **`ContainerService.bulkPlace`** при negatives в `containerIds` — всегда `sync_queue`, атомарно (все или ничего). `localRef = jsonEncode(negatives)` — только negatives, positives не трогаются.
3. **`remapEndpoint`** — после маппинга negative→server заменяет URL (`/containers/-N/fill-samples/` → `/containers/M/fill-samples/`). Regex `/containers/(-?\d+)(/|$)`, positive ID не трогает.
4. **`SyncPusher.pushAll` после `bulk-create`** перечитывает очередь (`items = await _getPendingItems()`), чтобы дочерние операции ушли с серверными URL. `processedIds` — защита от зацикливания, если `markSynced` не удалил запись.
5. **`ContainerDao.updateLocationLocal`** при офлайн-`bulkPlace` — локально обновить `containers` (`status=ACTIVE`, `cell_id`, `cell_full_address`, `floor_room`, `floor_room_name`, `pallet=null`, `updated_at`) → UI сразу видит место. `_onPlace` при `queued` перечитывает кэш через `ContainerDao.getById`.
6. **`NamedCatalog.fullAddress`** — отдельное поле из `json['full_address']`. `label` не меняется (короткий код). `PlaceContainerDialog._selectedCellAddress` → `fullAddress ?? label` (полный путь `В4/1/1/B/2` вместо `2`).
7. **`PlaceContainerDialog`** передаёт `cellFullAddress` / `floorRoomName` из справочника в `bulkPlace`.

**Причина:** без `localRef` и `remapEndpoint` — сервер получит URL `/containers/-N/fill-samples/` → 404. Без `updateLocationLocal` — пользователь не видит, куда разместил, до Push. Без `fullAddress` — в шапке показывался только код ячейки (`2`), а не полный путь.

**Где:** `mobile/lib/services/sample_service.dart` (`fillSamples` negative-ветка, `_queueFillSamples`), `container_service.dart` (`bulkPlace`, `_applyLocalPlace`), `db/sync_queue_dao.dart` (`remapEndpoint`), `services/sync_pusher.dart` (`pushAll` reload + `processedIds`), `db/container_dao.dart` (`updateLocationLocal`), `models/catalog.dart` (`NamedCatalog.fullAddress`), `widgets/place_container_dialog.dart`, `screens/container_detail_screen.dart` (`_onPlace`).
**Статус:** ✅ действует.

### 1.103. 2026-11-05 — Мобилка: офлайн-редактирование шапки тары (c-8b)

**Решение:**
1. **`ContainerService.update`** при `isNetworkError` → `sync_queue` (PATCH `/containers/{id}/`), `ContainerDao.updateFieldsLocal` (мержит поля в JSON `containers.data`), `setPendingSync(id, true)`. Возвращает `UpdateOutcome {online, queued}`.
2. **`SyncPusher._defaultOnSuccess`** — regex `^/storage/containers/(\d+)/$` (PATCH контейнера) → `ContainerDao.clearPendingSync(id)`.
3. **`_onSaveEdit`** при `queued` — перечитать кэш через `ContainerDao.getById`, `setState`, SnackBar «Сохранено офлайн. Отправится при синхронизации.».
4. **UI (`c-8b-fix-1`):** `_openEditSheet` — `useSafeArea: true`, высота = `MediaQuery.size.height − viewInsets.bottom − padding.bottom`, × 0.9. `ContainerEditForm` — `Form(Column(Expanded(ListView), sticky bottomBar))`, кнопка «Сохранить» в `SafeArea(top: false)` вне `ListView` — не уезжает под системный бар Android.

**Причина:** без `sync_queue` офлайн-редактирование шапки падало «Не удалось сохранить». Без `clearPendingSync` иконка `cloud_off` не пропадала после Push. UI-фикс — кнопка «Сохранить» уезжала под navigation bar при скролле.

**Где:** `mobile/lib/services/container_service.dart` (`update`, `UpdateOutcome`), `db/container_dao.dart` (`updateFieldsLocal`), `services/sync_pusher.dart` (`_defaultOnSuccess`, regex PATCH containers), `screens/container_detail_screen.dart` (`_onSaveEdit`, `_openEditSheet`), `widgets/container_edit_form.dart` (sticky bottom bar).
**Статус:** ✅ действует.

---

### 1.104. 2026-11-05 — Мобилка: офлайн-редактирование шапки — фикс классификации ошибок и `*_name` (c-8b-fix-2)

**Решение:**
1. **`ContainerService.update`** при `ApiException` с `statusCode` в 4xx — `rethrow` (валидация сервера, в очередь не кладём). При **всём остальном** (сеть, таймауты, 5xx, `statusCode == null`, `unknown`) и при любом другом исключении (`catch (_)`) — `_queueUpdateLocal` + `UpdateOutcome.queued`.
2. **`ContainerEditForm` payload** обогащается `container_type_name` / `draft_site_name` / `draft_research_type_name` — из справочника или fallback из `initial`. `ContainerDao.updateFieldsLocal` их мержит. `Container.fromJson` читает имена из `*_name` → UI сразу видит новое имя. Сервер (`ContainerSerializer`) эти поля **read_only**, DRF игнорирует.
3. **Лейблы шапки тары и формы** — без «(черновик)»: «Участок», «ТИ», «Н/З (тек.)», «Н/З (вх.)».

**Причина:**
- `api_client.dart` классифицирует `DioExceptionType.unknown` без `statusCode` как `isNetworkError = false`. Плюс возможны `transformTimeout` (будущие типы Dio). `update` раньше делал `if (!e.isNetworkError) rethrow` → ошибка офлайн → «Не удалось сохранить: требуется подключение к серверу». Теперь ловим всё, кроме явных 4xx.
- `Container.fromJson` показывает `containerTypeName` / `draftSiteName` / `draftResearchTypeName`. Payload слал только ID → имена не обновлялись, показывались старые/пустые. `*_name` в payload решает **для локального кэша**; на сервер уходит только `*_id`.
- «(черновик)» в лейблах — технический хвост от draft-полей. В UI лишний шум.

**Где:** `mobile/lib/services/container_service.dart` (`update`, `_queueUpdateLocal`), `mobile/lib/widgets/container_edit_form.dart` (`_save`, `_containerTypeName`, `_siteName`, `_researchTypeName`, лейблы), `mobile/lib/screens/container_detail_screen.dart` (`_buildHeader` — лейблы).

**Статус:** ✅ действует.

### 1.143. 2026-11-06 — Мобилка: офлайн-создание справочников и защита от перезаписи (c-8-catalog-create-offline)
> Номер исправлен 2026-12-18 (triage): был дубль 1.102; дата и содержание сохранены.

**Решение:**
1. CatalogService.create при isNetworkError создает локальный справочник (negative ID) и кладет POST в sync_queue с localRef.
2. SyncPusher._defaultOnSuccess ловит успешный POST к /sites/ и др. Берет responseData id, вызывает CatalogDao.remapId и SyncQueueDao.remapAllLocalRefs.
3. ContainerDao.saveAll больше не перезаписывает тару, если у нее pending_sync = 1.
4. SyncService._reconcile не сбрасывает pending_sync, если в очереди есть незавершенный bulk-create.

**Причина:** без маппинга ID тара уходила на сервер с отрицательным draft_site_id и падала с 400. Без защиты saveAll Pull затирал внесенные офлайн изменения.

**Где:** catalog_service.dart, sync_pusher.dart, sync_queue_dao.dart, sync_service.dart, container_dao.dart.
**Статус:** ✅ действует.

---

### 1.105. 2026-11-06 — Мобилка: ручная смена статуса тары в шапке (c-8b-status)

**Решение:**
1. В `ContainerEditForm` добавлен dropdown `status` — 5 значений (`PENDING_FILLING`, `PENDING_PLACEMENT`, `ACTIVE`, `IN_TRANSIT`, `ISSUED`). Служебный `unknown` скрыт.
2. Отправка через `ContainerService.update` (PATCH `/storage/containers/{id}/`). Офлайн-ветка (`isNetworkError`) уже существует с `c-8b-fix-2` — кладет в `sync_queue`, обновляет `ContainerDao.updateFieldsLocal`.
3. В `Container.fromJson` добавлена обратная функция `containerStatusToApi` (enum -> строка).

**Причина:** пользователь должен иметь возможность ручного перевода (например, `ACTIVE` -> `ISSUED` при выдаче). До этого статусы менялись только автоматически (`fill-samples`, `bulk-place`).

**Где:** `mobile/lib/models/container.dart`, `mobile/lib/widgets/container_edit_form.dart`, `mobile/test/services/container_service_test.dart`.
**Статус:** ✅ действует.


### 1.106. 2026-11-06 — Мобилка: фикс клавиатуры над окном шапки в landscape (c-9-overflow-fix-4)

**Решение:** в `_openEditSheet` вернуть `Padding(bottom: insets)` + высоту `SizedBox` = `(H - insets) * 0.95`. Общая высота `(H - insets) * 0.95 + insets` всегда < H — overflow не будет, окно над клавиатурой.

**Причина:** `c-8b-fix-4` убрал `Padding`, чтобы избежать overflow, но в landscape клавиатура перекрывала окно.

**Где:** `mobile/lib/screens/container_detail_screen.dart` (`_openEditSheet`).
**Статус:** ✅ действует.


### 1.107. 2026-11-06 — Контекстные подсказки (c-2.x-smart-input-bundle-1)

**Решение:** эндпоинт `GET /storage/suggestions/?site=&work_order=&research_type=` возвращает уникальные `work_orders`, `research_types`, `samples`, `wells` по контексту. На фронте — `SmartAutocomplete` (MUI Autocomplete + freeSolo) для полей Н/З, ТИ, диапазон проб.

**Причина:** пользователь не должен вводить одно и то же (Н/З, префикс, скважину) при заполнении 3-5 тар одного Н/З.

**Где:** `backend/apps/storage/views.py::SmartInputSuggestionsView`, `web/src/components/SmartAutocomplete.tsx`, `CreateContainersDialog.tsx`, `FillContainerContent.tsx`.
**Статус:** ✅ действует.


### 1.108. 2026-11-06 — Подсказки диапазона: база + auto-dash (c-2.x-smart-input-bundle-2)

**Решение:** в поле «Диапазон проб» подсказки — базовые части (`TST1209`), без sequence. При выборе подсказки автодобавляется `-` (`TST1209-`), пользователь дописывает диапазон (`031` или `001-031`). Из списка скрыты базы, у которых все пробы уже добавлены.

**Причина:** ввод `TST1209` без `-` не работает (парсер требует sequence). Показ полного `TST120901` → пользователь случайно вводит одну пробу вместо диапазона. Скрытие использованных — меньше шума при 3-5 тарах одного Н/З.

**Где:** `web/src/components/SmartAutocomplete.tsx` (`appendOnSelect`), `FillContainerContent.tsx` (`baseSampleOptions`).
**Статус:** ✅ действует.


### 1.109. 2026-11-06 — Статусы тары: DISPOSED + is_disposable

**Решение:**
1. `Container.status` — добавляем `DISPOSED` (Утилизирована). Итого: `PENDING_FILLING` / `PENDING_PLACEMENT` / `ACTIVE` / `IN_TRANSIT` / `ISSUED` / `DISPOSED`.
2. UI-метка `ACTIVE` = «Размещена» (было «Активна» в вебе, «Размещена» в мобилке — синхронизируем на «Размещена»).
3. `ContainerType.is_disposable` (boolean, default `false`) — флаг «одноразовая тара».
4. При утилизации последней пробы в таре: `is_disposable=true` → `Container.status=DISPOSED`; `is_disposable=false` → `PENDING_FILLING` (переиспользование, этикетку сорвать).
5. Возврат тары (была `ACTIVE`, вывезли, вернули): `PENDING_PLACEMENT` (полный цикл приёмки, даже если место известно). Пробы могли быть перешифрованы — нужна проверка.

**Причина:** одноразовые коробки должны уходить в утиль, многоразовые ящики — возвращаться в оборот. Без флага не знаем, что делать с записью после утилизации проб.

**Где:** `backend/apps/storage/models.py` (`ContainerType.is_disposable`, `Container.DISPOSED`), `backend/apps/samples/services.py::_handle_container_after_dispose`.
**Статус:** ✅ действует (решение принято, реализация — пачки `c-2.x-lifecycle-*`).


### 1.110. 2026-11-06 — Статусы пробы: убираем CONSUMED, синхронизация с тарой

**Решение:**
1. Из `Sample.status` убираем `CONSUMED` (Израсходована). Итого: `IN_STORAGE` / `IN_TRANSIT` / `ISSUED` / `DISPOSED` / `PENDING_DECRYPTION` / `PENDING_PLACEMENT` / `SELECTED`.
2. Проба синхронизируется с тарой: тара `IN_TRANSIT` → проба `IN_TRANSIT`. Тара `PENDING_PLACEMENT` → проба `PENDING_PLACEMENT`. Тара `ACTIVE` → проба `IN_STORAGE`.
3. `PENDING_DECRYPTION` — только у пробы (не у тары). Шифруются `WorkOrder` и `Sample`, тара — просто контейнер.

**Причина:** «Израсходована» — не состояние пробы, а событие (её просто больше нет в наличии). Учёт ведётся через `DISPOSED` (soft-delete). Шифровка — на уровне наряда и пробы, не тары.

**Где:** `backend/apps/samples/models.py` (STATUS_CHOICES), `backend/apps/samples/services.py::sync_sample_status_for_container` (расширить), `web/src/api/samples.ts`, `mobile/lib/models/sample.dart`.
**Статус:** ✅ действует (решение принято, реализация — пачки `c-2.x-lifecycle-*`).


### 1.111. 2026-11-06 — origin_laboratory_id на уровне Container

**Решение:** добавляем `Container.origin_laboratory_id` (FK → `Laboratory`, nullable). Одна лаборатория на тару (пробы одной тары почти всегда из одного источника).

Заполнение:
- При создании тары через приёмку (`Receipt.laboratory_id` → `Container.origin_laboratory_id`).
- При создании тары вручную — опционально в `CreateContainersDialog` (поле «Лаборатория-источник»).
- При `fill-samples` — если передано в payload, иначе остаётся `null`.

**Причина:** для нешифрованных проб `Laboratory` сейчас не хранится вообще (теряется). Для шифрованных — можно по префиксу, но это ненадёжно. `Container.origin_laboratory_id` — минимальный уровень, покрывающий 95% случаев.

**Где:** `backend/apps/storage/models.py` (`Container.origin_laboratory_id`), `backend/apps/storage/serializers.py`, `web/src/api/containers.ts`, `mobile/lib/models/container.dart`.
**Статус:** ✅ действует (решение принято, реализация — пачки `c-2.x-lifecycle-*`).


### 1.112. 2026-11-06 — ShipmentContainerItem: тары в рейсе (c-2.x-shipments-1)

**Решение:** для OUTBOUND-рейсов тары хранятся в новой таблице `ShipmentContainerItem` (`shipment` + `container` + `position`). Старая `ShipmentItem` (пробы) остаётся для INBOUND и смешанных случаев. `Shipment.containers_count` для OUTBOUND считается из `container_items`, для INBOUND — из `receipts`.

**Также:**
- `Shipment.name` — человекочитаемое название (опционально).
- `Shipment.sent_at` — переделан с `auto_now_add=True` на `null=True` (баг: ставился при создании, а не при отправке).
- `shipment_number` — генерируется на бэкенде: `ОТ-YYYY-NNN` (OUTBOUND), `ПР-YYYY-NNN` (INBOUND).
- Custom actions: `add-containers`, `remove-container`, `send`. При `send` все тары → `IN_TRANSIT`, пробы синхронизируются.

**Причина:** в OUTBOUND тара едет целиком с пробами (не перекладываются). Хранить тару удобнее чем перечислять 30 проб. INBOUND остаётся через Receipt (там уже работает).

**Где:** `backend/apps/picking/models.py`, `serializers.py`, `views.py`, миграция `picking/0004_...`.
**Статус:** ✅ действует.


### 1.113. 2026-11-06 — origin_laboratory: «Откуда» / «Куда» в рейсе (c-2.x-shipments-2-fix)

**Решение:** в `Shipment` добавлено `origin_laboratory` (FK → `Laboratory`, null). В UI: «Откуда» / «Куда». «Участок» (`site`) скрыт для OUTBOUND (показывается только для INBOUND).

**Причина:** для OUTBOUND-рейса «Куда едет» — главное, «Откуда едет» — тоже нужно (какой склад/лаборатория отправил). «Участок» — это про пробы (для INBOUND), в OUTBOUND не нужен.

**Где:** `backend/apps/picking/models.py`, миграция `picking/0005_...`, `web/src/pages/ShipmentDetailPage.tsx`, `CreateShipmentDialog.tsx`.
**Статус:** ✅ действует.


### 1.114. 2026-11-06 — Автосоздание организации из Autocomplete (c-2.x-shipments-2-fix-2)

**Решение:** в форме создания рейса поля «Откуда» / «Куда» — `Autocomplete freeSolo`. Если ввести имя, которого нет в справочнике «Лаборатории», при нажатии «Создать» организация создаётся автоматически (`code` = имя без пробелов в верхнем регистре, `prefixes=[]`).

**Причина:** вводить организацию каждый раз заново (или сначала идти в «Справочники» → создавать) — долго. Хочется ввести в один клик.

**Где:** `web/src/components/CreateShipmentDialog.tsx`.
**Статус:** ✅ действует.


### 1.115. 2026-11-06 — Перекладывание проб при отправке (решение В)

**Решение:** при отправке в лабораторию — два варианта, выбор кладовщика:
1. Вся тара едет целиком (все пробы в ней).
2. Часть проб перекладывается в транспортную тару (только нужные).

Подвопросы:
- **3.1 (А):** при перекладывании проба остаётся той же (`Sample.id`), меняется `container_id` → новая тара. История — в `AuditLog` (старая тара, новая тара).
- **3.2 (А):** исходная тара остаётся `ACTIVE` с оставшимися пробами (не переходит в `PENDING_PLACEMENT`/`PENDING_FILLING`).
- **3.3 (А):** транспортная тара создаётся вручную (`+ Создать тару`) → потом добавляется в рейс. Без «виртуальных» упаковок и автосоздания.
- **3.4 (А):** перекладывание — в одном диалоге «Добавить тары в рейс»: выбрать «Переложить пробы» → выбрать пробы → они переезжают в новую тару → новая тара попадает в рейс.
- **3.5 (отложено):** возврат остатков от лаборатории — отдельная серия `2.x-lab-portal`.

**Причина:** на практике иногда нужна вся тара целиком (экономия времени), иногда — только часть проб (например, 5 из 31). Жёсткое правило «только целиком» или «только перекладывать» не подходит.

**Реализация:** пока нет (MVP — только вариант 1, тара целиком). Будет реализовано в отдельной пачке `c-2.x-lifecycle-3` (после остальных вопросов).

**Где:** `backend/apps/picking/models.py` (`ShipmentItem` для проб — сейчас есть, но не используется в OUTBOUND), `web/src/components/AddContainersToShipmentDialog.tsx` (новая модалка «Переложить»), `backend/apps/picking/views.py` (новый action `repack-samples`).
**Статус:** 🟡 решение принято, реализация — отложена.


### 1.116. 2026-11-06 — Возврат от лаборатории: новый объект (вопрос 4 = А)

**Решение:** при возврате от лаборатории — **новый объект** (`Container` + `Sample` с новыми `id`). Старый `Container` остаётся в истории (`ISSUED` / `DISPOSED`). Связь — через `parent_container_id` / `parent_sample_id` (см. решение 1.119).

**Причина:** лаборатория возвращает «остатки» — часть проб израсходована, часть перешифрована (новый Н/З, новая этикетка). Мы не знаем, что они делали. Сопоставлять по старому `id` ненадёжно. Новый объект + `parent_*` даёт полную цепочку «тара A → лаборатория → вернулась как B → уехала → вернулась как C».

**Исключение:** если физическая тара не менялась и лаборатория вернула всё без изменений — можно обновить старый объект (это кейс `2.x-lab-portal`, там обсудим).

**Где:** `backend/apps/storage/models.py` (добавить `parent_container_id`), `backend/apps/samples/models.py` (добавить `parent_sample_id`).
**Статус:** 🟡 решение принято, реализация — в `2.x-lab-portal`.


### 1.117. 2026-11-06 — Н/З не закрывается автоматически (вопрос 5 = Б)

**Решение:** при отправке рейса статус `WorkOrder` **не меняется**. Остаётся `ACTIVE`. Закрытие (`COMPLETED` / `CANCELLED`) — только вручную менеджером.

**Причина:** могут быть пробы, которые вернутся (остатки). Могут быть новые пробы в тот же Н/З (добавлены позже). Могут быть частичные отправки. Автозакрытие сломает эти сценарии.

**Где:** `backend/apps/work_orders/models.py` (без изменений), `backend/apps/picking/views.py` (при `send` не трогаем `WorkOrder`).
**Статус:** ✅ действует.


### 1.118. 2026-11-06 — Шифрование: legacy_data + sample_number + work_order_number (вопрос 6 = А+А2)

**Решение:** при шифровке пробы — сохраняем в `Sample.legacy_data` (JSONB):
- `sample_number` — номер до шифровки.
- `work_order_number` — Н/З до шифровки.

Формат шифрования пока неизвестен — `legacy_data` заполняется вручную при шифровке (или автоматически, когда узнаем).

**Причина:** `SampleDecryption` (отдельная таблица) уже отменена в решении 1.42. `legacy_data` (JSONB) — гибко, без новых таблиц. Двух полей (`sample_number` + `work_order_number`) достаточно для «найти пробу по старому номеру» / «вернуть в исходный Н/З». Остальное восстанавливается через `WorkOrder.linked_order`.

**Где:** `backend/apps/samples/models.py` (`legacy_data` уже есть), ничего не меняем в модели. Заполнение — при `update` / `encrypt` в `2.x-lifecycle`.
**Статус:** 🟡 решение принято, реализация — в `2.x-lifecycle-impl`.


### 1.119. 2026-11-06 — parent_container_id / parent_sample_id (вопрос 7 = А)

**Решение:** добавляем `Container.parent_container_id` (FK → `Container`, null) и `Sample.parent_sample_id` (FK → `Sample`, null). Хранится только **direct parent** (1 уровень). Полное дерево — рекурсией в Python (не в БД).

**Когда заполняется:**
- При **возврате от лаборатории** (создан новый объект, см. 1.116) — `parent_*` указывает на старый объект.
- При **перекладывании проб** (вопрос 3, вариант В) — **НЕ заполняется**. Проба та же (`Sample.id`), меняется только `container_id`. Это не «потомок», это «переезд».

**Причина:** materialized path (Б) и closure table (В) — избыточно для наших сценариев. Direct parent покрывает 99% случаев (цепочка A→B→C для аудита). Если понадобится «всё дерево одним SQL» — добавим `path` позже (без переделки модели).

**Где:** `backend/apps/storage/models.py` (`parent_container_id`), `backend/apps/samples/models.py` (`parent_sample_id`).
**Статус:** 🟡 решение принято, реализация — в `2.x-lab-portal`.


### 1.120. 2026-11-06 — Кто меняет статусы (вопрос 8)

**Решение:** два механизма — автоматический и ручной.

**Автоматически** (при ключевых событиях):
- `Shipment.send` → все тары рейса `IN_TRANSIT`, пробы синхронизируются.
- `Receipt.complete` → `Shipment.RECEIVED` (для INBOUND).
- `Sample.dispose` (последняя в таре) → `Container.DISPOSED` (если `is_disposable`) или `PENDING_FILLING` (см. 1.109).
- `bulk-place` → `Container.ACTIVE`, пробы `IN_STORAGE`.

**Вручную** — через edit-форму тары/пробы (`ContainerEditDialog` в вебе, `ContainerEditForm` в мобилке). Свободное переключение любого статуса (без валидации переходов).

**Причина:** автоматика для нормальных сценариев, ручное — для исключений (ошибка, форс-мажор). State machine (жёсткие переходы) — откладываем; добавим, если начнутся ошибки «нельзя так делать».

**Где:** `backend/apps/picking/views.py` (`send`), `backend/apps/receiving/views.py` (`complete`), `backend/apps/samples/views.py` (`dispose`), `backend/apps/storage/views.py` (`bulk-place`). Ручное — в UI.
**Статус:** ✅ действует (автоматика уже работает, ручное — уже есть).


### 1.121. 2026-11-06 — Приёмка ↔ отправка, кто ставит RECEIVED (вопрос 9)

**Решение:**
- **INBOUND** (лаборатория → мы): `Receipt.complete` → `Shipment.status = RECEIVED` **автоматически** (уже работает в `backend/apps/receiving/views.py`).
- **OUTBOUND** (мы → лаборатория): лаборатория подтверждает **в своём клиенте** (`2.x-lab-portal`). У нас в деталях рейса — кнопка «Отметить принятым» (**ручная**) на случай, если лаборатория не через наш клиент.

**Причина:** у нас нет доступа к системе лаборатории напрямую. INBOUND автоматически (мы принимаем — мы и ставим). OUTBOUND — лаборатория решает, когда подтвердить. Ручная кнопка у нас — fallback.

**Где:** `backend/apps/receiving/views.py` (уже), `backend/apps/picking/views.py` (добавить `mark-received` action для OUTBOUND), `web/src/pages/ShipmentDetailPage.tsx` (кнопка).
**Статус:** 🟡 для INBOUND — ✅, для OUTBOUND — реализация в `2.x-shipments-3`.


### 1.122. 2026-11-10 — mark_received проверяет роль, а не is_superuser (ТД-72)

**Решение:** право на приёмку рейса (mark-received) проверяется только по роли (`admin` или `manager`) и привязке к лаборатории (`UserProfile.laboratory`). Флаг `is_superuser` игнорируется.

**Причина:** роли — это бизнес-логика WMS. Суперюзер — это техническая роль Django (для доступа в админку). Смешивать их опасно. Если суперюзеру нужно принимать рейсы — ему нужно выдать роль `admin` в профиле.

### 1.123. 2026-11-10 — Флаг `is_encrypted` и action `encrypt` (1.118)
**Решение:** в модель `Sample` добавлено поле `is_encrypted`. Создан action `encrypt`. При шифровании заполняется `legacy_data` (состав ключей — решение 1.118) и ставится `is_encrypted = True`; сохранение через `save(update_fields=[sample_number, current_work_order, is_encrypted, legacy_data, updated_at])`.
**Где:** `backend/apps/samples/models.py` (`legacy_data`, `is_encrypted`), `backend/apps/samples/views.py::encrypt`.
**Статус:** ✅ действует.

### 1.124. 2026-11-10 — Перекладывание проб (1.115): статус исправлен
**Решение (1.115):** при отправке часть проб переносится в транспортную тару; проба остаётся той же (`Sample.id`), меняется `container_id`.
**Факт по коду (2026-12-18):** action `repack-samples` в backend отсутствует — grep по `backend/apps` пуст, в `ShipmentViewSet` его нет. В web есть `RepackSamplesDialog.tsx` и вызов в `api/shipments.ts`: интерфейс обращается к несуществующему эндпоинту.
**Статус:** ✅ реализовано 2026-12-23 (repack-samples, мерж 44c4ddb): action есть, 10 тестов контракта; device-check отложен. Прежние пометки «✅ действует» (без кода) и «реализация отсутствует» устарели.
**Связано:** ISSUES (web-вызов несуществующего эндпоинта), PLAN `mobile-repack` ⛔.

### 1.125. 2026-11-10 — Пул (Корзина) для тар и проб
**Решение:** создано приложение `pool`. Модели `Pool` (OneToOne к User, related_name=pool) и `PoolItem` (FK к Pool, `storage.Container` или `samples.Sample`, оба nullable). API: `GET /api/v1/pool/`, `POST /api/v1/pool/add/`, `POST /api/v1/pool/remove/`, `POST /api/v1/pool/clear/`. Фронтенд: отдельная страница `PoolPage.tsx` с фильтрами, индикация «В пуле».
**Причина:** удобный буфер для формирования списков перед массовыми действиями.
**Где:** `backend/apps/pool/` (models, serializers, views, urls), `web/src/pages/PoolPage.tsx`.
**Статус:** ✅ действует.

### 1.126. 2026-11-11 — Помощник по сортировке (2.x-sorting)
**Решение:** сервис `suggest_placement` анализирует соседние тары и рекомендует ячейки. Приоритет: Участок (+10), ТИ (+5), Н/З (+5). UI позволяет группировать тары и размещать их пакетом.
**Где:** `backend/apps/storage/services/sorting.py::suggest_placement` (напольный `suggest_floor_placement` добавлен позже, 2026-12-04).
**Статус:** ✅ действует.

### 1.127. 2026-11-20 — Единый резолвер OCR и память исправлений
**Решение:** Извлечение по зонам переносится в единый серверный резолвер: тип зоны задал человек → искать значение внутри зоны и сопоставлять со справочниками БД (Site, ResearchType, WorkOrder, Sample, префиксы). Канонизатор токена общий для сервера и клиента (гомоглифы кир↔лат, регистр, 1ST/T3T/ПтST → TST). Клиенты только рисуют зоны и показывают resolved. Далее — память исправлений: словарь пар raw→канон и правила символов из подтверждённых правок оператора; значения тары и даты не учим.
**Причина:** Извлечение размазано по пяти местам (mapping.py, zoneExtract, ocrSampleAudit, zoneAutoDetect, мобилка), каждое чинит OCR по-своему и не спрашивает БД — ошибки повторяются на каждом фото.
**Статус:** ✅ реализован: 6e-4-resolve (7 заходов) + 6e-5-ocr-memory (4 захода). Интерфейс не менялся.

### 1.128. 2026-11-20 — Автономная работа ИИ-агента (схема А+Б)
**Решение:** Дома — локальный CLI-агент (терминал, git, планшет по WiFi). На работе — GitHub Codespaces с CLI-агентом внутри. Протокол и бюджет токенов — docs/AGENTS.md и PROJECT 39-40. Агент ведёт заход сам до коммита и отчёта; человеку остаются device-check, «норм», merge и решения по схеме БД, контракту API и интерфейсу.
**Причина:** Браузерный чат не имеет терминала, исполнителем становился человек; прокси Polymetal блокирует внешние API на рабочем ПК (UserCheck/PKIX).
**Статус:** ✅ действует (инфраструктура — пачка agent-infra).

### 1.129. 2026-11-20 — Codespaces на рабочем ПК недоступен; исполнитель — GitHub Actions
**Решение:** Замер: github.com, api и raw доступны (с обходом проверки отзыва сертификата), но туннельный relay закрыт (timeout), браузер после старта кодового пространства отдаёт «Сетевая ошибка». Исполнителем задач на рабочем ПК остаётся GitHub Actions (облачный runner), человек — транспорт правок; полная автономность только дома через локальный CLI-агент. Часть решения 1.128 про «на работе Codespaces» отменена.
**Причина:** Корпоративный прокси режет туннельные домены; входящее соединение к VM невозможно без разрешения ИТ.
**Статус:** ✅ действует.

### 1.130. 2026-11-24 — Переформулировка 1.93: мобилка покрывает полевые операции

1.93 («мобилка = полное двустороннее зеркало сервера») переформулирована:
мобилка покрывает полевые операции (скан, создание, инвентаризация, выдача, перемещения) и зеркалит то, что трогает. Полное зеркало офисных фич (приёмка Excel, OCR-review, токены) не требуется.
Источник: gap-анализ 2026-11-24.

### 1.131. 2026-11-24 — Prune справочников при полном Pull

При полной выборке справочника (все страницы) удалять локальные записи, чьи id отсутствуют в ответе сервера. Отрицательные id (офлайн-созданные) не удаляются никогда; пустой ответ сервера не удаляет ничего.
Источник: catalog-prune-15a/b/c, 2026-11-24.

### 1.132. 2026-11-24 — Мобильный бэклог 3.x-mobile-gap

Приоритеты P0/P1/P2 зафиксированы в PLAN.md §3.x-mobile-gap.
Источник: gap-анализ 2026-11-24.

### 1.133. 2026-11-25 — Счётная вместимость без веса (топология)

**Решение:** вместимость считаем числом тар, не весом. Лимит зависит от места поддона: стеллаж (Cell) = ContainerType.max_on_standard_pallet (ограничение по высоте); пол/зона = новое ContainerType.max_on_floor_pallet (больше). Занято = число тар на поддоне. Ручная правка: Pallet.capacity_override (int, null) переопределяет лимит конкретного поддона/ячейки. Цвет заполнения: <70% зелёный, <100% жёлтый, =100% красный, >100% перегруз.

**Причина:** вес не отслеживаем; ограничение стеллажа по высоте, пол вмещает больше; нужна ручная правка вместимости конкретной ячейки/поддона.

**Где:** backend/apps/storage/models.py (max_on_floor_pallet, capacity_override), миграция; UI topology (счётчик занято/лимит + цвет). Реализация — topology-capacity.

**Статус:** 🟡 решение принято, реализация в topology-capacity.

### 1.134. 2026-11-25 — Зоны напольного хранения и ряды

**Решение:** вводим Zone(name, capacity_default) внутри комнаты и ZoneRow(zone, name, capacity) для рядов (пригодится для карты). Напольный поддон размещается в зоне/ряду; floor_room остаётся (сосуществует). Вместимость зоны/ряда = настраиваемое число (как высоко/плотно ставят), null = не задано.

**Причина:** зоны на полу стоят, вместимость зависит от высоты/плотности укладки; ряды нужны для будущей карты склада.

**Где:** backend/apps/storage/models.py (Zone, ZoneRow), миграция; DATABASE.md; UI topology-zones.

**Статус:** 🟡 решение принято, реализация в topology-zones.


## Зоны (напольное хранение), 2026-11-27
- Zone — отдельная сущность: место в комнате для напольного хранения тары рядами; Zone.room FK.
- Ориентация ряда — на каждый ряд (ZoneRow.orientation: horizontal/vertical).
- Лимита хранения нет: счётчик тары вычисляемый по зоне/ряду/месту, без валидации.
- Адрес: комната/зона/ряд/место/ярус-стопки (ярус снизу вверх от 1).
- QR: только зона и ряд (WMSG:ZONE:<id>, WMSG:ROW:<id>); место и ярус виртуальные.
- Глоссарий: Zone, ZoneRow, FloorPlace, floor_level — см. ZONES-DESIGN.md.


## Визуализация зон (zones-stack-ui), 2026-11-27
- Зоны в дереве как стеллажи: зона — раскрываемый узел, дети — ряды; уровни выбирают в дереве, схема ниже.
- Схема ряда: стопки (места) — колонки, ярусы — горизонтальные строки снизу вверх; клетка = одна тара с подписью Н/З + ТИ + номер.
- Паритет уровней: стеллаж → (секция → ярус → ячейка с поддоном); зона → ряд → (стопка → ярус → ячейка-тара).
- Обводка искомой позиции: #FF6F00, 3px + белое кольцо boxShadow 0 0 0 2px #fff, Tooltip «Искомая позиция», строка адреса под схемой.
- Бэклог: интерактивная карта комнаты с рядами «как в реальности» — отложено до создания карты.


## Интерактив зон и статусы проб на полу, 2026-12-02
- Колонки сетки ряда — «Стопка N»; новая стопка — правая «+»-колонка (FloorPlace).
- После создания места/тары схема обновляется принудительно (invalidate + refetchQueries zone-scheme).
- Напольное создание тары — одиночный POST /storage/containers/ с floor_place/floor_level и draft_site/draft_research_type (без _id).
- fill-samples: sync проб только если тара размещена (pallet или floor_place) и ACTIVE → IN_STORAGE; иначе контракт 2f-5c-1 (PENDING_PLACEMENT).


## OCR из топологии, 2026-12-02
- Кнопка «OCR: создать по фото» в диалоге создания тары (только ячейка стеллажа); переход /ocr/session?cellId&cellLabel.
- Сессия создаёт запись ячейки автоматически (useEffect + ref-guard), окно выбора не открывается повторно.
- approve проставляет таре draft_site/draft_research_type/draft_work_order_coded/incoming — шапка карточки читает именно их.
- Участок сопоставляется и по формату автокомплита «КОД — Имя» (срез до « — »), как у ТИ.
- OcrRawData.zone_verdicts объявлен optional unknown (сырые вердикты резолвера).


## Мобилка: тара из ячейки, 2026-12-02
- Тап по таре в шторке ячейки открывает ContainerDetailScreen (объект container); возврат обновляет список тар.
- Подпись тары в шторке — значения без подписей: Н/З ТИ номер через пробел.


## topology-locate: обводка, 2026-12-02
- Обводка искомой ячейки в мини-схеме — чёрная 3px + белое кольцо 2px (вместо #FF6F00: оранжевый плохо читался на красных полных ячейках, фидбек оператора).
- Мини-схема яруса сворачивается кнопкой «Скрыть/Показать схему яруса»; Tooltip и строка адреса сохранены.


## zones-mobile: дерево и схемы, 2026-12-02
- Зоны на планшете — деревом внутри комнаты (Комната → Зона → Ряд), как в веб-топологии; отдельный пункт drawer убран.
- Схемы портированы с веба: квадраты мест 26px (серый/зелёный со счётчиком), сетка стопки 132x34, ярусы снизу вверх, «+» на вершине.
- Тап по ряду открывает просмотрщик схем с предвыбором зоны/ряда (initialZoneId/initialRowId).


## Мобилка: дерево топологии, 2026-12-02
- Тап по узлу дерева = выделение уровня + схема этого уровня; раскрытие/сворачивание — только шеврон справа (паритет с веб).
- Выбранный узел подсвечивается в дереве; панель «Схема выбранного уровня» показывает стеллаж/секцию/ярус/зону/ряд.
- Схемы зон (квадраты мест, сетка стопки) вынесены в общий виджет ZoneSchemeView и показываются inline, без отдельного экрана.


## Числовой порядок топологии, 2026-12-03
- Коды-числа сортируются как числа (1, 2, … 10), буквы — по алфавиту; ярусы — по уровню снизу вверх. Веб: утилита topologyOrder (sortCatalog/sortTiers) во всех списках дерева, группах схемы, сетке ячеек и рядах зоны.
- Мобилка: аналогичная сортировка в _loadTree/_loadCells (пачка mobile-create-ux).
- Гейт web-захода: lint — 0 ошибок И 0 диагностик по файлам захода; предсуществующие ошибки lint чиним в теме пачки.


## Создание зон в веб-топологии, 2026-12-03
- Точка создания зоны — строка «Добавить зону» в дереве выбранной комнаты (не только пустой): диалог ZoneEntityDialog kind=zone.
- Ряд создаётся кнопкой «Создать ряд»: в пустой зоне под Alert и над схемой зоны; место — «+ СТОПКА» у ряда.


## Батч-запросы топологии, 2026-12-03
- fetchAllPages обходит пагинацию по next (иначе последние секции/ярусы теряются в списках и схеме).
- useCellsForTiers: один запрос cells-all + select cellsForTierIds (чистая фильтрация) вместо веера запросов по ярусам; кэш общий на все наборы ярусов.
- Гейт web-захода: lint — 0 ошибок и 0 диагностик по файлам захода; неиспользуемые переменные после правок убирать сразу.


## Гравитация стопки, 2026-12-03
- Место в стопке держит только ACTIVE-тара; «в пути»/утилизированная физически снята и уровень не занимает (при пересчёте снимается с места).
- Уход тары с места (удаление, перенос, смена статуса с ACTIVE) уплотняет оставшихся до 1..N без дырок; хуки: ContainerViewSet.destroy/perform_update, bulk_place, Container.save.
- Разовый ремонт существующих стопок: manage.py compact_floor_stacks.
- Снятие с места в UI называется «Убрать с места» (не удаление из БД); тара возвращается в «Ожидает размещения». Удаление из БД — только в карточке тары.


## Карточка места и хранение, 2026-12-04
- Карточка места открывается кликом по подписи Стопка K в сетке рядов; шапка — короткий адрес Комната/Зона/Ряд/Стопка + легенда; ниже тары по уровням.
- «Убрать с места» = снятие с хранения (PATCH floor_place/floor_level=null + статус Ожидает размещения), НЕ удаление из БД; удаление из БД только в карточке тары; гравитация уплотняет стопку.
- «Хранится в» в карточке тары: только при статусе Размещена, стиль/цвет мета-строки, компактный адрес (cell_full_address для стеллажа, floor_address для пола); строка вне row-Stack (без margin-сдвига).
- Ярус в стопке не выбирается вручную: физически только сверху (верх+1, несколько тар лесенкой); гравитация запрещает дырки.
- Чипы статусов проб цветные: IN_STORAGE success, SELECTED/PENDING_PLACEMENT warning, IN_TRANSIT info, DISPOSED default.


## Язык интерфейса, 2026-12-04
- Все алерты, подтверждения, подписи и тексты интерфейса — на русском, понятном пользователю языке, БЕЗ программной терминологии (никаких force=true, имён полей/эндпоинтов в сообщениях об ошибках).
- Технические детали (коды, параметры, стектрейсы) — только в логах и документации, не в UI.
- Пример: вместо «В стопке есть тара… или удалите с force=true» → «В стопке есть тара. Сначала уберите её с места.».


## Дерево зон: правки и удаление, 2026-12-04
- Узлы Стопка K в дереве зоны; клик по стопке открывает карточку места; правки ряда/стопки через ZoneEntityDialog (update-хуки zones.ts).
- Удаление ряда/стопки: подтверждение; backend-гард 409 при наличии тары («Сначала уберите её с места»); force-каскад доступен только через API, UI его не предлагает.
- Описание ряда/стопки отображается второй строкой в дереве и отдаётся в схеме зоны (scheme).


## Помощник размещения и зоны, 2026-12-04
- Ответ suggest-placement содержит suggestions (ячейки) и floor_suggestions (стопки: адрес, свободный ярус = верх+1, скоринг).
- Скоринг: совпадение по критерию учитывается ОДИН раз (участок +10, ТИ +5, Н/З +5, пустое место +1); без инфляции от числа тар в поддоне.
- Ранжирование: блок стопок выше ячеек, если лучший score стопок выше; чип Лучший вариант на первом варианте общего ранжирования.
- PATCH тары (размещение/снятие) синхронизирует статусы проб через sync_sample_status_for_container (как bulk-place); защищённые статусы проб не трогаются.
- Помощник предлагает только существующие места; новые ряды/стопки создаются в дереве топологии.


## Паритет платформ web и mobile, 2026-12-04
- Правило проекта: большинство функций разрабатывается для web И mobile; порядок — сначала web, затем адаптация готового на mobile.
- Заменяет прежний принцип «Web — основной клиент, Mobile — по требованию» (PROJECT.md §Стратегия разработки обновлён).
- Исключения только по техническим возможностям: скан/камера — mobile-only; OCR-распознавание/review — web/сервер; Excel-приёмка — web.
- Уточнение 1.130: помощник размещения (mobile-sorting-helper) и пул (mobile-pool после полного web-пула) портируются на mobile.
- Каждая новая web-фича при закрытии получает оценку порта: паритет / исключение / отложено — запись в PLAN.


## Единообразие интерфейсов web и mobile, 2026-12-04
- Подписи, формулировки ошибок/подсказок и сценарии одинаковы в web и mobile насколько возможно; отступления только при технической невозможности.
- Интерфейс должен быть понятен человеку, работающему и на вебе, и на мобилке; machine-особенности (камера, OCR) — исключение.
- Правило распространяется на все новые пачки: при порте сверять тексты UI с web-эталоном.


## Единый канон карточки проекта, 2026-12-04
- Карточка проекта хранится в одном файле: docs/PROJECT.md. Корневой PROJECT.md — заглушка-указатель для порядка чтения; дублирование запрещено (RULES 13.5).

## 2026-12-10 — Архитектура OCR: канонизатор/анализатор
- Канонизатор=структура: только зоны проб; одна строка=один bbox+один бейдж; склейка=2 строки/2 бейджа; слова строки=один bbox; чистка preNormalize; raw+clean+changes; уверенность строки=min слов.
- Бейджи пересчитываются после правок; порядок по колонкам слева направо, сверху вниз. Нет зон — человек рисует.
- Анализатор=смысл: пустышки исключает из списка и счётчика (бейдж остаётся, рамка без цвета); оценка зелёный/жёлтый/красный/фиолетовый(авто) по эталону 100%+шапка+уверенность+средняя длина.
- Пустышки: один символ; пусто; <3 цифр; нет букв; скаляры шапки; разделители.
- Список=только пробы; фото-бейджи=все строки зоны. Склейка через колонки=разные префиксы, не чинить как одну.
- Источник: обсуждение per-row/photo-overlay, 2026-12-10.

2026-12-11 — палитра А (4 цвета, приоритет сверху): подтвердил человек→зелёный; мусор/нет консенсуса/>2 отклонений→красный; авто-правка применена (консенсус>=60% или обучение count>=2)→фиолетовый ждёт подтверждения; отклонения без уверенной правки→жёлтый; без отклонений→зелёный. Канон lossless (регистр/пробелы/кириллица→латиница/склейки), цифры и разделители НЕ чинит — правки только в анализаторе. Консенсус по позициям кроме sequenceDigits группы, вес=conf x бонус якоря участка; per-group длина; нарастание с пропусками.

2026-12-11 — подтверждение человека перепроверяется анализатором: зелёный только если подтверждённый текст прошёл оценку (чистый формат + совпадение с эталоном/консенсусом); Enter без валидного значения не красит в зелёный.

2026-12-14 — палитра А отменена: бинарная модель ошибок — проба зелёная (ошибок нет) или красная (ошибка); причины в тултипе/панели: не разбирается / нет консенсуса / отклонение от группы / повреждение номера / нет в списке / исправлено автоматически (двойники I/1, O/0, чужой префикс) — до подтверждения человеком. Список = истина по номерам: покрытие списком = ok. Счётчики: сырые строки (неразобранные) = «ждут ручной правки», «не хватает» = реально отсутствующие номера фото; бейджи = физическим строкам включая половины склеек. Чипы проблем — дедуп по номеру с приоритетом групп, plain-перечень по типу ошибки (пачка ocr-errors-ui).

2026-12-14 — модель ошибок бинарная (палитра А отменена): проба зелёная (ошибок нет) или красная (ошибка); причины перечисляются в тултипе/панели, цвет по причинам не дробится. Список = истина по номерам. Скважина (middle) только цифры — буквы парсер не принимает. Чипы проблем: номер один раз, приоритет подсказки → не разобрано → префикс → нет в списке → аномалии → нет на фото; чипы одного нейтрального цвета, тип = заголовок группы. Счётчики: ждут ручной правки = сырые строки; не хватает = номера фото вне разобранных диапазонов и вне сырых строк; лишних = разобранные сверх покрытых; бейджи = физическим строкам включая половины склеек.

2026-12-14 — сверка проб с БД пакетная (check-existing): номер не уникален, сужение типом/нарядом/скважиной; флаг «уже в БД» — информационный статус строки/чипа, не ошибка ввода; подтверждение идемпотентно — существующие пробы повторно не создаются.

2026-12-14 — флаг «уже в БД» — информационный статус (синий), не ошибка ввода: строка списка + группа в панели проблем, номер встречается один раз (дедуп с «нет в списке»). Сверка пакетная (check-existing), сужается типом/нарядом/скважиной. Межзадачные дубли проб при approve предотвращаются backend-скипом существующих номеров (пачка approve-skip-existing); идемпотентность на уровне задачи уже есть (DONE).

2026-12-14 — межзадачные дубли проб при approve предотвращаются скипом существующих номеров в рамках типа исследования (помощник split_groups_skipping_existing, непрерывные поддиапазоны); ответ approve несёт samples_skipped_existing; идемпотентность на уровне задачи (DONE) сохранена.

2026-12-15 — после размещения из диалога подсказок инвалидируются префиксы container и container-history (карточка читает отдельный ключ); PATCH стопки выполняются параллельно — floor_level назначается по индексу, порядок запросов не важен.

2026-12-15 — модель проблем OCR: три оси. Уровни: symbol/token/number/row/range/header_field/zone/task. Инварианты: SYNTAX, LEXICON, CARDINALITY, ALIGNMENT, CONFIDENCE, CONSISTENCY, IDENTITY, INTEGRITY, UNCLASSIFIED. Операции: replace, insert, delete, split, merge, map, accept. Детекторы в коде, правила в данных (БД). Вариант А: клиент считает находки → сервер хранит и обобщает → правила отдаются API (паттерн char-rules). Порог промоушена: 2 подтверждения и 0 отклонений (как CONFIRM_MIN), при отклонении авто-понижение до кнопки. Авто-зоны предлагаются с подтверждением; клиентский детектор — авторитет для OCR-review.

2026-12-15 — тёплый воркер OCR по варианту А: демон ocr_worker.py (TCP 127.0.0.1:51901) держит модели EasyOCR и обрабатывает запросы последовательно; ocr_runner стучится к демону, при отказе один раз поднимает его, затем локальный фолбэк. Останов демона: netstat -ano | findstr 51901, затем taskkill /PID <pid> /F. Лог демона: backend/apps/ocr/services/ocr_worker.log.

2026-12-15 — авто-детект зон при сохранённой разметке не перезаписывает её: только проверка полноты и предупреждение. Перестройка — явно кнопкой «Авто-зоны» или вручную. Причина: защита ручных рамок от перетирания при каждом открытии задачи.

2026-12-15 — номер тары на старых этикетках: дробь «2/3» или «3/2» означает «2-я тара из 3», берём меньшее число; либо одиночная цифра в произвольном месте этикетки. OCR часто путает «№» и похожие символы — при извлечении применять allowlist цифр и пост-обработку дроби (min). Тип исследования определяется точным совпадением с кодом справочника; позиции номера тары и ТИ на старых этикетках не фиксированы. Источник: уточнение владельца, пачка zones-autofill.

2026-12-15 — триггер точечного повторного OCR зоны: вручную, кнопка «Перечитать зону» на чипе зоны (вариант Б по решению владельца). Авто-триггер не делаем. Источник: пачка zones-autofill.

2026-12-16 — оверлей зон: толщина обводки и кегль подписей задаются в экранных пикселях и переводятся в единицы viewBox через unitsPerScreenPx(dimsW, baseW, scale); подписи видны всегда, когда видим оверлей (showZones или drawMode), а не только в режиме рисования. Источник: пачка zones-render.


### 1.135. 2026-12-17 — Доверенные авто-фиксы канонизатора
**Решение:** анализатор не требует подтверждения авто-фиксов (причина «исправлено автоматически — проверь» убрана), оценка ok/зелёный без правок и кликов.
**Почему:** авто-фикс = детерминированная нормализация путаницы OCR; требование кликов давало розовые массы и ручной ритуал Enter.
**Где:** sampleAnalyzer.ts; sampleGrades.test.ts (контракт актуализирован, §12.4).

### 1.136. 2026-12-17 — Единый канон отображения фото и списка
**Решение:** текст бокса/редактора фото и label строки списка = канон (normalizeToken, rangeDisplayLabel); rawInput хранит сырьё, но не рисуется как номер.
**Почему:** список и фото показывали разные написания одного номера (буква O против нуля).
**Где:** ImageWithBboxes.tsx; RangesTable.tsx; rangeLabel.ts.

### 1.137. 2026-12-17 — Hydrated-персист правок слов
**Решение:** эффект персиста молчит до восстановления state (hydratedRef + restoredMapRef).
**Почему:** StrictMode double-effect на mount писал начальную пустую карту поверх localStorage.
**Где:** useOcrTokenEdits.ts.

### 1.138. 2026-12-17 — Префилл списка от edited words и порядок по канону
**Решение:** префилл строится из auditWords; порядок внутри скважины по канону полей (rangeOrderKey), не по rawInput.
**Почему:** после F5 список возвращал сырые строки и терял правки; сортировка по rawInput ставила исправленную строку наверх.
**Где:** OcrReviewPage.tsx; useOcrRanges.ts; wellOrder.ts.

### 1.139. 2026-12-17 — Персист подтверждений правок
**Решение:** acknowledged персистится ключом wms-ocr-ack-<задача> (ackStorage), восстанавливается на mount; forget/clear снимают оба ключа.
**Почему:** подтверждённая правка после F5 снова требовала подтверждения.
**Где:** ackStorage.ts; useOcrTokenEdits.ts.

### 1.140. 2026-12-17 — Свёрнутая панель правок со счётчиками
**Решение:** панель свёрнута по умолчанию, заголовок одной строкой (всего/авто/вручную/не подтверждено), раскрытие по клику.
**Почему:** список из 29+ чипов съедал правую колонку экрана проверки.
**Где:** TokenEditsPanel.tsx; panelCounts.ts.

### 1.141. 2026-12-17 — Подтверждения ручных правок отменяются (решение, реализация в очереди)
**Решение:** подтверждения убираются совсем: правка слова применяется сразу, откат крестиком; вердикт = информативная подпись.
**Почему:** решение пользователя 2026-12-17 («убрать»); защита от опечатки = откат правки.
**Где:** пачка fix/3.x-ocr-confirm-free (в очереди).

### 1.142. 2026-12-17 — Откат confirm-autofix-bulk по §10
**Решение:** пачка откатана целиком (ветка удалена) после шести несошедшихся патчей; замена — trusted + пачки персиста/списка.
**Почему:** триггеры §10/§16.5: авто-подтверждение через карту правок рассогласовало три слоя (оценка/правки/список).
**Где:** feature/3.x-migration; ISSUES 2026-12-17.

## 2. Что не делаем и почему

- Не используем SampleParts — разделение вне WMS.
- Не храним две колонки для Н/З — не масштабируется.
- Не заставляем лаборатории использовать наш формат.
- Не переклеиваем старые этикетки.
- Не используем закрытые лицензии в ядре.
- Не создаём кастомную модель User.
- Не используем Django fixtures для seeds.
- Не запускаем Django-команды через кнопку «Run» в VS Code.
- Не клеим QR на поддоны и пробы в MVP.
- Не удаляем пробы физически без явного DELETE с обработкой ProtectedError.
- Не блокируем размещение при превышении вместимости.
- Не реализуем bin packing и учёт веса в MVP.
- Не реализуем логику керна в MVP.
- Не патчим миграции v1 через 0002.
- Не используем session-based auth для API.
- Не пишем OpenAPI вручную.
- Не создаём SampleDecryption на MVP.
- Не парсим номер пробы позиционно.
- Не навязываем свой формат Excel.
- Не используем pillow 10.4 (11.3).
- Не полагаемся на сортировку кириллицы в БД.
- Не импортируем модели напрямую при циклах.
- Не печатаем ID под QR (внутри payload).
- Не масштабируем шрифт этикетки вниз — 10 pt всегда.
- Не разрываем этикетку между листами A4.
- Не используем A5 как лист печати.
- Не используем Django signals для sync-логики (1.58).
- Не используем Django signals для аудита (1.70).
- Не создаём тару с обязательным container_number в bulk-create (1.60).
- Не считаем container_number глобально уникальным (1.61).
- Не задаём маппинг PENDING_FILLING → Sample.status (1.62).
- Не используем полные этикетки тары для QR секций/ячеек (1.63).
- Не обнуляем draft-поля после fill-samples (1.69).
- Не используем baseUrl в tsconfig.json (TS ≥4.4).
- Не пишем аудит через Django signals (1.70).
- Не считаем print_batch_status = CANCELLED (1.71).
- Не коммитим сертификаты прокси и локальные Maven-пути (1.73).
- Не делаем автоматическое слияние конфликтов синхронизации — last write wins.
- Не хардкодим IP в config.dart — только String.fromEnvironment или probe (1.80).
- Не пишем healthcheck в /api/v1/ — вне, без авторизации (1.78).
- Не принимаем ?updated_since= без таймзоны — naive → 400 (1.79).
- Не используем Barcode.scaleCorners — не учитывает landscape (1.81).
- Не полагаемся на native scanWindow — фильтруем вручную (1.81).
- Не используем WidgetsBindingObserver для heartbeat сети (был регресс в c-6f, 1.82).
- Не разрешаем синхронизацию при isPendingOffline (1.83).
- Не держим форму шапки в вкладке «Редактирование» — там FillContainerContent как в вебе (1.86).
- Не дублируем ТИ / Н/З под каждой пробой — они в шапке тары (1.85, c-7f-fix).
- Не храним историю сканов как List<int> — только ScanHistoryEntry с JSON (1.89).
- Не выдаём git add без git status --short | grep "mobile/lib" (1.90).
- Не выдаём код нового захода, пока предыдущий не закоммичен (1.91).
- Не показываем [Местоположение] для тары без ячейки (`hasCell = cellId != null`, 1.92).
- Не открываем PlaceContainerDialog по кнопке [Местоположение] (1.92).
- Не трогаем SyncPusher / SyncQueueDao для offline-place — обычный POST покрывает операцию (1.92).
- Не считаем, что Pull нужен только для containers/samples (1.93).
- Не делаем lazy-кэш истории — только pre-fetch в Pull (1.93).
- Не пересоздаём `sync_queue` при миграции SQLite — там несохранённые изменения (1.93).
- Не перезаписываем пробы с `_pending_sync = 1` при Pull (1.94).
- Не скрываем `_pending_sync` от UI — иконка `cloud_off` (1.94).
- Не пишем `_pending_sync` в SQLite при миграции v6→v7 через `DROP` — только `ALTER` (1.94).
- Не разрешаем редактировать `sample_number` у серверной пробы офлайн (только у офлайн-проб) (1.95).
- Не считаем «Нечего отправлять» по `pendingCount` — только по `PushResult.sent` (1.96).
- Не запускаем автосинхронизацию при `isPendingOffline` (1.97).
- Не делаем Pull с `updated_since` для справочников — там нет `updated_since` (1.98).
- Не сортируем пробы по `id` — только по `sample_number` natural (1.99).
- Не вызываем `pingNow` из прод-кода без снятия `@visibleForTesting` (1.100).
- Не маппим ID по `local_ref` с сервера — порядок `created_containers` гарантирован циклом `.create()` (1.101).
- Не пишем локальный JSON тары в `*_id` формате — только серверный (`container_type`, `draft_site`, `draft_research_type`) (1.101).
- Не ходим в историю тары при negative-ID (1.101).
- Не зовём сервер `fill-samples` / `bulk-place` с negative-ID — сервер их не знает (1.102).
- Не делаем `bulkPlace` смешанных списков (negatives + positives) онлайн-только — атомарно в очередь (1.102).
- Не перечитываем `sync_queue` после каждой операции в `pushAll` — только после `bulk-create` + `processedIds` (1.102).
- Не отображаем короткий код ячейки в шапке — только полный `full_address` при наличии (1.102).
- Не делаем `ContainerService.update` онлайн-только — офлайн через `sync_queue` (1.103).
- Не держим кнопку «Сохранить» в `ListView` формы тары — sticky bottom (1.103).

- Не полагаемся на `e.isNetworkError` в `update` — ловим `catch (_)` для всех не-4xx (1.104).
- Не отображаем «(черновик)» в лейблах шапки тары и формы (1.104).

---


<a id="d-1-143"></a>
### 1.143. ✅ 2026-12-21 — Единый канон сравнения OCR-двойников

| | |
|---|---|
| **Статус** | ✅ принято, реализовано |
| **Тема** | `#ocr` `#web` |
| **Источник** | пачка fix/3.x-ocr-edit-replace · коммит 3f22d04 |

- **Решение:** `canon` сворачивает `O→0` и `I/L→1` только перед цифрой; префиксы (LOT, ICP) не меняются.
- **Почему:** сырые строки идут из трёх источников с разной нормализацией; без свёртки поиск не находил строку (задача 127: `PRSO6501077` против `PRS06501077`).
- **Цена:** +4 теста; правка заменяет свою строку, дубль не плодится.
- **Где:** `web/src/utils/ocrTokenEdits.ts`.

**См.:** [1.144](DECISIONS.md#d-1-144) · [И-9](ISSUES.md#i-9)


<a id="d-1-144"></a>
### 1.144. ✅ 2026-12-21 — Живой предпросмотр цвета боксов

| | |
|---|---|
| **Статус** | ✅ принято, реализовано |
| **Тема** | `#ocr` `#web` |
| **Источник** | пачка fix/3.x-ocr-confirm-free-1 · коммит 06c2bdd |

- **Решение:** черновик редактора идёт в отдельный прогон `analyzeSamples`; его `grades` и `errorReasons` питают только фото.
- **Почему:** коммит по Enter/blur не давал цвета во время набора; общий анализатор на черновике дёргал бы список и готовность.
- **Цена:** второй прогон анализатора на каждый символ; список, готовность, подсказки и нумерация остаются на закоммиченных словах.
- **Где:** `ImageWithBboxes.tsx`, `OcrReviewPage.tsx`.

**См.:** [1.143](DECISIONS.md#d-1-143)


<a id="d-1-145"></a>
### 1.145. ✅ 2026-12-21 — Каноны OCR: три семьи, а не семь дублей

| | |
|---|---|
| **Статус** | ✅ принято |
| **Тема** | `#ocr` `#web` |
| **Источник** | пачка single-canon · коммит ac2ed87 |

- **Решение:** полная консолидация канонов отклонена; `honestCounts` переведён на `confusableEqual`.
- **Почему:** тела прочитаны — `normalizeToken` и `canonicalSampleToken` контекстные (нужен `validPrefixes`, на них стоит анализатор), `canonTokenLossless` по контракту не теряет символы, три стратегии свёртки различаются намеренно.
- **Цена:** семь канонов остаются; счётчики больше не врут на `O/0`, но кириллица→латиница в них по-прежнему не работает.
- **Где:** `useSampleHints.ts`, `sampleCounts.test.ts` (+2 теста).

**См.:** [1.143](DECISIONS.md#d-1-143) · [И-9](ISSUES.md#i-9)


<a id="d-1-146"></a>
### 1.146. ✅ 2026-12-21 — Универсальная система ошибок OCR: защита до расширения

| | |
|---|---|
| **Статус** | ✅ принято |
| **Тема** | `#ocr` `#web` `#backend` |
| **Источник** | аудит цепи обнаружение → исправление → память → недопущение |

- **Решение:** серия из 5 пачек: prefix-align → rule-key → learned-ui → rule-types → apply-order.
- **Почему:** обучение учит только буква→цифра и применяется только к хвосту; расширять его до появления экрана отмены — ускорить отравление памяти (ключ правила без resolved_value, char_rules.py:38-49).
- **Цена:** «любые ошибки» откладываются до пачек 4-5; сначала детерминированный префикс и защита памяти.
- **Где:** PLAN, серия «универсальная система ошибок OCR».

**См.:** [1.145](DECISIONS.md#d-1-145) · [И-9](ISSUES.md#i-9)

- **1.161** — Граф видов подготовки участка (`SitePreparation`/`Step`/`Edge`): пара (участок, организация) с необязательным кодом-префиксом; узлы — типы исследования (unique (preparation, research_type)); рёбра — последовательность, допускающая ветвление. Миграция samples 0017. Источник: sites-rework П2а, 2026-12-29.
- **1.162** — Рёбра графа видов подготовки в API передаются парами кодов ТИ (`from_research_type`/`to_research_type`), симметрично чтению и записи; не требует id шагов в payload; unique `(preparation, research_type)` делает соответствие однозначным. Сайт подготовки: sites-rework П2б, коммит `f6438fc`, 2026-12-29.
- **1.163** — Партия печати принимает цели топологии: nullable FK cell/section/zone/zone_row на PrintBatchItem + constraint «ровно одна цель»; смешанные партии только QR_ONLY; add-targets идемпотентен, стеллаж раскрывается в активные ячейки. Порядок клиентов: backend → web → mobile. Источник: print-batch-topology П1, 2026-12-30.
<!-- b:glossary -->
## 3. Глоссарий

### Данные

| Термин | Что значит |
|---|---|
| Проба (Sample) | Физическая единица хранения = навеска. |
| Навеска | То же, что Проба. |
| Наряд-заказ (Н/З) | Группа проб. INCOMING / CODED. |
| Тип исследования (ТИ) | ResearchType. ШЛ, ХА, ИЗ. |
| Участок (Site) | Место отбора проб. |
| Лаборатория (Laboratory) | Откуда пришла проба. |
| Тара (Container) | Физический контейнер. |
| Тара-заготовка | Container без container_number, с draft-полями, PENDING_FILLING. |
| Draft-поля тары | draft_site, draft_research_type, draft_work_order_coded, draft_work_order_incoming. |
| Тип тары (ContainerType) | Общий или для конкретной лаборатории. |
| Поддон (Pallet) | «Тихий» объект. OneToOne с ячейкой. |
| Ячейка (Cell) | Место на ярусе. 1 поддон. |
| Секция | Пролёт с 4 ярусами A–D. |
| Скважина (Well) | Источник пробы. |
| Партия (Receipt) | Группа тары, приехавшая одной машиной. |
| Рейс (Shipment) | Отправка. INBOUND / OUTBOUND. |
| Партия печати (PrintBatch) | Корзина тар для массовой печати. |
| Группа (Н/З × ТИ) | Контекст, внутри которого номер тары уникален. |
| AuditLog | Журнал значимых действий. log_audit() (1.70). |
| print_batch_status | Статус последней не-CANCELLED партии печати (1.71). |
| Health-эндпоинт | GET /health/ — 200 без авторизации (1.78). |
| `local_ref` | Локальный ID (negative) в `sync_queue` для маппинга в `bulk-create` (1.101). |
| `BulkCreateResult` | `{count, queued}` — результат `bulkCreate` (1.101). |
| `remapAllLocalRefs` | Идемпотентная замена negative → server ID в payload + `local_ref` + endpoint всех записей очереди (1.101, 1.102). |
| `remapEndpoint` | Замена `/containers/-N/...` → `/containers/M/...` в endpoint (1.102). |
| `processedIds` | `Set<int>` в `SyncPusher.pushAll` — защита от повторной обработки после reload (1.102). |
| `UpdateOutcome` | `online` / `queued` — результат `ContainerService.update` (1.103). |
| `updateFieldsLocal` | `ContainerDao`: мерж полей в JSON `containers.data` + `updated_at` (1.103). |
| `container_type_name` / `draft_site_name` / `draft_research_type_name` | Денормализованные имена в payload формы для локального кэша (1.104). |

### Процесс

| Термин | Что значит |
|---|---|
| Шифровка | Присвоение Н/З нового названия. |
| Приёмка | Поступление тары. |
| Двухфазная приёмка | Excel → предзаполнение → подтверждение. |
| Акт приёмки | PDF с расхождениями (1.50). |
| Формирование поддона | Сбор тар на поддон. |
| Выборка (picking) | Извлечение проб по списку. |
| Отправка (shipment) | Группа проб. |
| Утилизация | Soft-delete (DISPOSED). |
| Инвентаризация | Сверка физического наличия. |
| Расхождение (issue) | Проблема по инвентаризации. |
| Помощник по сортировке | Рекомендация места. |
| Префикс | Код участка или лаборатории в номере пробы. |
| Партия (шифр) | 5 цифр в шифрованном номере. |
| Порядковый номер (sequence) | Последние цифры номера пробы. |
| Портал лаборатории | Веб-раздел для лабораторий. |
| Продолжение этикетки | Вторая этикетка без шапки. |
| Sync-сервис | Явная функция синхронизации статусов (1.58). |
| Аудит | Журнал действий с объектом (1.70). |
| Deferred Offline Login | Вход по QR без сети (1.75). |
| Offline-печать | PDF на мобилке без сервера (1.77). |
| Auto-detect сети | Probe /health/ → выбор apiBaseUrl (1.80). |
| ScanWindow | Мёртвая зона 220×220 (1.81). |
| Incremental Pull | ?updated_since= (1.79, 1.98). |
| NetworkStatusProvider | Heartbeat /health/ 10 с, isOnline, auto-switch (1.82). |
| NetworkBadge | Иконка cloud_done / cloud_off / vpn_key в AppBar (1.82, 1.100). |
| ContainerEditForm | Форма шапки тары в bottom sheet (1.86, 1.103). |
| FillContainerContent (mobile) | Вкладка «Редактирование» (1.87). |
| ScanHistoryEntry | Снимок истории сканов Н/З · ТИ · номер (1.89). |
| SampleEditDialog (mobile) | Диалог редактирования пробы (1.88). |
| SampleStatusChip | Цветной чип статуса пробы (1.88). |
| LabelData (offline) | Модель для offline-рендера PDF (1.77). |
| label_pdf_generator | Offline-рендер PDF на Dart (1.77). |
| NamedCatalog | Универсальный `{id, label, fullAddress?}` для каскада (1.92, 1.102). |
| PlaceOutcome | Результат `bulkPlace`: `online` / `queued` (1.92). |
| ContainerLocationDialog | Диалог «где тара» — адрес (1.92). |
| CatalogDao | DAO кэша справочников (1.93). |
| ContainerHistoryDao | DAO кэша истории тары (1.93). |
| Pre-fetch истории | Загрузка истории тар в Pull (1.93). |
| Sample.pendingSync | Флаг: серверная проба правилась офлайн (1.94). |
| Sample.needsSync | В UI показывать `cloud_off` (1.94). |
| Reconcile | Сброс `_pending_sync`, если записи в `sync_queue` нет (1.94). |
| PushResult | Результат `pushAll`: `sent`, `failed` (1.96). |
| PullStats | Результат `pullAll`: `containers`, `samples`, `total` (1.98). |
| `_lastPullSince` | Время последнего Pull, для `?updated_since=` (1.98). |
| naturalCompare | Естественная сортировка с числами (1.99). |
| `remapId` | `ContainerDao`: PK тары negative → server (1.101). |
| `remapContainerId` | `SampleDao`: `container_id` пробы negative → server, колонка + JSON (1.101). |
| `updateLocationLocal` | `ContainerDao`: локально обновить место + `status=ACTIVE` при офлайн-`bulkPlace` (1.102). |

### Инфраструктура

| Термин | Что значит |
|---|---|
| Docker Compose | PG в контейнере (домашний ПК). |
| Портативный PostgreSQL | PG без установки (рабочий ПК). |
| poetry run | Запуск в venv. |
| JWT | JSON Web Token. |
| drf-spectacular | Генератор OpenAPI 3. |
| fpdf2 | Генерация PDF (Python). |
| Proxy Bypass | Набор настроек рабочего ПК (1.73). |
| adb reverse | Проброс порта ПК на планшет через USB. |
| FLUTTER_STORAGE_BASE_URL | Зеркало engine-артефактов Flutter. |
| scaffoldMessengerKey | Глобальный ключ SnackBar (1.97). |

### UI

| Термин | Что значит |
|---|---|
| Дашборд | Главный экран. |
| Сканер | Экран сканирования. |
| Виртуальный вид секции | Ярусы A–D и ячейки. |
| Корзина печати | Пул тар для массовой печати. |
| Единое окно тары | ContainerDetailDialog (1.72). |
| Модалка предпросмотра | ContainerPreviewDialog (1.72). |
| SyncScreen | Экран ручной синхронизации. |
| Drawer | Гамбургер-меню разделов (c-9-drawer). |

---

<!-- b:not-mean -->
## 4. Что НЕ значат эти термины

- «Часть пробы» — не используется. Есть навеска.
- «Логическая проба» — не сущность в системе.
- «Ячейка» — не слот на 3 поддона. 1 поддон.
- «Поддон» — «тихий» объект, без QR.
- «Наряд-заказ» — входящий и зашифрованный — разные строки.
- «Проба» — не уникальна по номеру.
- «User» — Django-овский.
- «Справочник» — редактируемый, не жёсткий choices.
- «Префикс» — не часть sequence.
- «Партия в номере» — не Receipt.
- «Рейс» — не одна тара.
- «ContainerType.laboratory = NULL» — не «без лаборатории», а «общий тип».
- «Тара-заготовка» — не «пустая тара физически». Это Container без container_number.
- «Container.container_number» — не уникален глобально (1.61).
- «PENDING_FILLING» — состояние в системе (1.62).
- «Draft-поля тары» — обновляются актуальными значениями (1.69).
- «baseUrl в tsconfig.json» — не используется.
- «AuditLog» — не Django signals, только явные вызовы (1.70).
- «print_batch_status» — не «все партии», только последняя не-CANCELLED (1.71).
- «ContainerDetailDialog» — не «редактор», а просмотр + действия (1.72).
- «Proxy Bypass» — не «взлом прокси». Легальная настройка (1.73).
- «Deferred Offline Login» — не «вход без пароля», а отложенная синхронизация токена.
- «Health-эндпоинт» — не «API v1». Вне /api/v1/, без авторизации (1.78).
- «?updated_since=» — не «фильтр для Web». Только для Mobile Pull (1.79).
- «Auto-detect» — не «выбор по IP-адресу в коде», а probe /health/ (1.80).
- «ScanWindow» — не «native-ограничение», а _pickBarcodeInScanWindow (1.81).
- «NetworkStatusProvider» — не NetworkMonitor (тот откачен, 1.82).
- «FillContainerContent» на mobile — не диалог, а вкладка (1.87).
- «ScanHistoryEntry» — не полный Container, только снимок (1.89).
- «ContainerEditForm» — не «редактор вкладки», а bottom sheet (1.86).
- «Н/З · ТИ · номер» — именно в этом порядке (c-7h-fix).
- «Местоположение» на мобилке — не переход в топологию и не размещение, а диалог с адресом (1.92).
- «PlaceOutcome.queued» — не ошибка, а отложенная операция в `sync_queue` (1.92).
- «Pull» — не только containers/samples. Справочники + история всех тар (1.93).
- «Кэш истории» — не lazy. Pre-fetch в Pull (1.93).
- «_pending_sync = 1» — не «есть правка», а «есть правка, ещё не ушедшая на сервер». Сбрасывается после Push или Pull (1.94).
- «pendingCount» — не «число правок», а «число записей в `sync_queue` со статусом PENDING» (1.96).
- «85 загружено» — не «85 изменений», а «85 тар в ответе сервера». После `updated_since` — реальные изменения (1.98).
- «natural sort» — не сортировка по `id`, а по `sample_number` (числа числами) (1.99).
- «pingNow» — не «перезапуск heartbeat», а один цикл `_ping()` (1.100).
- «local_ref» — не «серверное поле». Только локальное, для маппинга на `bulk-create` (1.101).
- «Маппинг по индексу» — не «по `local_ref` с сервера». Порядок гарантирован циклом `.create()` (1.101).
- «`container_type_id` в локальном JSON» — не формат. В кэше — `container_type` (серверный), fallback на `_id` только для старых записей (1.101).
- «remapEndpoint» — не «переименование поля», а замена ID в URL (1.102).
- «processedIds» — не «все обработанные», а «обработанные с последнего reload» (1.102).
- «`fullAddress` в NamedCatalog» — не «полный адрес всегда». Только если сервер отдаёт `full_address` в JSON (1.102).
- «UpdateOutcome.queued» — не ошибка, а отложенная операция PATCH в `sync_queue` (1.103).

### 1.147. ❌ 2026-12-22 — rule-types ретайрнут как малоценный

**Решение:** не расширять обучение до типов префикс/токен/шаблон и зон сейчас.
**Основание:** префиксы лечит prefix-align (словарь, без обучения); символы — char-rules с порогом и откатом; токен/шаблон — без конкретного дефекта; расширение обучения увеличивает поверхность отравления памяти.
**Следствие:** apply-order следующим с существующими типами (справочник + символ).
**Возврат:** при реальном дефекте, требующем типов/зон.
**Источник:** docs/ocr-rule-types-retire (1.146).

### 1.148. ✅ 2026-12-22 — Выученное правило старше статической таблицы двойников

**Решение:** в хвосте номера сначала применяются выученные пары, затем статическая таблица двойников.
**Основание:** иначе символ уже стал цифрой, и правило на буквы O Q D I L Z E A S G T B не срабатывает никогда, хотя экран правил показывает его как «применяется».
**Границы:** голова выравнивается по словарю префиксов, память шапки — отдельный домен; граничная свёртка после префикса остаётся статической.
**Риск:** отравленное правило перекрывает канон. Смягчения: порог ≥2 подтверждений, раздельные конфликтующие пары (rule-key), экран отката (learned-ui).
**Источник:** apply-order (f58d77a, мерж b1708d2).

### 1.149. ✅ 2026-12-23 — Панель зон над фото, а не поверх кадра

**Решение:** полоса разметки зон живёт над фото и сворачивается в одну строку; поверх кадра не размещается.
**Основание:** первый заход поместил панель внутрь вьюпорта — она заняла больше половины кадра (≈400×430 при ≈630×480) и закрыла этикетку. Ограничение ширины не спасает: высота не была ограничена.
**Отвергнуто:** А) пилюля поверх фото по умолчанию — прячет чипы и плашку; Б) компактная панель поверх фото (~22% кадра) — всё равно перекрывает этикетку.
**Следствие:** изоляция указателя/клавиш/колеса не нужна — панель вне вьюпорта их не ловит; ImageWithBboxes не меняется.
**Источник:** zones-ui-panel (e2e6c8e, мерж 81b59d5).

### 1.150. ❌ 2026-12-23 — Отмена двойного клика по зоне: тумблер понятнее

**Решение:** часть 2 zones-ui (правка зоны двойным кликом без тумблера) отменена; видимый тумблер «Рисовать зоны» сохранён.
**Основание:** удаление тумблера спрятало вход под безымянную иконку «ещё»; двойной клик неочевиден. Владелец: «как рисовать зоны» — сценарий стал хуже при зелёных тестах.
**Отвергнуто:** видимая кнопка «Рисовать зону»/«Готово» вместо тумблера — владелец выбрал откат за ненадобностью.
**Следствие:** часть 1 (полоса над фото, 1.149) остаётся; код части 2 откачен к 81b59d5, автомат режима удалён.
**Источник:** zones-ui-2-retire.

### 1.151. ✅ 2026-12-23 — «Очистить» зоны стирает разметку и на сервере

**Решение:** кнопка «Очистить» обнуляет разметку и сохраняет пустой набор на сервере; индикатор сохранения гаснет по факту.
**Основание:** сейчас авто-сохранение выходит при zones.length === 0, dirty остаётся true навсегда — вечный прогресс-бар и несохранённая очистка.
**Цена:** пустой набор уходит на сервер только по явному действию оператора, не при загрузке задачи.
**Где:** useZoneDrawing (эффект авто-сохранения), полоса зон.
**Источник:** zones-clear-hang, решение владельца 2026-12-23.

### 1.152. ✅ 2026-12-23 — Очистка зон = полный сброс черновика шапки и списка

**Решение:** «Очистить» обнуляет все непустые поля шапки и весь список проб; правки слов на фото (токены) сохраняются.
**Основание:** префилл при загрузке и авто-применение неотличимы от ручных правок без отдельного跟踪; владелец выбрал полный сброс.
**Цена:** ручные правки шапки и списка тоже уходят при очистке.
**Где:** useZoneDrawing.clear(), zoneClearReset.fieldsToClear.
**Источник:** zones-clear-hang, решение владельца 2026-12-23.

<!-- toc:auto -->

- [⚡ Коротко](#коротко)
- [1. Решения](#1-решения)
  - [1.1–1.34 (сводка)](#11134-сводка)
  - [1.35–1.50 (сводка)](#135150-сводка)
  - [1.51–1.74 (сводка)](#151174-сводка)
  - [1.75. 2026-10-30 — Денормализация сериализаторов для Mobile](#175-2026-10-30-денормализация-сериализаторов-для-mobile)
  - [1.76. 2026-10-30 — Инкрементальный Pull (?updated_since=)](#176-2026-10-30-инкрементальный-pull-updated_since)
  - [1.77. 2026-10-30 — Offline-печать этикеток на Mobile](#177-2026-10-30-offline-печать-этикеток-на-mobile)
  - [1.78. 2026-11-02 — GET /health/ вне /api/v1/, без авторизации](#178-2026-11-02-get-health-вне-apiv1-без-авторизации)
  - [1.79. 2026-11-02 — ?updated_since= только с таймзоной, naive → 400](#179-2026-11-02-updated_since-только-с-таймзоной-naive-400)
  - [1.80. 2026-11-02 — Auto-detect сети: probe /health/ → первый живой](#180-2026-11-02-auto-detect-сети-probe-health-первый-живой)
  - [1.81. 2026-11-02 — ScanWindow: _pickBarcodeInScanWindow + landscape swap](#181-2026-11-02-scanwindow-_pickbarcodeinscanwindow-landscape-swap)
  - [1.82. 2026-11-02 — NetworkStatusProvider (heartbeat /health/ 10 с)](#182-2026-11-02-networkstatusprovider-heartbeat-health-10-с)
  - [1.83. 2026-11-02 — Синхронизация запрещена при офлайне / pendingOffline](#183-2026-11-02-синхронизация-запрещена-при-офлайне-pendingoffline)
  - [1.84. 2026-11-02 — Иконка сети на LoginScreen](#184-2026-11-02-иконка-сети-на-loginscreen)
  - [1.85. 2026-11-02 — Адаптив карточки тары (портрет / ландшафт)](#185-2026-11-02-адаптив-карточки-тары-портрет-ландшафт)
  - [1.86. 2026-11-02 — Форма шапки тары в bottom sheet](#186-2026-11-02-форма-шапки-тары-в-bottom-sheet)
  - [1.87. 2026-11-02 — FillContainerContent на mobile (Dart-порт веба)](#187-2026-11-02-fillcontainercontent-на-mobile-dart-порт-веба)
  - [1.88. 2026-11-02 — Вкладка «Пробы» как в вебе](#188-2026-11-02-вкладка-пробы-как-в-вебе)
  - [1.89. 2026-11-02 — История сканов с Н/З · ТИ · номер](#189-2026-11-02-история-сканов-с-нз-ти-номер)
  - [1.90. 2026-11-02 — Правило: перед git add — git status --short | grep "mobile/lib"](#190-2026-11-02-правило-перед-git-add-git-status---short-grep-mobilelib)
  - [1.91. 2026-11-02 — Не выдавать код следующего захода, пока текущий не закоммичен](#191-2026-11-02-не-выдавать-код-следующего-захода-пока-текущий-не-закоммичен)
  - [1.92. 2026-11-02 — Offline-place через sync_queue (c-7c)](#192-2026-11-02-offline-place-через-sync_queue-c-7c)
  - [1.93. 2026-11-02 — Мобилка = полное двустороннее зеркало сервера](#193-2026-11-02-мобилка-полное-двустороннее-зеркало-сервера)
  - [1.94. 2026-11-02 — Мобилка: офлайн-редактирование серверных проб](#194-2026-11-02-мобилка-офлайн-редактирование-серверных-проб)
  - [1.95. 2026-11-02 — Мобилка: офлайн-редактирование sample_number (офлайн-проб)](#195-2026-11-02-мобилка-офлайн-редактирование-sample_number-офлайн-проб)
  - [1.96. 2026-11-02 — Мобилка: счётчик на кнопке синхронизации](#196-2026-11-02-мобилка-счётчик-на-кнопке-синхронизации)
  - [1.97. 2026-11-02 — Мобилка: автосинхронизация при возврате сети](#197-2026-11-02-мобилка-автосинхронизация-при-возврате-сети)
  - [1.98. 2026-11-02 — Мобилка: инкрементальный Pull с ?updated_since=](#198-2026-11-02-мобилка-инкрементальный-pull-с-updated_since)
  - [1.99. 2026-11-02 — Мобилка: natural sort проб](#199-2026-11-02-мобилка-natural-sort-проб)
  - [1.100. 2026-11-02 — Мобилка: тап на иконке сети → pingNow()](#1100-2026-11-02-мобилка-тап-на-иконке-сети-pingnow)
  - [1.101. 2026-11-03 — Мобилка: офлайн-создание тары (c-2d-2a)](#1101-2026-11-03-мобилка-офлайн-создание-тары-c-2d-2a)
  - [1.102. 2026-11-05 — Мобилка: офлайн-fill-samples / bulk-place на офлайн-тарах (c-2d-2c)](#1102-2026-11-05-мобилка-офлайн-fill-samples-bulk-place-на-офлайн-тарах-c-2d-2c)
  - [1.103. 2026-11-05 — Мобилка: офлайн-редактирование шапки тары (c-8b)](#1103-2026-11-05-мобилка-офлайн-редактирование-шапки-тары-c-8b)
  - [1.104. 2026-11-05 — Мобилка: офлайн-редактирование шапки — фикс классификации ошибок и *_name (c-8b-fix-2)](#1104-2026-11-05-мобилка-офлайн-редактирование-шапки-фикс-классификации-ошибок-и-_name-c-8b-fix-2)
  - [1.143. 2026-11-06 — Мобилка: офлайн-создание справочников и защита от перезаписи (c-8-catalog-create-offline)](#1143-2026-11-06-мобилка-офлайн-создание-справочников-и-защита-от-перезаписи-c-8-catalog-create-offline)
  - [1.105. 2026-11-06 — Мобилка: ручная смена статуса тары в шапке (c-8b-status)](#1105-2026-11-06-мобилка-ручная-смена-статуса-тары-в-шапке-c-8b-status)
  - [1.106. 2026-11-06 — Мобилка: фикс клавиатуры над окном шапки в landscape (c-9-overflow-fix-4)](#1106-2026-11-06-мобилка-фикс-клавиатуры-над-окном-шапки-в-landscape-c-9-overflow-fix-4)
  - [1.107. 2026-11-06 — Контекстные подсказки (c-2.x-smart-input-bundle-1)](#1107-2026-11-06-контекстные-подсказки-c-2x-smart-input-bundle-1)
  - [1.108. 2026-11-06 — Подсказки диапазона: база + auto-dash (c-2.x-smart-input-bundle-2)](#1108-2026-11-06-подсказки-диапазона-база-auto-dash-c-2x-smart-input-bundle-2)
  - [1.109. 2026-11-06 — Статусы тары: DISPOSED + is_disposable](#1109-2026-11-06-статусы-тары-disposed-is_disposable)
  - [1.110. 2026-11-06 — Статусы пробы: убираем CONSUMED, синхронизация с тарой](#1110-2026-11-06-статусы-пробы-убираем-consumed-синхронизация-с-тарой)
  - [1.111. 2026-11-06 — origin_laboratory_id на уровне Container](#1111-2026-11-06-origin_laboratory_id-на-уровне-container)
  - [1.112. 2026-11-06 — ShipmentContainerItem: тары в рейсе (c-2.x-shipments-1)](#1112-2026-11-06-shipmentcontaineritem-тары-в-рейсе-c-2x-shipments-1)
  - [1.113. 2026-11-06 — origin_laboratory: «Откуда» / «Куда» в рейсе (c-2.x-shipments-2-fix)](#1113-2026-11-06-origin_laboratory-откуда-куда-в-рейсе-c-2x-shipments-2-fix)
  - [1.114. 2026-11-06 — Автосоздание организации из Autocomplete (c-2.x-shipments-2-fix-2)](#1114-2026-11-06-автосоздание-организации-из-autocomplete-c-2x-shipments-2-fix-2)
  - [1.115. 2026-11-06 — Перекладывание проб при отправке (решение В)](#1115-2026-11-06-перекладывание-проб-при-отправке-решение-в)
  - [1.116. 2026-11-06 — Возврат от лаборатории: новый объект (вопрос 4 = А)](#1116-2026-11-06-возврат-от-лаборатории-новый-объект-вопрос-4-а)
  - [1.117. 2026-11-06 — Н/З не закрывается автоматически (вопрос 5 = Б)](#1117-2026-11-06-нз-не-закрывается-автоматически-вопрос-5-б)
  - [1.118. 2026-11-06 — Шифрование: legacy_data + sample_number + work_order_number (вопрос 6 = А+А2)](#1118-2026-11-06-шифрование-legacy_data-sample_number-work_order_number-вопрос-6-аа2)
  - [1.119. 2026-11-06 — parent_container_id / parent_sample_id (вопрос 7 = А)](#1119-2026-11-06-parent_container_id-parent_sample_id-вопрос-7-а)
  - [1.120. 2026-11-06 — Кто меняет статусы (вопрос 8)](#1120-2026-11-06-кто-меняет-статусы-вопрос-8)
  - [1.121. 2026-11-06 — Приёмка ↔ отправка, кто ставит RECEIVED (вопрос 9)](#1121-2026-11-06-приёмка-отправка-кто-ставит-received-вопрос-9)
  - [1.122. 2026-11-10 — mark_received проверяет роль, а не is_superuser (ТД-72)](#1122-2026-11-10-mark_received-проверяет-роль-а-не-is_superuser-тд-72)
  - [1.123. 2026-11-10 — Флаг is_encrypted и action encrypt (1.118)](#1123-2026-11-10-флаг-is_encrypted-и-action-encrypt-1118)
  - [1.124. 2026-11-10 — Перекладывание проб (1.115): статус исправлен](#1124-2026-11-10-перекладывание-проб-1115-статус-исправлен)
  - [1.125. 2026-11-10 — Пул (Корзина) для тар и проб](#1125-2026-11-10-пул-корзина-для-тар-и-проб)
  - [1.126. 2026-11-11 — Помощник по сортировке (2.x-sorting)](#1126-2026-11-11-помощник-по-сортировке-2x-sorting)
  - [1.127. 2026-11-20 — Единый резолвер OCR и память исправлений](#1127-2026-11-20-единый-резолвер-ocr-и-память-исправлений)
  - [1.128. 2026-11-20 — Автономная работа ИИ-агента (схема А+Б)](#1128-2026-11-20-автономная-работа-ии-агента-схема-аб)
  - [1.129. 2026-11-20 — Codespaces на рабочем ПК недоступен; исполнитель — GitHub Actions](#1129-2026-11-20-codespaces-на-рабочем-пк-недоступен-исполнитель-github-actions)
  - [1.130. 2026-11-24 — Переформулировка 1.93: мобилка покрывает полевые операции](#1130-2026-11-24-переформулировка-193-мобилка-покрывает-полевые-операции)
  - [1.131. 2026-11-24 — Prune справочников при полном Pull](#1131-2026-11-24-prune-справочников-при-полном-pull)
  - [1.132. 2026-11-24 — Мобильный бэклог 3.x-mobile-gap](#1132-2026-11-24-мобильный-бэклог-3x-mobile-gap)
  - [1.133. 2026-11-25 — Счётная вместимость без веса (топология)](#1133-2026-11-25-счётная-вместимость-без-веса-топология)
  - [1.134. 2026-11-25 — Зоны напольного хранения и ряды](#1134-2026-11-25-зоны-напольного-хранения-и-ряды)
- [Зоны (напольное хранение), 2026-11-27](#зоны-напольное-хранение-2026-11-27)
- [Визуализация зон (zones-stack-ui), 2026-11-27](#визуализация-зон-zones-stack-ui-2026-11-27)
- [Интерактив зон и статусы проб на полу, 2026-12-02](#интерактив-зон-и-статусы-проб-на-полу-2026-12-02)
- [OCR из топологии, 2026-12-02](#ocr-из-топологии-2026-12-02)
- [Мобилка: тара из ячейки, 2026-12-02](#мобилка-тара-из-ячейки-2026-12-02)
- [topology-locate: обводка, 2026-12-02](#topology-locate-обводка-2026-12-02)
- [zones-mobile: дерево и схемы, 2026-12-02](#zones-mobile-дерево-и-схемы-2026-12-02)
- [Мобилка: дерево топологии, 2026-12-02](#мобилка-дерево-топологии-2026-12-02)
- [Числовой порядок топологии, 2026-12-03](#числовой-порядок-топологии-2026-12-03)
- [Создание зон в веб-топологии, 2026-12-03](#создание-зон-в-веб-топологии-2026-12-03)
- [Батч-запросы топологии, 2026-12-03](#батч-запросы-топологии-2026-12-03)
- [Гравитация стопки, 2026-12-03](#гравитация-стопки-2026-12-03)
- [Карточка места и хранение, 2026-12-04](#карточка-места-и-хранение-2026-12-04)
- [Язык интерфейса, 2026-12-04](#язык-интерфейса-2026-12-04)
- [Дерево зон: правки и удаление, 2026-12-04](#дерево-зон-правки-и-удаление-2026-12-04)
- [Помощник размещения и зоны, 2026-12-04](#помощник-размещения-и-зоны-2026-12-04)
- [Паритет платформ web и mobile, 2026-12-04](#паритет-платформ-web-и-mobile-2026-12-04)
- [Единообразие интерфейсов web и mobile, 2026-12-04](#единообразие-интерфейсов-web-и-mobile-2026-12-04)
- [Единый канон карточки проекта, 2026-12-04](#единый-канон-карточки-проекта-2026-12-04)
- [2026-12-10 — Архитектура OCR: канонизатор/анализатор](#2026-12-10-архитектура-ocr-канонизаторанализатор)
  - [1.135. 2026-12-17 — Доверенные авто-фиксы канонизатора](#1135-2026-12-17-доверенные-авто-фиксы-канонизатора)
  - [1.136. 2026-12-17 — Единый канон отображения фото и списка](#1136-2026-12-17-единый-канон-отображения-фото-и-списка)
  - [1.137. 2026-12-17 — Hydrated-персист правок слов](#1137-2026-12-17-hydrated-персист-правок-слов)
  - [1.138. 2026-12-17 — Префилл списка от edited words и порядок по канону](#1138-2026-12-17-префилл-списка-от-edited-words-и-порядок-по-канону)
  - [1.139. 2026-12-17 — Персист подтверждений правок](#1139-2026-12-17-персист-подтверждений-правок)
  - [1.140. 2026-12-17 — Свёрнутая панель правок со счётчиками](#1140-2026-12-17-свёрнутая-панель-правок-со-счётчиками)
  - [1.141. 2026-12-17 — Подтверждения ручных правок отменяются (решение, реализация в очереди)](#1141-2026-12-17-подтверждения-ручных-правок-отменяются-решение-реализация-в-очереди)
  - [1.142. 2026-12-17 — Откат confirm-autofix-bulk по §10](#1142-2026-12-17-откат-confirm-autofix-bulk-по-10)
- [2. Что не делаем и почему](#2-что-не-делаем-и-почему)
- [3. Глоссарий](#3-глоссарий)
  - [Данные](#данные)
  - [Процесс](#процесс)
  - [Инфраструктура](#инфраструктура)
  - [UI](#ui)
- [4. Что НЕ значат эти термины](#4-что-не-значат-эти-термины)

### 1.153. ✅ 2026-12-24 — «Ожидает размещения»: тара и пробы, каскад
- **Решение:** новый статус AWAITING_PLACEMENT у Container и Sample; статус тары определяет статус всех её проб (единая логика проекта).
- **Почему:** пробы физически в таре; размещение тары = размещение проб.
- **Где:** пачка status-cascade (миграция + DATABASE/API).

### 1.154. ✅ 2026-12-24 — Термин «Организация» вместо «Лаборатория»
- **Решение:** Laboratory→Organization (модель/таблица/UI), без типа пока.
- **Почему:** корректнее, без привязки к лаборатории.
- **Где:** пачка orgs-rework.

### 1.155. ✅ 2026-12-24 — sort_order = ручная приоритетность, бизнес-логики нет
- **Решение:** убрать sort_order в research-types-rework/sites-rework; fallback ordering по code/name.
- **Почему:** факт grep — только admin.list_display/ordering и Meta.ordering; логики не несёт.
- **Где:** rework-пачки.

### 1.156. ✅ 2026-12-24 — Вместимость поддона в тарах, по типу тары
- **Решение:** справочник типов поддонов; вместимость в ТАРАХ, зависит от типа тары.
- **Где:** пачка pallet-types.

### 1.159. ✅ 2026-12-24 — Docs-хвост выдаётся сразу после закрытия пачки
- **Решение:** после зелёного гейта и «норм» → closing-блок → по выводу закрытия сразу выдаётся docs-хвост, без отдельной команды «го».
- **Почему:** лишний раунд ожидания не несёт сигнала, владелец устал переключаться.
- **Цена:** хвост пишется на свежей памяти — риск упустить факт ниже, чем при отложенном написании.
- **Где:** ритм сообщений после closing-блока; docs-пачки по-прежнему отдельной веткой (§8).
- **Статус:** принято владельцем 2026-12-24 (docs-хвост без отдельной команды «го»).

### 1.158. ✅ 2026-12-24 — Web-only пачки закрываем без полного backend-прогона
- **Решение:** если пачка не трогает backend-файлы, полный pytest не гоняем; в хронике указываем последний зелёный прогон.
- **Почему:** прогон 1258 тестов ~5 мин, а backend не менялся — ожидание не даёт сигнала.
- **Цена:** отклонение от буквы §16.3; риск — неявная зависимость web-теста от backend (маловероятно).
- **Где:** closing-блоки web-пачек; хроника PROGRESS.
- **Статус:** принято владельцем 2026-12-24.

### 1.157. 🟡 2026-12-24 — Знаки выбранных проб: галочка/тире/зачёркивание/точка
- **Решение:** детекция цветных штрихов у строки (CV по цвету/геометрии)→авто-статус «выбрана»; требует обсуждения, жду ещё фото.
- **Пример:** 02-БЕРЕЗ0007, красные тире у BRS7306069/070.
- **Где:** пачка sample-mark-ocr.
