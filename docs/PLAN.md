# PLAN.md — что делаем и что дальше

> **Обновлено:** 2026-12-18 · **Блоков:** 9

> Роадмап, ветки, техдолг, бэклог.
> Сюда идут все идеи «на будущее» — см. `RULES.md` §11.


---

## Стратегия

> Канон — [PROJECT.md](PROJECT.md) («Стратегия разработки»). Здесь не дублируется; очередь работ ниже.

---

<!-- b:tldr -->
## ⚡ Коротко

- **Сейчас:** cell-manual закрыт (мерж e3d9cb2); активна print-batch-topology; orgs-rework остаток П4 (после планшетной проверки). Продуктовая очередь: sites-rework → pallet-types → status-cascade → print-batch-topology → sample-mark-ocr → docs-debt.
- **Техдолг:** 42 открыт · 23 закрыт · 4 дубля (всего 70). Высокий: ТД-81 (web tsc MUI 9), ТД-79 (python_exe).
- **Порог файлов:** OcrReviewPage 745, ImageWithBboxes 832 против 500 (ТД-93).
- **Отложено:** LIMS, IGSN, 3D-двойник, AGV.
- **Стратегия:** канон в [PROJECT.md](PROJECT.md), здесь не дублируется.

<!-- b:active -->
## Ближайший план

**План серии 2.x-lab-portal:**

| # | Заход | Что делает | Статус |
|---|---|---|---|
| 1 | backend | `UserProfile.laboratory`, `lab_worker`, `mark-received`, `current_holder` | ✅ |
| 2 | web: фильтр | `?my_lab=true`, вкладки «Все/Исх/Вх», кнопка «Принять», `current_holder` | ✅ |
| 3 | web: sidebar | `Sidebar` по роли, `create-return` action, «Вернуть остатки» | ✅ |


**Активная серия:** `feature/3.x-migration` (OCR, активна с 2026-11-13).
**Ветка:** `feature/3.x-migration`.
Серия `2f` — **закрыта полностью**.

**План серии 3.x-migration (OCR, активна):**

| # | Заход | Что делает | Статус |
|---|---|---|---|
| c-3.x-migration-1/2 | Mobile: Tesseract→сервер | Удалён локальный OCR, `scanner_screen` без OCR-ссылок | ✅ |
| c-3.x-migration-3 | Серверный OCR | Модели `OcrBatch`/`OcrTask`, `POST /api/v1/ocr/recognize/`, `ocr_runner.py` (EasyOCR на python312), warmup, smoke, 14 тестов | ✅ |
| c-3.x-migration-5a | Approve API | `POST /api/v1/ocr/tasks/{id}/approve/`, 4 эндпоинта, 8 тестов | ✅ |
| c-3.x-migration-5b | Web: экран проверки | `OcrReviewPage.tsx`, bbox-overlay, approve, 6 тестов | ✅ |
| c-3.x-migration-5c | Web: список батчей + sidebar + справочники | `OcrBatchesPage.tsx`, `OcrBatchDetailPage.tsx`, sidebar «Оцифровка», `SmartAutocomplete` в форме | ✅ |
| c-3.x-migration-5d | Web: `Н/З (входящий)` подсказки | `/storage/suggestions/` + `work_orders_incoming`, +2 backend-теста | ✅ |
| c-3.x-migration-5e | Backend: `zones` + mapping | `OcrTask.zones`, `POST /zones/`, `mapping.py`, `extracted`, +14 тестов | ✅ |
| c-3.x-migration-5f | Web: `extracted` + подсветка + диапазоны | `api/ocr.ts` (типы), `OcrReviewPage.tsx` v10, `RangeEditDialog`, группировка по скважинам | ✅ |
| c-3.x-migration-6a | Mobile: экран «Оцифровка» | камера / галерея / QR ячейки / `POST /recognize/` | ✅ |
| c-3.x-migration-6a-fix5 | Extraction+Web prefill | fuzzy match `Site`/`ResearchType`/`ContainerType` в тексте; web prefill + `parseSampleInput` fallback + bbox↔field для `words[]` | ⬜ |
| c-3.x-migration-6i | OCR preprocess на сервере | EXIF rotate + resize + grayscale + autocontrast + unsharp в `ocr_runner.py` | ✅ |
| c-3.x-migration-6f-1 | Backend: approve с batch.cell_id + приоритеты; миграция 0003; 10 тестов; device-check пройден | ✅ |
| c-3.x-migration-6e-1 | Mobile: batch OCR (список фото → один батч), 6a-fix2 (label ячейки из API); Backend: поддержка cell_id/batch_id в recognize | ✅ |
| c-3.x-migration-6e-a1 | Mobile: экран сессии OCR (`OcrSession` + провайдер, `OcrSessionScreen`, `OcrCellScreen`), фиксы notify/inset/context.mounted; 13 тестов | ✅ |
| c-3.x-migration-6e-a2 | Mobile: заменить вход «Оцифровка» на сессионный экран + перенос функционала batch-экрана | ✅ |
| c-3.x-migration-6e-a3 | Mobile: отправка сессии (recognize-sendBatch-clear), прогресс Фото N/M, Provider<OcrService>; web: SENT + stay-after-approve | ✅ |
| c-3.x-migration-6f-2 | Web: `OcrBatchReviewPage` | `/ocr/batches/:id/review` → `?batch=N&index=K`, стрелки + счётчик. `OcrBatchDetailPage`: delete task + фильтр. | ⬜ |
| c-3.x-migration-6e-2 | Mobile: разметка зон (drag, zoom/pan жестами, легенда-чипы, авторазграничение с зазором) | ✅ |
| c-3.x-migration-6e-2-site | Backend+Mobile: тип зоны Участок + _pick_scalar (токен формата из зоны) | ✅ |
| c-3.x-migration-6e-2-site-fix2 | Backend: T→1 сразу после валидного префикса; container_number подтверждён device-check | ✅ |
| c-3.x-migration-6e-2-web | Web: зоны, легенда, Тара, аудит проб, мини-зоны, готовность, вкладки, deep-link | ✅ |
| c-3.x-migration-6e-2-web-fix5 | Web: номер тары vs фото, аномалии внутри скважины, рефактор страницы 496 строк | ✅ |
| c-3.x-migration-6e-2-web-fix6 | Web: обратный аудит «нет на фото», дубли проб как блокер | ✅ |
| c-3.x-migration-6e-2-web-fix7 | Web: вкладки Шапка/Пробы, подсказки под полями, компактный статус | ✅ |
| c-3.x-migration-6e-2-web-fix8 | Web: deep-link ?open → карточка тары, иконка, голубая рамка активной пробы | ✅ |
| c-3.x-migration-6e-2-web-2 | Web: инлайн-правка OCR-токена, вердикт по фото, подтверждение расхождений | ✅ |
| c-3.x-migration-6e-2-web-4 | Web: зум фото (колесо/слайдер/1:1), панорама мышью и стрелками, яркость/контраст | ✅ |
| c-3.x-migration-6e-2-web-5 | Web: рисование зон, авто-зоны по меткам и справочникам, тип тары из «Ящ.1», POST /zones/ | ✅ |
| c-3.x-migration-6e-2-web-6 | Web: подсказки OCR-ошибок, чипы аномалий, префикс по справочнику, сверка количества, один активный бокс | ✅ |
| c-3.x-migration-6e-3-web | Web: сессия оцифровки (каскадный выбор ячейки, записи с фото, очередь с прогрессом и SENT) | ✅ |
| c-3.x-migration-6e-3-backend | Backend+Web+Mobile: имя пакета (авто и вручную), inline-переименование, пользователь в списке, SENT-гард, zones пересчёт extracted | ✅ |
| c-3.x-migration-6e-2-web-7-web | Web: Н/З и OCR-двойники не считаются пробами, аудит учитывает зоны sample | ✅ |
| c-3.x-migration-6e-4-resolve | Backend: единый резолвер зон (канонизатор + поиск по справочникам БД), клиенты только отображают | ✅ |
| c-3.x-migration-6e-5-ocr-memory | Backend: память исправлений OCR — модель, обучение в approve, чтение в резолвере | ✅ |
| c-3.x-migration-agent-infra-1 | CI реально прогоняет тесты: убраны job-условия, пути тестов, env из .env.example, Python 3.14 / Node 24 / Flutter 3.47.6, DejaVu из пакета | ✅ |
| c-3.x-migration-agent-infra-2 | scripts/agent/run.sh — единые команды входа, AGENT_SUMMARY для парсинга агентом | ✅ |
| c-3.x-migration-agent-infra-3 | job Report: отчёт прогона agent/reports/LATEST.md, коммит с [skip ci] | ✅ |
| c-3.x-migration-6e-4-resolve-1 | canon.py — канонизатор токена: регистр, гомоглифы кир→лат, снап префикса Левенштейн≤1, OCR-замены цифр; 11 тестов | ✅ |
| c-3.x-migration-6e-4-resolve-2 | resolve.py — резолвер значений зон по справочникам, вердикты resolved/needs_input, 6 тестов | ✅ |
| c-3.x-migration-6e-4-resolve-3 | zone_verdicts (resolved/needs_input) в ответах recognize и POST /zones/, extracted в zones, API.md; 4 теста | ✅ |
| c-3.x-migration-6e-4-resolve-4a-1 | персист zone_verdicts в raw_ocr_data (3 точки) — источник для web/mobile; 5 тестов | ✅ |
| c-3.x-migration-6e-4-resolve-4a-2 | web: util ocrVerdicts + чип уточните в ContainerHeaderFields (проп verdicts опционален); 4 теста | ✅ |
| c-3.x-migration-6e-4-resolve-4a-3 | прокидка zone_verdicts из raw_ocr_data в ContainerHeaderFields (parseVerdicts + проп verdicts); чип виден оператору; +3 теста | ✅ |
| c-3.x-migration-6e-4-resolve-4b | mobile: парсер zone_verdicts, счётчик needsAttention, SnackBar требует уточнения; +2 теста | ✅ |
| c-3.x-migration-6e-5-ocr-memory-1 | Модель OcrMemoryEntry + миграция 0005, уникальность (zone_type, raw_token); 4 теста | ✅ |
| c-3.x-migration-6e-5-ocr-memory-2 | Обучение из approve: канон сырого токена → подтверждённый код; точные совпадения, тара и даты не учим (1.127); 5 тестов | ✅ |
| c-3.x-migration-6e-5-ocr-memory-3 | Чтение в резолвере: справочник не решил → пара из памяти, reason «из памяти исправлений», hit_count; 4 теста | ✅ |
| c-3.x-migration-6e-5-ocr-memory-3b | Seam-фиксы: ключ work_order_coded вместо work_order_outgoing, order_number вместо number; +2 теста | ✅ |
| c-3.x-migration-agent-infra | Инфраструктура агента: CI-исполнитель, run.sh, отчёт файлом; дома локальный CLI (1.128), на работе Actions (1.129) | ✅ |
| c-3.x-migration-6e-2-dup | Backend+Web: проверка дублей тары и проб перед approve | ⬜ |
| c-3.x-migration-6k | OCR без ячейки → тара PENDING_PLACEMENT (backend+mobile) | ⬜ |
| c-3.x-migration-6e-4 | Mobile: оценка качества фото при съёмке (резкость, яркость, разрешение) + подсказки | ⬜ |
| c-3.x-migration-6f-3 | Web: интерактивные bbox | 4 цвета (серая/синяя/жёлтая/зелёная), тап ↔ список, scroll-to-field. | ⬜ |
| c-3.x-migration-6e-3 | Mobile: SyncQueue для OCR | офлайн-накопление → отправка при возврате сети. | ⬜ |
| c-3.x-migration-6e | Mobile: группировка фото по ячейкам | свёрнутый список `OcrBatch`, чекбоксы проб | ⬜ |
| c-3.x-migration-6f | Mobile: прогресс между фото | SyncQueue для OCR (офлайн + отложенная отправка) | ⬜ |
| c-3.x-migration-6g | Детекция галочек в чекбоксах | OpenCV template matching (☑ / ☐) | ⬜ |
| c-3.x-migration-6h | Web: подсветка «подозрительных» слов | low-confidence bbox → клик → scroll to field | ⬜ |
| c-3.x-migration-7 | Mobile: SyncQueue для зон | офлайн-разметка → отправка при возврате сети | ⬜ |
| c-3.x-migration-8 | Web: fallback без зон (regex) | если зон нет — эвристика по тексту (TST\d+, T-\d+, TAA-A\d+) | ⬜ |

**План серии 3.x-offline:**

| # | Заход | Что делает | Статус |
|---|---|---|---|
| c-1 | SQLite | Таблицы `containers`, `samples`, DAO | ✅ |
| c-2 | SyncService (Pull) | Постраничная синхронизация | ✅ |
| c-3 | SyncQueue (Push) | Очередь, отправка | ✅ |
| c-4 | UI офлайн-режима | `SyncProvider`, `SyncScreen` | ✅ |
| c-4.5 | Deferred Offline Login | QR с base64-JSON | ✅ |
| c-4.6 | USB-режим | `adb reverse`, SQLite v4 | ✅ |
| c-6a-pre | Pre-existing fix | `log_audit(old_value)`, stale-тесты | ✅ |
| c-6a | Health + денормализация | `GET /health/`, `*_name` поля | ✅ |
| c-6b | Инкр. Pull (backend) | `?updated_since=` | ✅ |
| c-6c | Auto-detect сети | `NetworkProbe`, `AppConfig.resolve` | ✅ |
| c-6d-fix | ScanWindow | 220×220 | ✅ |
| c-6d-fix-3 | Landscape-fix | swap effectiveSize | ✅ |
| c-6g | `NetworkStatusProvider` | heartbeat 10 с + `NetworkBadge` | ✅ |
| c-6g-tap-ping | Тап на иконке → `pingNow()` | быстрый реконект | ✅ |
| c-6h | Блок синхронизации | disabled при офлайне | ✅ |
| c-6g-login | Иконка на Login | `NetworkBadge` | ✅ |
| c-7a | Карточка тары | 3 вкладки + адаптив | ✅ |
| c-7b | Форма шапки | `ContainerEditForm` | ✅ |
| c-7f | FillContainerContent | диапазоны, skip/selected | ✅ |
| c-7g | Вкладка «Пробы» | поиск, bulk, `SampleEditDialog` | ✅ |
| c-7h | История сканов | `Н/З · ТИ · номер` | ✅ |
| c-7d | PDF предпросмотр (online) | `ApiClient.download` + `open_filex` | ✅ |
| c-7f-1 | Offline-PDF: подготовка | ассеты, `LabelData` | ✅ |
| c-7f-2 | Offline-PDF: рендер | `pw.Text`, `pw.BarcodeWidget` | ✅ |
| c-7c | Разместить / Местоположение | `PlaceContainerDialog`, offline через `sync_queue` | ✅ |
| c-7-offline-catalog | Кэш справочников | SQLite v5, `CatalogDao` | ✅ |
| c-7e-1 | Fix `SampleService` офлайн | пустой кэш не ошибка | ✅ |
| c-7e-2 | Кэш истории тары | SQLite v6, `ContainerHistoryDao` | ✅ |
| c-7e-3 | Pre-fetch истории в Pull | `SyncService.pullAll` | ✅ |
| c-9-drawer | Drawer (гамбургер) | разделы как в вебе | ✅ |
| c-9-container-list | Реестр тары | фильтры, пагинация, офлайн-кэш | ✅ |
| c-9-container-list-order | Порядок в карточке | Н/З · ТИ крупно, Тип · номер | ✅ |
| c-9-overflow-fix | Overflow в реестре | `isExpanded`, `Wrap`, адаптив | ✅ |
| c-9-overflow-fix-2 | Overflow в bulk-статусе | `isExpanded`, отдельная строка | ✅ |
| c-9-container-create | Создание тары | `CreateContainersDialog`, `bulk-create` | ✅ |
| c-9-container-list-actions | Кнопка по статусу | Заполнить / Разместить / Местоположение | ✅ |
| c-9-fill-offline-2a | Офлайн-пробы | `fillSamples` offline, `PENDING_PLACEMENT` | ✅ |
| c-9-fill-offline-2a-fix | Номер + статус | `updateNumberLocal`, `updateStatusLocal` | ✅ |
| c-9-fill-offline-2b | Иконка несинхронизированных | SQLite v7 `pending_sync`, `cloud_off` | ✅ |
| c-9-fill-offline-2c-1 | Инфраструктура edit | `SyncQueueDao.updatePayload`, `_rebuildFillPayload` | ✅ |
| c-9-fill-offline-2c-2 | `SampleEditDialog` офлайн | read-only номер/справочники | ✅ |
| c-9-fill-offline-2c-3 | Офлайн серверных проб | `update`/`dispose`/`restore`/`delete` через `sync_queue` | ✅ |
| c-9-fill-offline-2c-3-fix-1 | Кэш при pending | `fetchByContainerId` отдаёт кэш | ✅ |
| c-9-fill-offline-2c-3-fix-2 | `_pending_sync` после Push | `onSuccess` в `SyncPusher`, `PushResult` | ✅ |
| c-9-fill-offline-2c-3-fix-3a | Reconcile при Pull | сброс флагов без записи в queue | ✅ |
| c-9-fill-offline-2c-3-fix-3b | Счётчик и SnackBar | `refresh()` после офлайн-операций | ✅ |
| c-9-fill-offline-2c-4 | Edit `sample_number` офлайн | `parseSampleInput` + пересборка | ✅ |
| c-9-auto-sync | Автосинхронизация | Push + Pull при возврате сети, SnackBar | ✅ |
| c-9-natural-sort | Natural sort | `TST6701 < TST6710` | ✅ |
| c-6b-updated-since-pull | `?updated_since=` в Pull | `_lastPullSince`, `PullStats` = изменённые | ✅ |
| c-8-catalog-create | Создание справочников офлайн | UI + `CatalogService.create` | ✅ |
| c-2d-2a | Офлайн-создание тары | SQLite v8 (`local_ref`), negative ID + `sync_queue`, маппинг ID после `bulk-create` | ✅ |
| c-2d-2a-fix-3 | Fix локального формата тары | `Container.fromJson` fallback на `*_id`, серверный формат JSON, история для negative-ID | ✅ |
| c-2d-2b | Офлайн-создание тары (UI) | Покрыто в `c-2d-2a` | ✅ |
| c-2d-2c | Офлайн-`fill-samples` / `bulk-place` на офлайн-тарах | `localRef` в queue, `remapEndpoint`, `processedIds` в `SyncPusher` | ✅ |
| c-2d-2c-fix-1 | Локальное размещение в UI | `updateLocationLocal` (`ACTIVE`, адрес) при offline | ✅ |
| c-2d-2c-fix-2 | Полный путь локации | `NamedCatalog.fullAddress`, `PlaceContainerDialog` → `fullAddress ?? label` | ✅ |
| c-8b | Офлайн-редактирование шапки тары | `ContainerService.update` → `sync_queue` PATCH + `updateFieldsLocal` | ✅ |
| c-8b-fix-1 | UI шапки тары | `useSafeArea`, sticky «Сохранить» вне `ListView` | ✅ |
| c-8b-fix-2 | Офлайн-редактирование (фикс) | `update` ловит все не-4xx → `sync_queue`; payload с `*_name`; лейблы без «черновик» | ✅ |
| c-8b-fix-3 | ТД-66: `ContainerEditForm` при `_catalogsError` | Dropdown'ы disabled, текстовые поля сохраняются | ✅ |
| c-8b-fix-4 | Окно редактирования шапки выше | `(screen − insets) × 0.95`, без Padding+SizedBox | ✅ |
| c-8b-status | Ручная смена статуса тары | Dropdown в `ContainerEditForm` (5 значений), офлайн через `sync_queue` | ✅ |
| c-2f-comment-web | Веб: комментарий тары | `ContainerDetailDialog` (шапка) + `ContainersPage` (колонка) | ✅ |
| c-8-catalog-create-offline | Офлайн-создание справочников | `CatalogService.create` → `sync_queue` + local→server маппинг | ✅ |
| c-9-overflow-fix-4 | Landscape: клавиатура над окном шапки | `Padding` + `(H - insets) * 0.95` | ✅ |
| c-8d | Mobile: Размещение тары | ✅ (закрыто в `c-7c`) | ✅ |
| c-5 | Файловая синхронизация | Sneakernet через флешку | ⏸ отложено |

**Снятые с плана после аудита (2026-11-10):**
- **`c-8a`** — все PATCH-эндпоинты есть на бэке.
- **`c-8c`** — `SampleService.update/dispose/restore/deleteSample` с `sync_queue` в `c-9-fill-offline-2c-3`.
- **`c-8d`** — `bulkPlace` с `sync_queue` в `c-7c`.
- **`c-8e`** — Auto-sync USB: `NetworkStatusProvider` реагирует на `isOnline: false → true`.

**Сборка на рабочем ПК:** `work-pc-setup/setup.ps1` (обязателен после `git reset --hard`), `export FLUTTER_STORAGE_BASE_URL=https://storage.flutter-io.cn`, `flutter run --android-skip-build-dependency-validation`, `adb reverse` вручную.

**Стек mobile:** Flutter 3.47 + Dart 3.13 + Dio 5 + Provider 6 + sqflite + mobile_scanner 7.4.2.

---


**Аудит синхронизации фото и списка (2026-12-21) — пачки серии:**

<a id="p-single-canon"></a>
- [x] fix/3.x-ocr-single-canon — счётчики терпят двойников OCR (ac2ed87, мерж 2e446b8).
  - **Зачем:** honestCounts сидел на слабом canonNumber и врал отдельно от списка.
  - **Готово когда:** счётчики совпадают со списком, тесты на двойники зелёные — выполнено; полная консолидация канонов отклонена (1.145).
  - **Зависит от:** —
<a id="p-rawinput-source"></a>
- [x] fix/3.x-ocr-rawinput-source — единая фабрика сырых (makeRawRows → makeRawRange), дедуп по канону, список ≤ фото (78549ca, мерж 9f7f8ff); id из одной фабрики: авто-сырые детерминированы намеренно, ручные — newRangeId.
  - **Зачем:** rawInput пишется из трёх мест (samplePerRow:44, useZoneDrawing:378, fixHint:189); дедуп useZoneDrawing:402 по строгому равенству; разные схемы id.
  - **Подтверждено 2026-12-21:** бэкендовый ex.samples добавляет разобранную строку поверх сырой — до правки список 31 при фото 30 и «нет на фото: 1».
  - **Готово когда:** rawInput рождается в одном месте, дедуп по канону, id единой схемы, список не превышает фото.
  - **Зависит от:** — (single-canon закрыт)
<a id="p-prefill-order"></a>
- [x] fix/3.x-ocr-prefill-order — один зонный префилл (buildListPrefill), хук только шапка; правки не затираются (6860024, мерж 8159cec).
  - **Зачем:** два префилла с разными наборами префиксов; анализатор без зон даёт пустой список; ранний return не ставит prefilled (И-9).
  - **Готово когда:** один источник префилла, один набор validPrefixes, правки не затираются.
  - **Зависит от:** —


<a id="p-prefix-align"></a>
- [x] fix/3.x-ocr-prefix-align — голова по длине префикса + свёртка двойника на границе (85313a3, мерж 8462792).
  - **Зачем:** alignPrefix:52 требует равенства длин жадной головы и префикса; для PRSO6501077 голова PRSO (4) против PNS (3) — не срабатывает никогда. Плюс вызывается после CONFUSION.
  - **Готово когда:** выполнено — PRSO6501077 → PNS06501077 без ручной правки; порог оставлен ≤2 с единственным кандидатом (отступление от плана, см. PROGRESS); консенсус зелёный; +4 теста.
  - **Зависит от:** —

<!-- b:next -->
## Следующие серии (план)

| # | Серия | Что делает | Заходов |
| 0 | `feature/2.x-lifecycle` | Статусы Container/Sample: DISPOSED, is_disposable, parent_*, шифрование | 5 — ✅ закрыта |
| 0 | `feature/2.x-lifecycle-4` | Шифрование и перекладывание проб | 2 — ✅ закрыта |
| 0 | `feature/2.x-pool` | Пул (буфер) для тар/проб: собрать в пул, потом переместить/выбрать | 4–6 |
| 0 | `feature/2.x-shipments` | Отправка (OUTBOUND): модель тар в рейсе, UI, автогенерация номера | 5 — ✅ закрыта |
| 0 | `feature/2.x-smart-input` | Контекстные подсказки (Н/З, ТИ, диапазон) | 3–4 — ✅ закрыта |
|---|---|---|---|
| 1 | `feature/2.x-lab-portal` | Портал лабораторий | 5–7 |
| 2 | `feature/2.x-lifecycle` | Пересмотр статусов Container и Sample | 5–7 |
| 3 | `feature/2.x-sorting` | Помощник сортировки | 3–4 |
| 4 | `feature/3.x-migration` | Миграция старых этикеток (OCR) | 4–5 — 🟡 активна |
| 5 | `feature/3.x-lims` | Прямая интеграция с ЛИМС (Уровень 3) | 5–7 |
| 6 | `feature/3.x-deploy` | Сборка web + backend в installer | 3–5 |
| 7 | `feature/2.x-rbac` | Роли и права | 5–7 |

---

<!-- b:discuss -->
## Требует обсуждения (серия `2.x-lifecycle`)

**1. Статусы тары:** ✅ решение 1.109. `PENDING_FILLING` / `PENDING_PLACEMENT` / `ACTIVE` / `IN_TRANSIT` / `ISSUED`.

**2. Статусы пробы:** ✅ решение 1.110. `IN_STORAGE`, `IN_TRANSIT`, `CONSUMED`, `DISPOSED`, `PENDING_PLACEMENT`, `SELECTED`.

**3. Отправка в лабораторию:** тара едет с пробами или пробы перекладываются? ✅ решение 1.115 (перекладывание).

**4. Возврат:** ✅ решение 1.116. новый объект или обновление старого?

**5. Наряд-заказ:** ✅ решение 1.117. что с Н/З после отправки всех проб?

**6. Шифрование номеров:** ✅ решение 1.118. `legacy_data` / отдельно?

**7. Преемственность:** ✅ решение 1.119. `parent_container_id`?

**8. Кто меняет статусы?** ✅ решение 1.120.

**9. Приёмка ↔ отправка:** ✅ решение 1.121. кто ставит `RECEIVED`?

**10. Происхождение пробы:** ✅ решение 1.111. хранить ли `origin_laboratory_id` (на уровне `Container` или `Sample`)? Для шифрованных — по префиксу, для нешифрованных — сейчас теряется.

**12. Шифрование (1.118):** бэкенд готов (,  action). Ждем решения по UI и бизнес-логике. Источник: серия .

**11. Пул (буфер) для тар/проб:** что это — UI-буфер (localStorage) или persisted (БД)? Что можно класть (тары, пробы, и то и другое)? Как использовать (перемещение, выборка, bulk-операции)? Отдельная страница или drawer? Источник: обсуждение 2026-11-06 в `2.x-lifecycle`.

---


**Серия «универсальная система ошибок OCR» (2026-12-21).** Источник: аудит цепи обнаружение → исправление → память → недопущение, решение 1.146.
| # | Пачка | Что даёт | Риск |
|---|---|---|---|
| 1 ✅ | prefix-align | выравнивание головы по словарю префиксов; лечит PRS→PNS без обучения | закрыто 8462792 |
| 2 ✅ | rule-key | ключ правила включает resolved_value; конфликтующие пары не сливаются | закрыто ca6d8f8 |
| 3 ✅ | learned-ui | экран правил: список со счётчиками, откат без миграции; бан отложен (rule-types ретайрнут, 1.147) | закрыто 0a09eb3 |
| 4 ❌ | rule-types | ретайрнут (1.147): префикс покрыт prefix-align, символ — char-rules; токен/шаблон без дефекта | возврат при реальном дефекте |
| 5 ✅ | apply-order | выученное правило старше статической таблицы двойников в хвосте; голова — словарь, шапка — память | закрыто b1708d2 |
Порядок нарочно: защита памяти (2-3) до расширения обучения. Расширение (4) ретайрнуто как малоценное (1.147); apply-order (5) закрыт на существующих источниках (1.148).

<!-- b:features -->
## Запланированные фичи

- [ ] **PostGIS** для координат скважин.
- [ ] **Карта склада** в mobile.
- [ ] **Экспорт отчётов** в Excel/CSV/PDF.
- [x] **Офлайн-режим mobile** — `c-1`..`c-9-auto-sync`.
- [x] **PDF предпросмотр mobile** — `c-7d`, `c-7f-1`, `c-7f-2`.
- [x] **Разместить в mobile** — `c-7c`.
- [x] **Кэш справочников в mobile** — `c-7-offline-catalog`.
- [x] **Кэш истории тары в mobile** — `c-7e-2`, `c-7e-3`.
- [x] **Реестр тары в mobile** — `c-9-container-list` + `c-9-container-list-actions`.
- [x] **Создание тары в mobile (онлайн)** — `c-9-container-create`.
- [x] **Офлайн-редактирование проб** — `c-9-fill-offline-2c-1..2c-4`.
- [x] **Автосинхронизация** — `c-9-auto-sync`.
- [x] **Natural sort проб** — `c-9-natural-sort`.
- [x] **Инкрементальный Pull** — `c-6b-updated-since-pull`.
- [x] **Тап-пинг сети** — `c-6g-tap-ping`.
- [x] **Создание справочников офлайн** — `c-8-catalog-create`.
- [x] **Офлайн-создание тары** — `c-2d-2a` + `c-2d-2a-fix-3`.
- [x] **Офлайн-`fill-samples` / `bulk-place` на офлайн-тарах** — `c-2d-2c` + fixes.
- [x] **Офлайн-редактирование шапки тары** — `c-8b` + `c-8b-fix-1` + `c-8b-fix-2` + `c-8b-fix-3`.
- [x] **Веб: комментарий в карточке и реестре тары** — `c-2f-comment-web`.
- [x] **Офлайн-создание справочников через `sync_queue`** — `c-8-catalog-create-offline` (реализовано, проверено устройством 2026-11-24).
- [x] **OCR старых этикеток** — заменено серверным OCR (c-3.x-migration-1/2); локальный google_ml_kit удалён.
- [ ] **Роли и права** детализированные.
- [ ] **Дашборд с виджетами** под каждую роль.
- [ ] **Помощник по сортировке** — bin packing.

- [ ] **Помощник оптимизации расположения (Топология).** Алгоритм построения плана перемещений с минимальным количеством шагов. Генерация чек-листа с возможностью сканирования для подтверждения. Источник: идея от 2026-11-10.
- [ ] **Логика керна**.
- [ ] **Загрузка файлов**: MEDIA_ROOT.
- [ ] **Сопроводительный документ** при печати партии.
- [x] **Акт приёмки** (PDF).
- [ ] **Печать на A5**.
- [ ] **Тёмная тема** web/mobile.
- [x] **Экран отправки** в web (Shipment OUTBOUND) — реализовано в 2.x-shipments.
- [ ] **Экран инвентаризации** в web/mobile.
- [x] **Н/З: создание и редактирование** в web.
- [ ] **Десктоп-сборка** (installer с авто-запуском backend).

---

<!-- b:techdebt -->
## 🔧 Технический долг

**Открыто:** 45 · **Закрыто:** 22 · **⚠ дублей:** 4 · всего 71

| Статус | # | Приоритет | Что | Когда |
|---|---|---|---|---|
| ⬜ | ТД-6 | высокий | Формат `legacy_data` (JSONB) | перед 3.x-migration |
| ⬜ | ТД-11 | высокий | Формат ШК ЛИМС | перед 3.x-lims |
| ⬜ | ТД-79 | высокий | `ocr_runner.py`: путь `python_exe = r"D:\\Dev\\python312\\python.exe"` захардкожен. На домашнем ПК / Linux не заведётся. Вынести в `settings.OCR_PYTHON_EXE` + `.env`. | перед выездом за пределы рабочего ПК |
| ⬜ | ТД-81 | высокий | Web: `npm run build` (`tsc --noEmit`) падает на MUI 9 breaking changes в pre-existing файлах: `PoolPage.tsx`, `ShipmentsPage.tsx`, `TopologyPage.tsx`, `ContainersPage.tsx`,… | при следующей ревизии web |
| ✅ | ТД-100 | высокий | Backend: action repack-samples реализован (мерж 44c4ddb), 10 тестов контракта; device-check отложен | ✅ repack-samples 2026-12-23 |
| ⬜ | ТД-21/35 | средний | Web: code-splitting | когда жалобы на скорость |
| ⬜ | ТД-42 | средний | `setup.ps1` — обновить при смене Gradle/AGP | при обновлении Flutter |
| ⬜ | ТД-45 | средний | `c-5` файловая синхронизация (sneakernet) | если понадобится |
| ⬜ | ТД-50 | средний | `setup.ps1` — не пишет `\n` в конец файлов и BOM в `source.properties` | при следующей правке `setup.ps1` |
| ⬜ | ТД-59 | средний | Pull истории = N запросов. Backend batch-эндпоинт `GET /audit-logs/?entity_type=Container&updated_since=…` | когда тар станет сотни/тысячи |
| ⬜ | ТД-74 | средний | Механизм сквозной валидации статусов (Data Integrity Checker). Проверка соответствия статусов проб статусам тары при сохранении или фоновой задачей. Пример нарушения: Сквозная… | при следующей ревизии домена |
| ⬜ | ТД-78 | средний | `apps/ocr/services/`: 4 «спящих» файла (`auto_detector.py`, `mark_detector.py`, `ocr_engine.py`, `sample_parser.py`) + `services/models.py` — старый OCR-пайплайн, не используется… | при следующей ревизии OCR |
| ⬜ | ТД-80 | средний | Расхождение формата `sample_number` в трёх местах: `DATABASE.md` — `TAA-A34076001-001` (с дефисом); реальный код `fill_container_with_samples` — `prefix + middle + sequence` без… | при следующей ревизии `samples` |
| ⬜ | ТД-84 | средний | `parseSampleInput` на web: жёстко `DEFAULT_DIGITS=3`, не понимает `TST1234501` (без дефиса, 7 цифр). Нужен fallback-парсер или `sequence_digits` из extracted. Баг в… | следующая ревизия web |
| ⬜ | ТД-86 | средний | `OcrReviewPage`: `ТИ` пустое после prefill — race condition (`prefilled=true` до загрузки `researchTypes.data`). Также `Участок` показывает код (`TST`) вместо `TST — Тестовый… | `следующий web-заход` |
| ⬜ | ТД-87 | средний | Скважины: добавить в справочники (`Well`) с FK `site` + `work_order` + `container`. UI в web (`CatalogsPage` → 4-я вкладка). Проверка скважин в помощнике сортировки. Не для MVP. | после 6e |
| ⬜ | ТД-88 | средний | Mobile: label ячейки из \/storage\/cells\/{id}\/ (TODO 6a-fix2 ocr_new_screen.dart:45) | 6e-1 |
| ⬜ | ТД-89 | средний | Решить судьбу well в ZONE_TYPES (остаток плана 6f-1) | 6e-1 |
| ⬜ | ТД-90 | средний | Mobile: два входа в OCR (batch-экран и сессия) — склеить, перенести функционал | 6e-a2 |
| ⬜ | ТД-91 | средний | Короткие ошибки OCR: views отдаёт весь stderr в 500, mobile SnackBar не обрезает текст | следующая ревизия OCR |
| ⬜ | ТД-93 | средний | Web: OcrReviewPage 745 и ImageWithBboxes 832 строк против порога 500 — вынести onSubmit, мемо связей и панель вида фото | следующая ревизия web |
| ⬜ | ТД-94 | средний | Web: правки OCR-токенов живут в state и не переживают F5 — localStorage по task_id или PATCH на сервер | 6e-2-web-7 |
| ⬜ | ТД-96 | средний | Web: фото сессии оцифровки не переживают F5 — File в памяти; IndexedDB для blob + восстановление записей | 6e-3-web-persist |
| ⬜ | ТД-98 | средний | Шрифт DejaVuSans.ttf игнорируется git (.gitignore:126), но нужен в рантайме PDF; в CI ставится из fonts-dejavu-core. В installer (3.x-deploy) включить в поставку или закоммитить | перед 3.x-deploy |
| ⬜ | ТД-37 | низкий | `TopologyPage` — N+1 в `CellPalletChip` | если ячеек >30 |
| ⬜ | ТД-43 | низкий | Offline-токен: таймер истечения на мобилке | UX-полировка |
| ⬜ | ТД-44 | низкий | AGP 8.11.1 / Kotlin 2.2.20 — deprecated, апгрейд | когда Flutter потребует |
| ⬜ | ТД-51 | низкий | `c-6f` (`NetworkMonitor` lifecycle) откачен, `c-6g` — упрощённый | при первом баг-репорте |
| ⬜ | ТД-52 | низкий | `Barcode.scaleCorners` — не учитывает rotation, не используем | если плагин исправит |
| ⬜ | ТД-53 | низкий | Mobile: `SampleEditDialog` — нет права выбора `well`, `depth` | при необходимости |
| ⬜ | ТД-57 | низкий | Offline-place: `SyncPusher` отправляет очередь по одной операции; при массовом офлайне — батчинг | при жалобах на скорость синхронизации |
| ⬜ | ТД-58 | низкий | Pull больших справочников (сотни ячеек) — батчинг / пагинация | при жалобах на скорость Sync |
| ⬜ | ТД-60 | низкий | Offline-справочники: если сервер не отдал поле-родителя в JSON, `catalogParentId` = null, офлайн-каскад пустой | при первом баг-репорте офлайн-каскада |
| ⬜ | ТД-61 | низкий | UI-проверка overflow после `c-9-overflow-fix-4` (3.5 px, 7.2 px) — не воспроизвелось | при следующем overflow |
| ⬜ | ТД-62 | низкий | `SyncProvider._lastPullSince` в памяти. При перезапуске — полный Pull | при жалобах на «первый Pull долго» |
| ⬜ | ТД-63 | низкий | Mobile: `SampleDao.getByContainerId` сортирует после декодирования JSON (naturalCompare) | при жалобах на скорость |
| ⬜ | ТД-64 | низкий | `ContainerService.bulkCreate` офлайн-ветка не покрыта unit-тестом (нет DI на `ContainerDao.saveAll`) | при первом баге офлайн-создания |
| ⬜ | ТД-82 | низкий | Связь номера тары ↔ диапазон проб: при вводе номера тары (`T-001`) — автозаполнение начального/конечного диапазона (и наоборот). Требует бизнес-решения (1 к 1 / 1 к N / по… | по запросу |
| ⬜ | ТД-83 | низкий | Зачистка мёртвого кода после 5f: `utils/parseSampleGroups.ts` (+тест) — не используется в `OcrReviewPage` v10. Проверить использование в других файлах, удалить если не нужно. | следующая ревизия web |
| ⬜ | ТД-99 | низкий | Web: чип «уточните» не запрашивается для Н/З текущего — ContainerHeaderFields спрашивает verdicts по site / research_type / work_order_incoming | следующий web-заход |
| ⬜ | ТД-77 | — | Глобальное сохранение состояния (State Persistence). При навигации между страницами фильтры, выделенные строки и позиция скролла должны сохраняться (через Zustand или URL… | не назначено |
| ⚠ | ТД-75 | средний | Дубль ТД-74 (Data Integrity Checker). См. ТД-74. | ✅ закрыто как дубль |
| ⚠ | ТД-92 | средний | Дубль ТД-81: web tsc MUI 9. См. ТД-81. | ✅ закрыто как дубль |
| ⚠ | ТД-85 | низкий | Дубль ТД-84: parseSampleInput DEFAULT_DIGITS, TST без дефиса. См. ТД-84. | ✅ закрыто как дубль |
| ⚠ | ТД-76 | — | Автоматическая оптимизация расположения в Топологии (план перемещений с минимальным количеством шагов + чек-лист со сканированием). | ⚠ дубль пункта «Помощник оптимизации расположения» в features |
| ⬜ | ТД-106 | высокий | OCR: первичный extracted.container_number отдаёт сырьё («јё3/2») — разобрать на backend или развести источники | отдельной backend-пачкой |
| ⬜ | ТД-107 | средний | OCR: индикатор «совпадает с фото» зелен на мусоре — сравнивает поле с тем же сырым источником | следующий web-заход |
| ❌ | ТД-108 | — | Ложная запись: корневой PROJECT.md — намеренная заглушка-указатель на docs/PROJECT.md (RULES 17), расхождения нет | снято 2026-12-23 |
| ⬜ | ТД-109 | средний | OCR: экран правил — пустое состояние должно отличать «правил нет» от «ошибка загрузки» | следующий web-заход |
| ⬜ | ТД-110 | низкий | OCR: подсказать в UI, что обучение идёт только на approve | следующий web-заход |
| ✅ | ТД-111 | низкий | PLAN: устаревшие размеры файлов (617/775 → 745/832) | ✅ debt-reconcile 2026-12-23 |
| ⬜ | ТД-112 | низкий | API.md: в таблице рейсов не описаны mark-received и create-return, хотя они есть в коде | следующая правка API.md |
| ⬜ | ТД-113 | высокий | ShipmentViewSet.get_permissions сравнивает self.action с именами через дефис (add-containers), DRF даёт подчёркивания — менеджеровские ограничения не срабатывают | отдельной backend-пачкой |
| ✅ | ТД-46 | высокий | Денормализация сериализаторов | ✅ `c-6a` |
| ✅ | ТД-47 | высокий | Инкрементальный Pull (`updated_since`) | ✅ `c-6b` + `c-6b-updated-since-pull` |
| ✅ | ТД-48 | высокий | Auto-detect сети (health-пинг) | ✅ `c-6c` |
| ✅ | ТД-49 | высокий | Offline-печать этикеток (Dart PDF) | ✅ `c-7f-1` + `c-7f-2` |
| ✅ | ТД-54 | высокий | Mobile: `c-7e` — кэш истории (SQLite `container_history`) | ✅ `c-7e-2` + `c-7e-3` |
| ✅ | ТД-13 | средний | `django-cors-headers` | ✅ закрыто (corsheaders) |
| ✅ | ТД-14 | средний | Throttling / rate limiting | ✅ закрыто (drf throttling) |
| ✅ | ТД-16 | средний | `MEDIA_ROOT` | ✅ закрыто (urls.py + settings) |
| ✅ | ТД-38 | средний | UI-защита удаления (CASCADE vs PROTECT) | ✅ закрыто (перехват 409) |
| ✅ | ТД-56 | средний | Синхронизация констант PDF | ✅ закрыто (api config) |
| ✅ | ТД-73 | средний | Django Admin для users | ✅ закрыто (admin.py создан) |
| ✅ | ТД-34 | низкий | Web: `console.error` в catch | ✅ закрыто (console.warn / debug) |
| ✅ | ТД-67 | низкий | `ContainersPage.tsx` — `as any` | ✅ закрыто (поле comment добавлено) |
| ✅ | ТД-68 | низкий | `api_client.dart` классифицирует `unknown` | ✅ закрыто (isNetworkError = true) |
| ✅ | ТД-69 | низкий | `mark_received` docstring | ✅ закрыто (удален при рефакторинге) |
| ✅ | ТД-72 | низкий | `mark_received` и `is_superuser` | ✅ закрыто (см. DECISIONS 1.122) |
| ✅ | ТД-55 | — | В `c-7b-fix` и `c-7h-fix-2` — дозакоммит недостающих файлов | 1.90 |
| ✅ | ТД-65 | — | `_defaultOnSuccess` `pending_sync` для `fill-samples` / `bulk-place` на negative-ID | закрыто в `c-2d-2c` |
| ✅ | ТД-66 | — | `c-8b-fix-3`: `ContainerEditForm._catalogsError` блокирует сохранение шапки | закрыто в `c-8b-fix-3` |
| ✅ | ТД-95 | — | Backend: POST /ocr/tasks/{id}/zones/ пересчитывает extracted и возвращает его | закрыто в 6e-3-backend |
| ✅ | ТД-97 | — | Имя пакета (авто «ячейка + дата» / вручную) + на мобилке — требует миграции OcrBatch.name | закрыто в 6e-3-backend |
| ✅ | ТД-101 | — | `.vscode/settings.json`: исключение снято из `.gitignore` (вариант А, решение владельца). Наследник ТД-19. И-3 закрыта. | закрыто 2026-12-18 |
| ⬜ | ТД-102 | средний | Web: две реализации applyWordEdits (wordEdits.ts и ocrTokenEdits.ts) — дублирование, разная семантика идентичности объекта. Источник: аудит edit-replace, 2026-12-21. | при ревизии web |
| ⬜ | ТД-103 | средний | Web: bestWordMatch по хвосту цифр склеивает разные пробы (PRS06501077 и PNS06501077 ведут на один бокс). Требует обсуждения. Источник: аудит edit-replace, 2026-12-21. | после single-canon |
| ⬜ | ТД-104 | низкий | Web: хвост вердикта divergent «это другая проба» сбивает — человек исправил OCR, проба та же. Переформулировать. Источник: device-check single-canon, 2026-12-21. | при ревизии текстов |
| ⬜ | ТД-105 | низкий | Backend: views.py.bak лежит в дереве репозитория (apps/ocr) — мусор, удалить. Источник: аудит системы ошибок, 2026-12-21. | при ближайшей backend-пачке |

<details><summary>📚 Полные формулировки длинных долгов (8)</summary>

- **ТД-81.** Web: `npm run build` (`tsc --noEmit`) падает на MUI 9 breaking changes в pre-existing файлах: `PoolPage.tsx`, `ShipmentsPage.tsx`, `TopologyPage.tsx`, `ContainersPage.tsx`, `SamplesTreeTable.tsx`. Типы `<Grid item>`/`<Grid container>`, `Stack justifyContent`/`alignItems` в prop-позиции, unused `CircularProgress`/`PlaylistAddCheckIcon`. Dev (`npm run dev` через vite esbuild) работает.
- **ТД-74.** Механизм сквозной валидации статусов (Data Integrity Checker). Проверка соответствия статусов проб статусам тары при сохранении или фоновой задачей. Пример нарушения: Сквозная валидация (Data Integrity Checker): ловить ситуации, когда Container.status = PENDING_PLACEMENT, но у него есть ячейка (это баг логики).
- **ТД-78.** `apps/ocr/services/`: 4 «спящих» файла (`auto_detector.py`, `mark_detector.py`, `ocr_engine.py`, `sample_parser.py`) + `services/models.py` — старый OCR-пайплайн, не используется `views.py`. Решить: удалить или интегрировать.
- **ТД-80.** Расхождение формата `sample_number` в трёх местах: `DATABASE.md` — `TAA-A34076001-001` (с дефисом); реальный код `fill_container_with_samples` — `prefix + middle + sequence` без дефисов → `TAA-A34076001001`; web-форма `OcrReviewPage` строит `sequence_digits` из длины `sequence_to` (`1-3` → digits=1 → `TAA-A340760011`, `001-003` → digits=3 → `TAA-A34076001001`). Синхронизировать: править `DATABASE.md`, добавить дефис в код или явно описать поведение в UI.
- **ТД-84.** `parseSampleInput` на web: жёстко `DEFAULT_DIGITS=3`, не понимает `TST1234501` (без дефиса, 7 цифр). Нужен fallback-парсер или `sequence_digits` из extracted. Баг в `OcrReviewPage`, но не блокер 6a (mobile работает).
- **ТД-86.** `OcrReviewPage`: `ТИ` пустое после prefill — race condition (`prefilled=true` до загрузки `researchTypes.data`). Также `Участок` показывает код (`TST`) вместо `TST — Тестовый участок`. Чинится в `следующий web-заход`.
- **ТД-82.** Связь номера тары ↔ диапазон проб: при вводе номера тары (`T-001`) — автозаполнение начального/конечного диапазона (и наоборот). Требует бизнес-решения (1 к 1 / 1 к N / по последнему созданному).
- **ТД-77.** Глобальное сохранение состояния (State Persistence). При навигации между страницами фильтры, выделенные строки и позиция скролла должны сохраняться (через Zustand или URL параметры). Касается всего приложения.

</details>

---



- [ ] Обсудить правило гейта тестов: двухуровневый (точечный pytest на итерациях + полный на закрытии, ALREADY-повторы не гоняют) либо xdist при наличии. Источник: вопрос владельца, 2026-12-28.
- [ ] Переименовать verbose-имена направлений бэкенда («лаборатория» → «организация») в choices picking/receiving; требует миграции AlterField. Источник: скоуп orgs-rework, 2026-12-28.
- [ ] Внутренний параметр контракта utils laboratoryPrefixes (parseSampleInput/sampleFixCore/samplePerRow + потребители) — осознанное внутреннее имя; переименование в organizationPrefixes опционально (15 файлов). Источник: решение А по orgs-rework П2d, 2026-12-28.
- [ ] Отложенный device-check планшета (П3a+П3b, нет устройства): термины «Организация», сценарии создания тары/заполнения/правки пробы, быстрый синк, реплей старой очереди /laboratories/; пересборка APK обязательна; П4 (снятие алиаса маршрута) только после этой проверки. Источник: решение владельца «мержи сразу», 2026-12-28.
- [ ] fix/3.x-ocr-admin-ru-encoding — samples/models.py: строки двойной кодировки (РџСЂРѕР±Р° и т.п.), лечение s.encode(cp1251).decode(utf-8) + makemigrations (options/choices, БД не меняет); миграция 0010 остаётся исторической; русские verbose_name/help_text у полей samples+storage и подписи админки. Источник: device-check sites П1, 2026-12-29.
- [x] sites-rework web (П3): extractError DRF — разбирать полевые ошибки (dict списков) и non_field_errors вместо генерик-баннера «Не удалось сохранить запись»; тесты на чистую функцию. Источник: device-check sites П1, 2026-12-29. (влита 2026-12-29, 001e16e)
- ⚠ 404 sites/ при сохранении участка — нужны метод/URL/Response из F12 Network; причина не установлена, пока наблюдение. Источник: device-check sites П1, 2026-12-29.
<!-- b:later -->
## Отложено (🔮)

- Интеграция с LIMS лабораторий (Уровень 3).
- IGSN как внешний идентификатор.
- Цифровой двойник склада (3D).
- Роботизированное перемещение (AGV).

---

<!-- b:arch -->
## Архив серий

| Серия | Дата закрытия | Ветка |
|---|---|---|
| `feature/0.1-foundation` | 2026-10-07 | docs → `main` |
| `feature/0.2-prep-code` | 2026-10-07 | docs → `main` |
| `feature/1.0-backend-init` | 2026-10-07 | влита в `main` |
| `feature/1.0a-topology-v2` | 2026-10-07 | влита в `main` |
| `feature/1.1-backend-api` | 2026-10-07 | влита в `main` |
| `feature/1.2-mobile-init` | 2026-10-08 | влита в `2.x-mobile` |
| `feature/1.3-backend-v2` | 2026-10-09 | влита в `main` |
| `feature/2.0-excel-parser` | 2026-10-09 | влита в `main` |
| `feature/2.1-label-generator` | 2026-10-10 | влита в `main` |
| `feature/2.x-web` | 2026-10-10 | влита в `main` |
| `feature/2.x-mobile` | 2026-10-12 | влита в `main` |
| `feature/2.x-web-v2` | 2026-10-27 | влита в `main` |
| `feature/2.x-lab-portal` | 2026-11-10 | влита в `main` |
| **`feature/3.x-offline`** | **—** | **на паузе** (бранч `fix/2.x-mobile-bundle-c-2`, WIP) 

## Серия 3.x-mobile-gap (бэклог gap-анализа 2026-11-24)

P0 — полевая работа на планшете:
- [x] Топология офлайн: создание/просмотр комната→ячейка — серия topology-offline + parity-1 + chips-fix + container-chips (2026-11-25).
- [ ] Ручной дублёр скана: ввод номера/данных этикетки руками.
- [ ] Справочники: список + управление на планшете.
- [ ] Инвентаризация/актуализация (скан или вручную).
- [ ] Выдача/отгрузки (скан или вручную).

P1 — перенос готового с web:
- [ ] Глобальный реестр проб с поиском.
- [ ] Н/З у пробы (read-only).
- [ ] Перемещения отдельным потоком (movements API).
- [ ] Партии печати через label_pdf_generator.

P2 — оставить на web: приёмка Excel, OCR-review, токены, пул/сортировка.

Источник: gap-анализ 2026-11-24, решение 1.130.

## Серия 3.x-topology-redesign (бэклог 2026-11-25)

Редизайн вкладки «Топология» (мобилка + веб): компактно видеть где какая ячейка, что в ней, статусы и количество тары; скан в вкладке; конструктор стеллажей/зон; вместимость; правка ячейки/поддона; создание тары в ячейке (ручное + OCR); сводка хранения.

| # | Пачка | Что делает | Статус |
|---|---|---|---|
| 1 | topology-ux-mobile | плитка/строки ячеек + шторка + счётчики/статусы | ✅ |
| 2 | topology-ux-web | карточки/компактная таблица без h-scroll | ✅ |
| 2b | topology-cell-count | containers_count в CellSerializer | ✅ |
| 2c | topology-cell-card-ui | карточка v2: мини-схема, счётчик, копирование, выделение иконкой | ✅ |
| 2d | topology-cell-card-ui-mobile | плитка в паритете с веб-карточкой + containersCount | ✅ |
| 2e | topology-cell-select-mobile | выделение ячеек + пакетная печать QR | ✅ |
| 3 | topology-scan | скан секции/ячейки/тары в вкладке | ✅ |
| 4 | topology-capacity | модель вместимости + миграция + отображение | ✅ |
| 5 | topology-zones | Zone/ZoneRow + напольное размещение + ряды для карты | ⬜ |
| 6 | topology-constructor | конструктор стеллажей/зон (bulk) | ⬜ |
| 7 | topology-cell-edit | правка ячейки/поддона + тара в ячейке (ручное/OCR) | ⬜ |
| 8 | topology-stats | сводка хранения | ⬜ |
| 9 | topology-scheme | интерактивная схема стеллаж/секция/ярус в рабочей области + цвета заполненности | ✅ |

Схема (скетч 2026-11-26): ряды = ярусы (D→A), колонки = секции/ячейки, цвет = заполненность (серый/зелёный/жёлтый/красный), выделенная ячейка — синяя обводка; справа панель «Статистика» (topology-stats). Уровни: стеллаж → схема всего стеллажа, секция → схема секции, ярус → сетка карточек.

Идеи (требуют обсуждения): поиск/фильтр ячеек; тепловая карта заполненности; предупреждение перегруза; свободные ячейки рядом; массовый перенос тар; печать QR пачкой; офлайн-бейдж; недавние/избранные ячейки; история по ячейке; сводка по комнатам.


## topology-zones — напольные зоны (дизайн 2026-11-27)
- [x] zones-backend: модели Zone/ZoneRow/FloorPlace + Container.floor_place/floor_level, миграция, API, тесты.
- [x] zones-web: схема зоны в топологии (ряды по ориентации, стопки), CRUD.
- [x] zones-mobile: зоны деревом внутри комнаты (как веб), визуальные схемы рядов/стопок, просмотр ярусов; mobile 422 теста.
- [x] zones-create-mobile: создание зоны/ряда/места на планшете (паритет с веб). Источник: zones-mobile, 2026-12-02.
Дизайн: docs/ZONES-DESIGN.md.


## zones-stack-ui — схема зон через дерево (дизайн 2026-11-27)
- [x] zones-stack-ui-backend: уровни scheme + данные тары (номер, Н/З, ТИ), тесты.
- [x] zones-stack-ui-web: дерево зона→ряд; схема ряда: стопки колонками, ярусы строками снизу вверх, клетка = тара (подпись Н/З+ТИ+номер), плюс на вершине стопки, тулбар, карточка тары.
- [x] topology-locate: сворачиваемая мини-схема яруса в карточке ячейки, обводка искомой чёрная 3px + белое кольцо, Tooltip, строка адреса.
- [x] topology-locate-levels ✅ (2026-12-09, 7 заходов, веб): переключатель Стеллаж|Секция|Ярус, срез яруса по всем секциям, пересечение секция×ярус в обе стороны, клик по секции/ярусу на схеме выбирает узел в дереве; web 302 теста. Источник: topology-locate, 2026-12-02.
- [x] topology-locate-levels-zones ✅ (2026-12-09, 3 захода, веб): переключатель Зона|Ряд|Стопка, уровень Стопка через сетку одного места, клик по ряду/стопке на схеме выбирает узел в дереве с подсветкой; web 315 тестов. Источник: topology-locate-levels, 2026-12-09.
- [x] ocr-quality-a ✅ (2026-12-09, 3 захода, бэкенд): канонизация кодов проб (Б→6, З→3, снятие пробелов и мусора, граница префикса по справочнику), спасение отброшенных токенов, дедуп по каноническому ключу, поиск токенов с OCR-двойниками и склейка разрывов; 175 тестов. Источник: замечания по реальным фото, 2026-12-09.
- [x] ocr-autozones-header ✅ (2026-12-09, 7 заходов, web): авто-разметка шапки починена — метка Н-з, Н/З с ведущим номером и внутри одного токена, O→0 в хвосте, варианты № (Jg/Ng/Nё), номер тары №N/M и «6 ящ.», тип исследования через перестановку (ДГ=ГД), защита проб от захвата в метки; 76 тестов, device-check на фото 77/79/80. Источник: разбор фото 76-81, 2026-12-09.
- [x] ocr-workorder-split ✅ (2026-12-09, 4 захода, web): Н/З со скобками и из нескольких слов без пробела, тип из скобок и из сырого текста зоны, участок из префикса проб и из однословной строки, номер тары между колонками; 94 теста, device-check на фото 79/81. Источник: фото 81, 2026-12-09.
- [x] ocr-container-gap-guard ✅ (2026-12-09, 2 захода, web): зазор между колонками берёт цифру только если она одиночная и колонок ровно две (старые этикетки); на многоколоночных новых зазор выключен, номер из строки №:; 98 тестов, device-check на фото 74/81. Источник: фото 74, 2026-12-09.
- [x] ocr-autodetect-after-ocr ✅ (2026-12-09, 2 захода, web): авто-зоны строятся сами при открытии задачи с пустой разметкой (эффект один раз на задачу, сохранённую разметку и «Вернуть исходные» не затирает); попутно Н/З с хвостом из букв-двойников (02-НЕЙВООООб → 02-НЕЙВ00006) через normalizeWorkOrder; 102 теста, device-check на фото 76/77/79. Источник: запрос пользователя, 2026-12-09.
- [ ] ocr-sample-autocorrect: самоисправление проб при ошибках OCR по известным префиксам, длинам и последовательностям; предлагать наиболее вероятный вариант. Источник: запрос пользователя, 2026-12-09.
- [ ] ocr-sample-rules-learn: накапливать применённые исправления как правила (паттерн→правка) в БД и применять к будущим задачам; требует дизайна схемы и UI просмотра правил. Источник: запрос пользователя, 2026-12-09.
- [ ] ocr-new-label-layout: новые этикетки с QR имеют фиксированную раскладку (Уч:, Н/З:, Исп:, №: сверху, таблица ниже) — использовать как приоритетный шаблон разметки. Источник: фото 74, 2026-12-09.
- [ ] ocr-well-split: скважина режется по фиксированным 3 цифрам хвоста — NV1505xx и NV1512xx попали в одну скважину 150. Нужен вывод длины по группе кодов. Источник: фото 76, 2026-12-09.
- [ ] ocr-site-prefix-list: чужой префикс не отбрасывается (PTD в задаче KPD), Н/З утекает в пробы, сохранённый список не нормализуется (KБS против KBS). Источник: фото 77/79/81, 2026-12-09.
- [ ] ocr-review-bulk-fix: массовое применить ко всем похожим, синхронизация цвета бокса и счётчиков после ручной правки. Источник: замечания OCR, 2026-12-09.
- [ ] techdebt-ocr-auto-detector-dead: backend/apps/ocr/services/auto_detector.py никем не вызывается, config/synonyms.json отсутствует, формат вывода несовместим с mapping. Удалить или переписать. Источник: разведка OCR, 2026-12-09.
- [ ] techdebt-zonescheme-test-types: фикстуры web/src/utils/zoneScheme.test.ts без обязательного description — tsc краснеет, vitest зелёный (долг существовал до пачки зонных уровней). Правка: добавить description в фикстуры мест. Источник: topology-locate-levels-zones, 2026-12-09.
- [x] mobile-scheme-levels ✅ (2026-12-09, 7 заходов, планшет): переключатели Стеллаж|Секция|Ярус и Зона|Ряд|Стопка, срез яруса по секциям, пересечение секция×ярус, кликабельные подписи с подсветкой и синхронизацией дерева; mobile 603 теста, analyze 0. Источник: topology-locate-levels, 2026-12-09.
- [ ] mobile-scheme-levels-device-check: проверка порта схемы на устройстве (срез яруса, пересечение, зонные уровни) — отложено, планшета нет. Источник: mobile-scheme-levels, 2026-12-09.
- [x] zones-web-crud: CRUD зон/рядов/мест через ZoneEntityDialog (закрыто 2026-11-27).
Бэклог: интерактивная карта комнаты (ряды как в реальности) — отложено до карты.


## Закрыто: зоны (2026-12-02)
- [x] zones-stack-ui: схема зон деревом + сетка стопок.
- [x] zones-stack-interact: создание/просмотр тары из сетки, Стопка N, правая +, refetch (e5e4a2d).
- [x] floor-sample-status: пробы размещённой напольной тары → IN_STORAGE (0e2d958).

## Очередь зон/OCR
- [x] topology-ocr-create: OCR из ячейки стеллажа (80e8abb) — кнопка OCR, автосоздание записи сессии, draft-поля и участок при approve.
- [ ] topology-ocr-floor: OCR-создание тары из стопки пола (напольная цель в сессии и approve). Источник: topology-ocr-create, 2026-12-02.
- [x] mobile-cell-container-view (1eb6bbd): тап по таре из ячейки → карточка с содержимым.
- [x] mobile-sheet-label: строка тары в шторке = значения Н/З ТИ номер (без подписей).

- [ ] mobile-create-ux: единый формат создания узлов топологии на планшете (родитель = выбранный узел, понятные подписи вместо «код», характеристики по типу, авто-создание детей по счётчикам). Источник: device-check mobile-lint-zones, 2026-12-02.

- [x] web-topology-order: числовой порядок стеллажей/секций/ярусов/ячеек/рядов в веб-дереве и схеме (утилита topologyOrder), lint-долг prefer-const закрыт; web 32 теста.
- [ ] topology-data-audit: секции 7–9 стеллажа 2 без ярусов (у 7 только D) — проверить данные/сбой прежнего авто-создания на мобилке; при сбое — починить план/очередь. Источник: скрин веб-схемы 2026-12-03.

- [ ] mobile-tree-description: описание узла мелким текстом под названием в мобильном дереве (паритет с web-create-ux). Источник: замечания 2026-12-03.

- [x] web-zone-create: строка «Добавить зону» для выбранной комнаты (создание первой зоны) + кнопка «Создать ряд» в пустой зоне и над схемой; web 32 теста. Закрыт 2026-12-03.

- [x] topology-cells-batch: fetchList берёт только первую страницу (61 ярус > page size) → дырки ярусов в веб-схеме; useCellsForTiers шлёт запрос на каждый ярус (~52 при 14 ячейках) → тормоза. Фикс: fetchAllPages (обход страниц) для useAllTiers + один запрос всех ячеек с клиентской фильтрацией по tierIds; тест чистой фильтрации. Источник: диагностика 2026-12-03. Закрыт 2026-12-03.

- [x] web-create-ux: единый диалог создания из + комнаты (Стеллаж/Зона + дети авто), понятные подписи и подсказки по иерархии, авто-адрес ячейки, авто-выбор свободного яруса A–D, одна кнопка ряда, + у зоны = ряд, Стопка в тултипе; web 33 теста. Закрыт 2026-12-03.

- [x] topology-tier-order: порядок ярусов по коду A–D в дереве и schemeRows (null-уровни не ломают排序); web 33 теста. Закрыт 2026-12-03.

- [x] floor-stack-gravity: стопка уплотняется до 1..N; место держит только ACTIVE-тару; хуки destroy/perform_update/bulk_place/Container.save (выборка/утилизация/импорт); команда compact_floor_stacks; backend 21 тест пачки. Закрыт 2026-12-03.
- [x] place-card-web: карточка места (шапка Стопка K · ряд R · зона Z + кнопка «Убрать с места» + ниже карточка тары); перенос напольной тары; подтверждение «Убрать тару N со стопки K? Она вернётся в статус Ожидает размещения»; удаление из БД только в карточке тары. Источник: замечания 2026-12-03.
- [x] address-legend-web: подпись-легенда под адресом в карточках ячейки/места (Комната/Стеллаж/Секция/Ярус/Ячейка; Комната/Зона/Ряд/Стопка). Источник: замечания 2026-12-03.

- [x] zones-crud-tree: правки и удаление рядов и стопок через дерево (как у стеллажей): узлы Стопка K в дереве зоны, onEdit/onDelete рядов и стопок через ZoneEntityDialog; backend-защита удаления места/ряда при наличии тары (409, force — каскад с пробами); гравитация после удаления. Источник: замечания 2026-12-03.

- [x] sorting-helper-zones: помощник размещения (suggest-placement) учитывает напольные зоны/ряды/стопки как варианты размещения (свободный ярус = верх+1), а не только ячейки; backend services/sorting.py + веб SuggestPlacementDialog. Источник: замечания 2026-12-03.

- place-card-web закрыт 2026-12-04: карточка места (короткий адрес+легенда), Убрать с места, Хранится в (ACTIVE-only, стиль мета), цвета чипов проб, floor_address, пол-режим Комната/Зона/Ряд/Стопка (ярус авто).

- zones-crud-tree закрыт 2026-12-04: узлы Стопка K в дереве (клик → карточка места), правки ряда/стопки, удаление с подтверждением и 409-гардом при таре, описания второй строкой, сообщения без терминов.

- sorting-helper-zones закрыт 2026-12-04: floor_suggestions, скоринг без инфляции, стопки выше ячеек при полных совпадениях, синхронизация проб при PATCH тары.


### Принцип паритета платформ (2026-12-04)
- Большинство функций — для web и mobile; сначала web, затем адаптация. Исключения по техвозможностям: скан/камера — mobile, OCR-review и Excel-приёмка — web.
- [x] mobile-sorting-helper ✅ (закрыт 2026-12-04; чекбокс синхронизирован 2026-12-08): помощник размещения на планшете (паритет web SuggestPlacementDialog). Изменение 1.130 владельцем продукта.
- [ ] mobile-pool: пул печати на планшете; старт после полной реализации пула на web.
- Очередь мобильных пачек: zones-create-mobile ✅ → mobile-place-card ✅ → mobile-sorting-helper ✅ → mobile-smart-suggestions ✅ → реестр проб на планшете ✅ → партии печати ✅ → zones-edit-mobile ✅ → offline-uuid эпик: этапы 1, 2, 3б, 4а, 4б, 4в, разблокирующая, 4г, 4д ✅ → этап 4е партии печати ✅ (оценка: офлайн не нужен); zones-offline-create ✅ (оценка: реализовано в offline-uuid-4д) → zones-edit-topology ✅ (2026-12-08) → zones-device-fixes ✅ (2026-12-08, девайс-чек отложен) → mobile-auth-refresh ✅ (2026-12-08) → zones-offline-read ✅ (2026-12-08) → пачка B карточка ячейки ✅ (2026-12-08) → mobile-registry-p1 ✅ (2026-12-08) → mobile-add-containers ✅ (2026-12-08) → mobile-repack (494, заблокирован) → mobile-session-expired-ui ✅ (2026-12-08) → topology-locate-levels ✅ (2026-12-09, веб) → topology-locate-levels-zones ✅ (2026-12-09, веб) → mobile-scheme-levels ✅ (2026-12-09, девайс-чек отложен) → mobile-pool (после web-пула) → P0 полевые.
- Источник: решение владельца продукта 2026-12-04, DECISIONS «Паритет платформ web и mobile».


### Единообразие интерфейсов и аудит порта (2026-12-04, по коду)
- Правило: интерфейсы web и mobile максимально одинаковы (подписи/формулировки/сценарии); отступления только по техневозможности.
- Аудит web→mobile: нет CRUD зон (zones-create-mobile), карточки стопки с действиями (mobile-place-card), помощника (mobile-sorting-helper), подсказок (mobile-smart-suggestions), реестра проб grouped (P1), партий печати (P1), пула (mobile-pool после web), отгрузок/актуализации (P0), update/delete справочников (P0), create-in-cell и PalletDialog (topology-cell-edit), переупаковки проб (mobile-repack — новый пункт), Н/З manage (web) + read-only mobile (P1).
- [ ] mobile-repack: переупаковка проб между тарой (паритет web RepackSamplesDialog). ⛔ Заблокирован: в бэкенде нет эндпоинта repack-samples, бэкенд задеплоен; в мобилке нет экранов отгрузок.
- [x] mobile-auth-refresh ✅ (2026-12-08): single-flight refresh и skipRefresh — refresh-запрос не перехватывается 401-петлёй (+6 тестов). Источник: девайс-чек 2026-12-08.
- [x] zones-offline-read ✅ (2026-12-08, 2 захода, +8 тестов): кэш серверных зон/рядов/стопок + офлайн-фолбэк чтения списков и схемы.
- [x] mobile-session-expired-ui ✅ (2026-12-08, 3 захода, +9 тестов): явный сигнал «Сессия истекла, войдите заново» вместо молча пустых экранов при отказе refresh. Источник: mobile-auth-refresh, 2026-12-08.
- [x] mobile-cell-card-actions ✅ (2026-12-08, пачка B, 3 захода, +12 тестов): поиск и действия в шторке ячейки, снятие с поддона (паритет web CellContentsDialog). Девайс-чек отложен (пауза).
- [x] mobile-tree-stack-nodes ✅ (2026-12-08, zones-device-fixes заход 3): узлы «Стопка K» в дереве топологии mobile с описанием и действиями (паритет web zones-crud-tree).
- Исключения (не портируем): скан/камера mobile-only; OCR approve/review web; Excel-приёмка web; токены web; OfflineImport web.
- Паритет уже есть: топология/схемы/QR-пачка, зоны просмотр, тара create/edit/fill/bulk/history, пробы edit/dispose/restore, офлайн/конфликты, сканер, PDF-этикетки.


### zones-create-mobile закрыт (2026-12-04, девайс-чек отложен)
- Заходы 1-2: zoneEntityPayload + create/update + ZoneEntityDialog (подписи как web ZoneEntityDialog); кнопки создания в zones_screen и дереве топологии. 426 тестов, analyze 0.
- [x] zones-edit-mobile ✅ (закрыт 2026-12-05; чекбокс синхронизирован 2026-12-08): правка/удаление узлов зона/ряд/стопка на планшете (паритет web). Источник: zones-create-mobile, 2026-12-04.
- [x] zones-offline-create ✅ (2026-12-08, оценкой без кода): реализовано в offline-uuid-4д — CatalogService/catalog + sync_queue с uuid, кейсы пушера, remap, тесты zone_offline_uuid_test. Источник: zones-create-mobile, 2026-12-04.
- Девайс-чек отложен до планшета (см. ISSUES). Следующая пачка очереди: mobile-place-card.


### mobile-place-card закрыт (2026-12-04, девайс-чек отложен)
- Заходы 1-2: PlaceCardSheet (адрес Комната/Зона/Ряд/Стопка, ярусы, Н/З·ТИ, действия) + placeRemovePayload/placeContainerLabel + тесты; подключение в zones_screen и topology_screen вместо примитивных диалогов; Убрать = подтверждение + PATCH снятия + уплотнение стопки. 428 тестов, analyze 0.
- Следующая пачка очереди: mobile-sorting-helper (помощник размещения на планшете, паритет web SuggestPlacementDialog).
- Девайс-чек отложен до планшета (см. ISSUES).


### mobile-sorting-helper закрыт (2026-12-04, девайс-чек отложен)
- Заходы 1-3: модели suggest-placement + fetchSuggestPlacement + visibleCellSuggestions (топ-уровень скоринга); виджет Куда поставить? (блоки ячеек и стопок, floorsFirst, чипы Лучший вариант/Свободный ярус/Заполнено, группы Н/З · ТИ, чекбоксы, Разместить все, постановка в стопку через PATCH floor_place/floor_level/status ACTIVE); точки входа в реестре тары: Куда поставить? для Ожидает размещения и Переместить для размещённых. 434 теста, analyze 0.
- Следующая пачка очереди: mobile-smart-suggestions (подсказки ввода Н/З/ТИ/участок).


### mobile-smart-suggestions закрыт (2026-12-04, девайс-чек отложен)
- Заходы 1-3: модель SmartSuggestions (5 списков) + SuggestionService с фильтрами участок/Н/З/ТИ + тесты парсинга; виджет SmartSuggestionField (freeSolo, фильтр по вхождению, сам ввод в списке, appendOnSelect, Загрузка подсказок…, errorText/onSubmitted) + тесты фильтра; внедрение в формы: Н/З (текущий) и Н/З (входящий) в создании тары (опции work_orders), Диапазон проб в заполнении (опции samples, appendOnSelect «-»). 442 теста, analyze 0.
- Следующая пачка очереди: P1 реестр проб / партии печати (паритет веб-реестров).


### mobile-sample-registry закрыт (2026-12-04, девайс-чек отложен)
- Заходы 1-3: модели группировки /samples/grouped/ + SampleRegistryService (fetchGrouped с фильтрами, dispose/restore) + тесты; экран Пробы (фильтры номер/ТИ/участок/статус/утилизированные, дерево Группа→Тара→Проба, пагинация групп по 20, подписи и чипы как в веб); действия утилизация с причиной и восстановление; пункт Пробы в меню планшета. 446 тестов, analyze 0.
- Осознанные ограничения паритета (следующие пачки):
- [ ] мультивыбор проб и В пул в реестре (после веб-пула, пачка mobile-pool). Источник: mobile-sample-registry, 2026-12-04.
- [x] переход из тары реестра к ячейке топологии ✅ (2026-12-08, mobile-registry-p1 заход 2) (якорь ячейки в топологии). Источник: mobile-sample-registry, 2026-12-04.
- [x] полное редактирование пробы из реестра ✅ (2026-12-08, mobile-registry-p1 заход 1) (паритет web SampleEditDialog). Источник: mobile-sample-registry, 2026-12-04.
- [x] офлайн-кэш группированного списка проб ✅ (2026-12-08, mobile-registry-p1 заход 3, ключ по фильтрам). Источник: mobile-sample-registry, 2026-12-04.
- [ ] mobile-offline-banner: баннер «Офлайн-кэш» в реестре проб при чтении из кэша. Источник: mobile-registry-p1, 2026-12-08.
- [ ] mobile-sample-location-meta: мета «Место» в шапке диалога пробы (паритет web SampleEditDialog; поле в модели и сериализаторе). Источник: mobile-registry-p1, 2026-12-08.
- Следующая пачка очереди: партии печати на планшете (паритет web PrintBatchesPage).


### mobile-print-batches закрыт (2026-12-05, девайс-чек отложен)
- Заходы 1-3: модели партий печати + PrintBatchService (список, детали, создание, добавление/удаление тар, mark-ready/cancel/mark-printed, updateBatch, deleteBatch, серверный PDF) + тесты; экран списка партий (номер/тип/статус/тар/листов/создана, пагинация 50) + диалог Новая партия печати (Этикетки/Только QR) + пункт Печать в меню; экран партии (инфо, действия по статусу, позиции с Убрать из партии, правка названия, PDF в системный вьювер, подтверждения отмены/удаления как в веб). 450 тестов, analyze 0.
- [x] диалог Добавить тары в партии с фильтрами и поиском ✅ (2026-12-08, поиск/пагинация/исключение добавленных; 2 захода, +9 тестов). (паритет веб AddContainersDialog; сейчас первые 50 тар реестра + force). Источник: mobile-print-batches, 2026-12-05.
- Следующая пачка очереди: этап 4е — партии печати; сначала оценить необходимость офлайна.


### mobile-zones-edit закрыт (2026-12-05, девайс-чек отложен)
- Заходы 1-3: deleteZoneEntity + zoneEntityPath + тесты; description в моделях Zone/ZoneRow/ZoneSchemeRow/ZoneSchemePlace + тесты; правка/удаление зоны и ряда в экране зон (иконки списка и AppBar, подтверждение удаления); правка/удаление стопки через карточку стопки (Правка/Удалить). 455 тестов, analyze 0.
- Вынесено в отдельные пачки очереди:
- [x] zones-edit-topology ✅ (2026-12-08): правка/удаление зон/рядов/стопок в экране топологии — иконки узлов зоны/ряда, PlaceCardSheet стопки, zone_confirm_texts (+6 тестов). Источник: mobile-zones-edit, 2026-12-05.
- [x] zones-offline-create ✅ (2026-12-08, оценкой без кода): паритет офлайн-создания тары достигнут в offline-uuid-4д. Источник: mobile-zones-edit, 2026-12-05.


### Эпик offline-uuid (решение А, 2026-12-06)
Цель: данные, созданные на мобилке офлайн, не отличаются от созданных в вебе; синхронизация без перемапливания id.
- Этап 1 ✅ offline-uuid-1 (пачка закрыта 2026-12-07): uuid тары (unique, default uuid4) + приём uuid в bulk-create + идемпотентный повтор + uuid в ContainerSerializer + миграция 0015 + DATABASE.md/API.md + 4 теста.
- Этап 2 ✅ (пачка закрыта 2026-12-07, решение А): uuid генерится на мобилке и уходит в payload одинаково онлайн и офлайн; колонка uuid в SQLite v9→v10; пушер связывает локальные и серверные тары по uuid (индекс — только фолбэк для старых записей очереди); единый бейдж Ожидает синхронизации и запрет показа отрицательных id в UI. Remap остаётся как локальная переклейка ключа кэша, но перестаёт быть источником дублей и mappingErrors.
- [ ] Полный переход на uuid как локальный PRIMARY KEY (устранение remap совсем) — требует обсуждения: переделка containers/samples/container_history и payload очереди. Источник: offline-uuid-1-fix, 2026-12-07.
- Этап 3 (остаток) ✅ (пачка закрыта 2026-12-07): единые подписи тары через placeContainerLabel в реестре проб и деталях партии; в print_batches_screen артефактов не было. Единый бейдж — в этапе 2.
- Этап 3б-1 ✅ (пачка закрыта 2026-12-07): syncResultMessage — единый текст результата (база одинакова онлайн и офлайн, несинхронизированность одной фразой kSyncPendingLabel). Подключено в создание тары и справочников; название справочника теперь видно и офлайн.
- Этап 3б-2 ✅ (пачка закрыта 2026-12-07): единый текст результата в реестре тары (размещение), заполнении проб и карточке тары (шапка, массовый статус проб, размещение). Самодельный чип «офлайн» у пробы заменён на SyncPendingBadge.
- Этап 3б-3 ✅ (пачка закрыта 2026-12-07): _showResultAndPop — единый текст результата операций над пробой (Сохранено / Проба утилизирована / Проба возвращена / Проба удалена). Онлайн-ветки и офлайн-ветки id<0 раньше молчали, теперь сообщают одинаково. Этап 3б завершён целиком.
- Этап 4а ✅ (пачка закрыта 2026-12-07): uuid у ResearchType/Site/Laboratory/ContainerType + идемпотентный create (UuidIdempotentCreateMixin) + трёхшаговые миграции samples 0011 / storage 0016 (применены к непустой БД) + API.md/DATABASE.md. Полный регресс 1119 passed.
- Этап 4б ✅ (пачка закрыта 2026-12-07): uuid в payload справочников одинаково онлайн и офлайн (site/research_type/laboratory/container_type), findByUuid/getByUuid в CatalogDao, сверка uuid ответа и восстановление записи по uuid в пушере, генератор newUuidV4 в utils.
- Техдолг ✅ (закрыт в разблокирующей пачке 2026-12-07): генераторы объединены на newUuidV4.
- Этап 4в ✅ (пачка закрыта 2026-12-07): uuid у Room/Rack/Section/Tier/Cell, миграция storage 0017 (трёхшаговая, uuid роздан 96 строкам), идемпотентный create в 5 сериализаторах, мобилка шлёт uuid для топологии. Регресс 1125 passed.
- Разблокирующая пачка ✅ (закрыта 2026-12-07): сервер собирает full_address ячейки в формате веба, если клиент не прислал; единый генератор uuid newUuidV4 (дубль newContainerUuid удалён). Блокер офлайн-создания топологии снят.
- Этап 4г ✅ (пачка закрыта 2026-12-07): идемпотентный fill-samples по op_id. Бэкенд: fill_op_id на Sample (миграция 0012), дедупликация в fill_container_with_samples. Мобилка: fillSamplesPayload с op_id (newUuidV4), одинаково онлайн/офлайн. 3+4 новых теста, мобилка 496.
- Этап 4д ✅ (пачка закрыта 2026-12-07): зоны/ряды/стопки по схеме эпика. Бэкенд: миграция 0018 (трёхшаговая), идемпотентные сериализаторы (243 теста). Мобилка: офлайн-создание через существующую таблицу catalog без новой таблицы и без миграции БД, индикатор очереди, 501 тест.
- [x] Этап 4е ✅ (2026-12-08, закрыт оценкой): партии печати — офлайн не нужен (серверная сущность; онлайн-контур мобилки полный).
Опора: существующий офлайн-импорт WMSG-OFFLINE-EXCHANGE (op_id) покрывает только факты/утилизацию и ссылки по серверным id — для создания не годится, поэтому нужна uuid-идентичность.

- [x] ocr-sample-fixloop ✅ (2026-12-10, 4 захода, web): ядро sampleFixCore (гомоглифы/правила/группы), компактная панель AuditAlerts с дедуп по приоритету, анализатор sampleAnalyzer (класс слова, счётчик только проб, порядок чтения, связка один-к-одному), проводка в OcrReviewPage (единый счётчик/статус); device-check #77/#81. Источник: запрос пользователя.
- [x] ocr-sample-classifier-registry ✅ (2026-12-10, 3 захода): реестр правил причин (1-6 + Прочее) вместо симптомных групп, suggest/auto, тесты-инварианты; поглощает ocr-sample-autocorrect.
- [ ] ocr-review-loop: нумерация проб на фото (column-major), цикл клик-фото-редактор-перепроверка-зелёный-автопереход, независимый скролл, обводка, ghost-diff, откат, клавиатура, bulk; поглощает ocr-review-bulk-fix.
- [ ] ocr-sample-bbox-granularity: один bbox на две пробы / смещённые координаты OCR; dump слов+bbox, резка склеенных слов, уточнение bbox, re-OCR.
- [ ] ocr-sample-rules-local: обучение правил из Enter-diff, localStorage, прогон по похожим, мини-список правил.
- [ ] ocr-sample-rules-persist: БД OcrSampleRule + миграция + API + экран ревизии (требует обсуждения: миграция).
- [ ] ocr-rule-autodiscover: авто-черновик новых классов по сигнатурам/кластерам + confidence-гейт + подтверждение (требует обсуждения).
- [ ] ocr-lexicon-constraint: Tesseract whitelist/словарь форматов на бэкенде.
- [ ] ocr-preprocess: препроцессинг зон (deskew/CLAHE/бинаризация/апскейл).
- [ ] ocr-ensemble: два движка + голосование (требует обсуждения).

- [x] fix/3.x-ocr-canonicalizer-structural (5 заходов) — влита 2026-12-10.
- [x] fix/3.x-ocr-visualization — единая палитра фото=список, клик по чипу → бокс, подготовленный текст на фото, номер строки = бейдж, простое поле номера.

- [x] fix/3.x-ocr-visualization (2 захода) — влита 2026-12-10.
- [x] fix/3.x-ocr-analyzer-grading — оценка зелёный/жёлтый/красный/фиолетовый по эталону 100% + шапка + уверенность + средняя длина; правка с непарсящим clean → raw-строка.

- [x] fix/3.x-ocr-analyzer-grading (6 заходов) — влита 2026-12-11.
- [x] fix/3.x-ocr-edit-persist — сохранение правок слов между перезагрузками (localStorage по id задачи или мутация задачи).
- [x] fix/3.x-ocr-rules-learned — префикс участка→цифры, расширенный словарь двойников, обучение на правках.

- [x] fix/3.x-ocr-rules-learned (4 захода) — влита 2026-12-11.

- [x] fix/3.x-ocr-rules-persist (4 захода) — влита 2026-12-11.
- [x] fix/3.x-ocr-photo-canon — подтверждение→зелёный; канон на фото (сырой в тултипе).
- [x] fix/3.x-ocr-analyzer-consensus — взвешенный позиционный консенсус, per-group длина, якорь участка, палитра А.
- [x] fix/3.x-ocr-analyzer-db-crosscheck — сверка участок/скважины/наряды, флаг уже в БД.

- [x] fix/3.x-ocr-photo-canon (3 захода) — влита 2026-12-11.

- [x] fix/3.x-ocr-analyzer-consensus (3 захода) — влита 2026-12-11.
- [x] fix/3.x-ocr-list-photo-sync — правка заменяет строку (не append); grade/статус строки из слова фото; счётчики фото=список; не разобрано/склейка по эффективным словам.

- [x] fix/3.x-ocr-list-photo-sync (5 заходов) — влита 2026-12-14.
- [x] fix/3.x-ocr-errors-ui — чипы: дедуп по номеру, plain по типу ошибки; счётчики: сырые = ждут ручной правки, не хватает = реально отсутствующие; цвет строки = причины ошибки (+ исправлено автоматически).

- [x] fix/3.x-ocr-errors-ui (6 заходов) — влита 2026-12-14.

- [x] fix/3.x-samples-check-existing (1 заход) — влита 2026-12-14.
- [x] fix/3.x-analyzer-db-crosscheck — web: флаг «уже в БД» на строках/чипах OCR-review + идемпотентность подтверждения через check-existing.

- [x] fix/3.x-analyzer-db-crosscheck (3 захода) — влита 2026-12-14.
- [x] fix/3.x-approve-skip-existing (2 захода) — влита 2026-12-14.


- [x] fix/3.x-tsc-debt-1 (1 заход) — влита 2026-12-15, tsc 21→12.
- [x] fix/3.x-placement-feedback (2 захода) — влита 2026-12-15.
- [x] fix/3.x-tsc-debt-2 (1 заход) — влита 2026-12-15, tsc 12→7.
- [ ] fix/3.x-tsc-debt-3 — тесты zoneScheme/schemeRows/cellOrder + страницы Shipments/Pool/Containers (7 ошибок tsc).


<!-- b:roadmap -->
## OCR-роадмап 2026-12-15 (приоритеты П1–П6)
- [x] П1 fix/3.x-ocr-speed-baseline (влита 2026-12-15) — тайминги этапов распознавания (preprocess / init Reader / readtext).
- [x] П1 fix/3.x-ocr-speed-params (влита 2026-12-15) — batch_size, canvas_size, потоки torch; A/B на 3 фото.
- [x] П1 fix/3.x-ocr-warm-worker (влита 2026-12-15) — постоянный процесс, модели грузятся один раз.
- [x] П2 fix/3.x-ocr-zones-auto (влита 2026-12-15; авто-триггер уже был в 5-c, пачка дала отсутствие молчания + проверку полноты) — авто-детект зон при пустых + подтверждение.
- [x] П2 fix/3.x-ocr-zones-validation (влита 2026-12-16) — слова вне зон, пустые и пересекающиеся зоны.
- [ ] П3 fix/3.x-mobile-place-picker — ручной выбор ячейки/зоны при оцифровке (блокер метода).
- [ ] П4 fix/3.x-ocr-header-first — шапка затем пробы, язык и allowlist по зонам.
- [ ] П4 fix/3.x-ocr-crosscheck — префикс/скважина/НЗ шапки против проб.
- [ ] П5 fix/3.x-ocr-problem-model — инварианты × уровни × операции, находки/журнал/правила + миграция.
- [ ] П5 fix/3.x-ocr-findings-intake — приём находок пачкой.
- [ ] П5 fix/3.x-ocr-resolution-journal — журнал решений и обобщение в кандидат.
- [ ] П5 fix/3.x-ocr-rule-matcher — применение L1/L2, откат, бейдж на фото.
- [ ] П5 fix/3.x-ocr-rule-promotion — промоушен (2 подтверждения), понижение, метрики.
- [ ] П6 доп. пачки — пре-флайт фото, серверный черновик, паритет планшета, шаблоны зон, дедуп фото, пакетный режим.
Техдолг OCR: python_exe захардкожен под рабочий ПК; CLI-хвост auto_detector.py (модуль не используется); калибровка порога уверенности 0.3; проба GPU Quadro P620 (2 ГБ); ревизия CONTEXT (499 строк).

- [x] П2 fix/3.x-ocr-zones-autofill (влита 2026-12-15) — авто-добавление отсутствующих основных зон (Н/З, тип исследования, пробы, номер тары) в черновик поверх ручных; ручные не трогать; плашка со списком добавленных; сохранение только кнопкой. Источник: ожидание владельца после пачки zones-auto, 2026-12-15.

- [x] П4 fix/3.x-ocr-header-zones (влита 2026-12-22, мерж 4afe13e) — перечит зоны разбирает значение тем же парсером, что и первичное извлечение; парсер понимает искажения маркера № и пробелы вокруг дроби. Критерий переопределён: позиция не нужна, точность свелась к формату. Источник: пачка zones-auto, 2026-12-15.

- [x] П2 fix/3.x-ocr-zones-render (влита 2026-12-16; причина: подписи gated by drawMode + субпиксельная обводка; фикс unitsPerScreenPx) — рамки зон не рисуются на фото после F5 в режиме просмотра (чипы есть); проверить условие отрисовки в ImageWithBboxes (регион ~569-573) и формат bbox, приходящий с сервера. Источник: пачка zones-autofill, 2026-12-15.

- [x] П4 fix/3.x-ocr-zone-reread (влита 2026-12-16) — точечный повторный OCR зоны с подсказкой ожидаемого содержимого (тип зоны → allowlist/формат, включая дробь номера тары → min); триггер — кнопка «Перечитать зону» на чипе; оживить recognize_zone backend (мёртвый импорт в auto_detector). Источник: пачка zones-autofill, 2026-12-15.

- [x] П2 fix/3.x-ocr-zones-ui — часть 1 ✅ (влита 2026-12-23, мерж 81b59d5): компактная полоса зон над фото со сворачиванием; панель НАД фото, не поверх (1.149). Часть 2 (двойной клик без тумблера) ❌ отменена (1.150): вход неочевиден, тумблер понятнее. Источник: пачка zones-render, 2026-12-16.

- [x] П4 fix/3.x-ocr-zone-reread-hints (влита 2026-12-16) — подсказки распознавания через протокол демона (options: allowlist/mag_ratio/paragraph), тара → allowlist цифр + mag_ratio 2; затем веб-кнопка «Перечитать зону». Источник: пачка zone-reread, 2026-12-16.

- [x] П4 fix/3.x-ocr-zone-reread-web (влита 2026-12-16) — кнопка «Перечитать зону» на чипе зоны + плашка сырого текста/значения/уверенности (заход 3 пачки zone-reread). Источник: вариант А, 2026-12-16.

- [ ] П4 fix/3.x-ocr-zone-reread-quality — тюнинг распознавания одиночных цифр/дробей тары (отступы, апскейл, варианты allowlist); источник ISSUES 2026-12-16.

- [x] П4 fix/3.x-ocr-reread-verdicts (влита 2026-12-16) — после перечтения гасить/менять предупреждение «не распознан на фото» под полем; расширить проводку перечтения на ТИ/участок через справочники (надежда пользователя «так со всем»). Источник: пачка zone-reread-web, 2026-12-16.

- [x] П4 fix/3.x-ocr-prefill-canon (влита 2026-12-16) — канон Н/З прямо в префилле (normalizeWorkOrder/fixOrderZeros) + авто-применение после готовности справочников/префиксов (иначе 30 сырых строк при загрузке). Источник: device-check zones-validation, 2026-12-16.

- [x] П2 fix/3.x-ocr-zones-autosave (влита 2026-12-16) — режим А: авто-сохранение разметки (debounce ~1 с) + авто-применение при смене зон/слов; кнопки Применить/Сохранить убрать; защита ручных правок (только пустые поля или равные прошлому авто-значению); сценарная подсказка авто-зон (не хватает зоны X → добавил/сохранил/применил). Источник: пользователь, 2026-12-16.

- [x] П4 fix/3.x-ocr-check-existing-narrow (влита 2026-12-16) — сужать веб-сверку «Уже в БД» типом исследования/Н/З задачи (хук поддерживает, страница шлёт только numbers). Источник: zones-autosave, 2026-12-16.

- [x] П2 fix/3.x-ocr-zones-autosave-guard (влита 2026-12-16) — защита ручных правок полей от авто-применения (применять только пустые поля или равные прошлому авто-значению). Источник: zones-autosave, 2026-12-16.

- [x] П2 fix/3.x-ocr-list-integrity (закрыт оценкой 2026-12-16) — список проб теряет сырую строку (29 вместо 30, PRS06501077 пропадает) и строки розовеют при смене ТИ; разобрать по факту авто-режимов (префилл/авто-применение/дедуп). Источник: device-check narrow, 2026-12-16.

- [x] П2 fix/3.x-ocr-reasons-visibility (влита 2026-12-16) — причины ошибок (errorReasons) в тултипе бокса фото и строки списка: оператор видит, за что красный/розовый. Источник: list-integrity, 2026-12-16.

- [x] П2 fix/3.x-ocr-confirm-autofix-bulk (❌ отменено 2026-12-17, откат по §10; замена — auto-fix-trusted) — кнопка «Подтвердить авто-исправления (N)»: массовое подтверждение авто-фиксов канонизатора (буквы-двойники OCR), чтобы не кликать каждый бокс. Источник: reasons-visibility device-check, 2026-12-16.

- [x] П2 fix/3.x-ocr-auto-fix-trusted (влита 2026-12-17) — анализатор считает авто-фиксы канонизатора доверенными: без причины «исправлено автоматически — проверь», оценка ok (зелёный) без правок и кликов. Источник: откат bulk, 2026-12-17.

- [x] П2 fix/3.x-ocr-edits-persist (влита 2026-12-17) — правки слов переживают F5: hydrated-флаг персиста (StrictMode mount писал пустоту поверх памяти). Источник: bulk device-check, 2026-12-17.

- [x] П2 fix/3.x-ocr-list-sync (влита 2026-12-17) — префилл списка от edited words; сырая строка обновляется на месте при разборе; порядок по скважине; без дублей при авто+ручной правке. Источник: bulk device-check, 2026-12-17.

- [x] П2 fix/3.x-ocr-panel-collapse (влита 2026-12-17; в плане была под именем edits-panel-collapse) — панель правок свёрнута по умолчанию, заголовок одной строкой со счётчиками (editPanelCounts), раскрытие по клику.

- [x] П2 fix/3.x-ocr-ack-persist (влита 2026-12-17) — подтверждённые правки (acknowledged) переживают F5: сейчас после перезагрузки подтверждение требуется снова. Источник: list-sync device-check, 2026-12-17.

- [ ] П2 fix/3.x-ocr-confirm-free — убрать подтверждения ручных правок совсем: правка слова применяется сразу, откат крестиком на чипе; вердикт остаётся информативной подписью; счётчик панели без «не подтверждено». Решение пользователя 2026-12-17 («убрать»).

- [ ] П2 fix/3.x-ocr-learned-ui — экран выученных правил OCR: список пар буква→цифра со счётчиками применений, кнопка «забыть» ошибочное правило; серверная синхронизация уже есть (push/sync learnedRules). Источник: аудит learned, 2026-12-17.
- [x] П1 fix/3.x-ocr-zones-clear-hang (влита 2026-12-23, мерж 14828b1) — очистка стирает зоны, шапку и список, пустой набор на сервере, бар только в-flight (1.151, 1.152). Источник: наблюдение владельца, 2026-12-23.
- [x] П2 fix/3.x-ocr-zones-auto-gaps (влита 2026-12-23, мерж a13d9bc) — labelKind узнаёт «№», испорченный до Jё/Јё с цифрой; ТИ на 126 не находится: слова «ДГ» в OCR нет (решение А). Источник: фото задачи 126, 2026-12-23.
- [x] П2 fix/3.x-ocr-primary-clean (влита 2026-12-23, мерж 4db42ee) — один парсер Н/З: паритет квантификаторов, склейка без пробела, бэкфилл extracted (63 задачи); номер тары в зазоре колонок не чинился здесь — вынесен в zones-container-gap. Источник: задачи 125/126, 2026-12-23.
- [x] П2 fix/3.x-ocr-zones-container-gap (влита 2026-12-24, мерж ca0e0f0) — допроход зазора тары (ретраи двойного чтения, рамка по слову-цифре), паритет авто-зоны/F5 (web принимает серверные зоны), список проб без сырых дублей. Источник: device-check primary-clean, 2026-12-23.
- [x] П3 fix/3.x-ocr-sample-badges (влита 2026-12-24, мерж b98a9fe) — бейджи номеров проб в списке = кружки фото.
- [x] П2 fix/3.x-ocr-canon-gaps (влита 2026-12-24, мерж 52b70b8) — префилл ждёт справочники, чистка Н/З при перечите.
- [x] П3 fix/3.x-ocr-sample-order (влита 2026-12-24, мерж 459b5a1) — сортировка списка кликом по шапке (№/Пробы/Скважина), реверс.
- [x] П2 fix/3.x-ocr-order-canon-single (влита 2026-12-24, мерж a1de1fd) — один канон Н/З; префилл без сырого fallback.
- [x] П2 fix/3.x-ocr-photo-focus-sync (влита 2026-12-24, мерж bfcf68d) — обводка пробы на фото из одного источника с выбором в списке. Источник: И-13.
- [x] П2 fix/3.x-ocr-raw-dup-guard (влита 2026-12-24, мерж 638dd8a) — сырые дубли убраны структурно: канон-дедуп мержа, гард apply на справочники, узкий гард префилла.
- [x] П3 fix/3.x-ocr-sample-add-dialog (влита 2026-12-24, мерж 1e57ec4) — добавление по эталону карточки тары + дубль-гард на входе; диалог отменён владельцем.
- [x] П3 fix/3.x-ocr-sample-range-expand (влита 2026-12-24, мерж d86b6fe) — список строками проб, статусы по ячейке сессии, удаление по пробе; превью и персист вынесены в sample-range-preview-persist.
- [x] П3 fix/3.x-ocr-sample-range-preview-persist (влита 2026-12-24, мерж fbfd893) — превью с пометками, свободные куски диапазона, персист списка с hadStored против затирания префиллом.
- [ ] П3 fix/3.x-ocr-samples-server-persist — серверное поле draft у OCR-задачи (migration + api + backend-тесты): список и статусы переживают смену браузера/машины; заменяет localStorage-перист. Источник: владелец, 2026-12-24.
- [x] П3 fix/3.x-ocr-manual-badge (влита 2026-12-24, мерж 63ab9fd) — номера-продолжение для ручных проб, стабильные при сортировках.
- [x] П3 fix/3.x-ocr-sample-multi-select (влита 2026-12-24, мерж 68a72b4) — мультивыбор чекбоксами, bulk-удаление и смена статуса кнопками.
- [x] П3 fix/3.x-ocr-sample-select-photo-sync (влита 2026-12-24, мерж 422e996) — комбобокс 4 статусов, общий выбор список↔фото, Ctrl+клик, рамка выбора цвета активного выделения.
- [x] П3 fix/3.x-ocr-photo-sample-select (влита 2026-12-25, мерж 037fef5) — клик по боксу = активная проба + прокрутка списка (без галочки); Ctrl+клик = мультивыбор с галочками; клик по фону сбрасывает всё; компактная панель в одну строку.
- [x] П3 fix/3.x-ocr-photo-scroll-to-sample (влита 2026-12-25, мерж 86dc198) — панорама фото к боксу пробы при клике по строке списка: только если бокс вне экрана и зум > 100%; видимый бокс не дёргаем.
- [x] П3 fix/3.x-ocr-sample-status-edit (влита 2026-12-25, мерж a0a476a) — карточка пробы по карандашу: номер и статус применяются сразу в списке и боксе фото; массовый комбобокс статуса; режим редактора диапазона сохранён для потока тары.
- [x] П3 catalogs-crud (закрыта без кода 2026-12-25, решение владельца) — CRUD справочников уже есть: ModelViewSet ResearchType/Site/Laboratory + CatalogsPage с диалогами создания/правки и удалением под гардом can_delete; остаточные пробелы — в rework-пачки очереди.
- [ ] П3 fix/3.x-ocr-orgs-rework — Лаборатории→Организации (rename, без типа пока). П1a влита 2026-12-28 (мерж 351a78e), П1b1 влита 2026-12-28 (мерж 1b28093), П1b2 влита 2026-12-28 (мерж 40b6708), П1b3 влита 2026-12-28 (мерж 8abb7cb), П1b4 влита 2026-12-28 (мерж 3ceef6f), П1b5 влита 2026-12-28 (мерж 1142619), П2a влита 2026-12-28 (мерж a08856d), П2b влита 2026-12-28 (мерж 4706ce7), П2c влита 2026-12-28 (мерж 6482e8c), П2d влита 2026-12-28 (мерж aa8e56d), П3a влита 2026-12-28 (мерж 8b1dc76), П3b влита 2026-12-28 (мерж 97a2b40), П3c влита 2026-12-28 (мерж a5efaab): typedef снят, rename мобилки завершён (device-check отложен — нет планшета); остаток программы: П4 снятие алиаса маршрута (только после отложенного device-check планшета). Источник: владелец, 2026-12-24.
- [x] П3 fix/3.x-ocr-research-types-rework — название+слова поиска+описание; убрать sort_order (1.155). Backend влит 2026-12-28 (мерж 2fbdf58, миграция 0015), web влит 2026-12-28 (мерж 8988836): RT без sort_order, слова поиска в диалоге/колонке. Источник: владелец, 2026-12-24.
- [x] П3 fix/3.x-ocr-sites-rework ✅ (влит 2026-12-28: p1 4d61f11, web 345eb8e, p2a 8b91273, p2b 0be97ce; хвосты 2d85455/6f31199): код цифро-буквенный, слова распознавания, виды подготовки (граф), общие списки. Источник: владелец, 2026-12-24.
- [ ] П3 fix/3.x-ocr-pallet-types — типы поддонов, вместимость в тарах по типу тары. Источник: владелец, 2026-12-24.
- [ ] П3 fix/3.x-ocr-status-cascade — «Ожидает размещения» у тары и проб, каскад тары→пробы (1.153). Источник: владелец, 2026-12-24.
- [x] П3 fix/3.x-ocr-mobile-cell-manual ✅ (влита 2026-12-30, мерж e3d9cb2): пикер ячейки/стопки, удаление записи сессии, floor_place в recognize/approve (ocr 0008). Источник: владелец, 2026-12-24.
- [ ] П3 fix/3.x-print-batch-topology — П1 backend ✅ (мерж b3e02df: labels 0003, add-targets + раскрытие стеллажа, remove-target, смешанный QR PDF, 1.163). Осталось: П2 web, П3 mobile. Источник: владелец, 2026-12-30.
- [ ] П4 fix/3.x-floor-place-qr — QR места напольного хранения (FloorPlace.qr_code, payload) — требует обсуждения. Источник: пачка print-batch-topology, 2026-12-30.
- [ ] П3 fix/3.x-ocr-sample-mark-ocr — знаки выбранных проб→авто-статус; требует обсуждения (1.157). Источник: владелец, 2026-12-24.
- [ ] П3 fix/3.x-ocr-sample-range-parity — ручное добавление проб диапазоном как в создании тары (префикс/середина/от-до/цифры, выбор базы). Источник: пожелание владельца, 2026-12-23.
- [ ] П4 fix/3.x-ocr-sample-selected-marks — помечание проб «выбрано» (ручное + авто) и чтение ручных меток OCR (галочка/крестик/тире); требует обсуждения. Источник: пожелание владельца, 2026-12-23.

<!-- toc:auto -->

- [Стратегия](#стратегия)
- [⚡ Коротко](#коротко)
- [Ближайший план](#ближайший-план)
- [Следующие серии (план)](#следующие-серии-план)
- [Требует обсуждения (серия 2.x-lifecycle)](#требует-обсуждения-серия-2x-lifecycle)
- [Запланированные фичи](#запланированные-фичи)
- [🔧 Технический долг](#технический-долг)
- [Отложено (🔮)](#отложено)
- [Архив серий](#архив-серий)
- [Серия 3.x-mobile-gap (бэклог gap-анализа 2026-11-24)](#серия-3x-mobile-gap-бэклог-gap-анализа-2026-11-24)
- [Серия 3.x-topology-redesign (бэклог 2026-11-25)](#серия-3x-topology-redesign-бэклог-2026-11-25)
- [topology-zones — напольные зоны (дизайн 2026-11-27)](#topology-zones-напольные-зоны-дизайн-2026-11-27)
- [zones-stack-ui — схема зон через дерево (дизайн 2026-11-27)](#zones-stack-ui-схема-зон-через-дерево-дизайн-2026-11-27)
- [Закрыто: зоны (2026-12-02)](#закрыто-зоны-2026-12-02)
- [Очередь зон/OCR](#очередь-зонocr)
  - [Принцип паритета платформ (2026-12-04)](#принцип-паритета-платформ-2026-12-04)
  - [Единообразие интерфейсов и аудит порта (2026-12-04, по коду)](#единообразие-интерфейсов-и-аудит-порта-2026-12-04-по-коду)
  - [zones-create-mobile закрыт (2026-12-04, девайс-чек отложен)](#zones-create-mobile-закрыт-2026-12-04-девайс-чек-отложен)
  - [mobile-place-card закрыт (2026-12-04, девайс-чек отложен)](#mobile-place-card-закрыт-2026-12-04-девайс-чек-отложен)
  - [mobile-sorting-helper закрыт (2026-12-04, девайс-чек отложен)](#mobile-sorting-helper-закрыт-2026-12-04-девайс-чек-отложен)
  - [mobile-smart-suggestions закрыт (2026-12-04, девайс-чек отложен)](#mobile-smart-suggestions-закрыт-2026-12-04-девайс-чек-отложен)
  - [mobile-sample-registry закрыт (2026-12-04, девайс-чек отложен)](#mobile-sample-registry-закрыт-2026-12-04-девайс-чек-отложен)
  - [mobile-print-batches закрыт (2026-12-05, девайс-чек отложен)](#mobile-print-batches-закрыт-2026-12-05-девайс-чек-отложен)
  - [mobile-zones-edit закрыт (2026-12-05, девайс-чек отложен)](#mobile-zones-edit-закрыт-2026-12-05-девайс-чек-отложен)
  - [Эпик offline-uuid (решение А, 2026-12-06)](#эпик-offline-uuid-решение-а-2026-12-06)
- [OCR-роадмап 2026-12-15 (приоритеты П1–П6)](#ocr-роадмап-2026-12-15-приоритеты-п1п6)
