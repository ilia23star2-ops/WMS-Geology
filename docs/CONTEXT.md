# CONTEXT.md — где мы сейчас

Одна страница. Обновляется в конце каждой сессии.
ИИ читает третьим (после `RULES.md` и `PROJECT.md`).

**Дата обновления:** 2026-12-16

---

## Где мы

**Активная серия:** `feature/3.x-migration` (OCR, переоткрыта 2026-11-13).
**Ветка:** `feature/3.x-migration`.

**Текущий заход:** серия `3.x-topology-redesign`: ux-mobile ✅, ux-web ✅, cell-count ✅, cell-card-ui ✅ (веб), cell-card-ui-mobile ✅ (мобилка), cell-select-mobile ✅, topology-scheme ✅, topology-capacity ✅ (N/лимит + градация; миграция 0013 max_on_floor_pallet), topology-scan ✅ (веб: все типы; мобилка: ячейка), topology-labels ✅ (section_code/tier_code на плитках). Далее: topology-scheme-mobile (схема стеллажа/секции на мобилке), затем topology-zones, topology-constructor, topology-cell-edit, topology-stats. Известная мелочь: на очень широком экране карточки не растягиваются (auto-fit) — вернёмся в topology-stats.
Остаток OCR: роадмап П1–П6 в PLAN.md (6e-4 закрыт; открыты 6k, 6f-2, mobile SyncQueue OCR, 8 fallback).

**Тесты (замерено 2026-11-23, run.sh all на рабочем ПК):**
- **Backend: 1054** (в т.ч. **149** в `apps.ocr`)
- **Web: 242** (27 файлов)
- **Mobile: 402**

### Закрыто в серии OCR (последнее сверху)

- **sync-audit + ui-insets-a** ✅ — слияние полей при конфликте, экран расхождений, prune устаревших справочников (оба пути), русские тексты ошибок, нижний inset. Mobile 275 → 387 тестов.
- **6e-5-ocr-memory** ✅ — память исправлений OCR: модель (миграция 0005) → обучение в approve → чтение в резолвере. 4 захода, apps/ocr 134 → 149.

- **6e-4-resolve** ✅ — единый серверный резолвер зон: канонизатор → резолвер по справочникам БД → вердикты в API → персист в raw_ocr_data → web-чип → мобильный SnackBar. 7 заходов, +30 тестов.
- **agent-infra** ✅ — CI реально гоняет тесты, scripts/agent/run.sh, job Report (agent/reports/LATEST.md). 3 захода.
- **6e-3-backend** ✅ `bae05c7` — имя пакета: авто «адрес ячейки + дата» / вручную; web — inline-переименование и пользователь в списке; mobile — поле «Имя пакета», `name` уходит первым `recognize`; SENT-гард; `POST /zones/` пересчитывает `extracted`. Device-check: пакет #32 «Тара мобайл», #29 автоимя.
- **6e-2-web-7-web** ✅ — Н/З и его OCR-двойники (`TUT13209`) больше не считаются пробами; аудит учитывает зоны `sample` и скаляры шапки.
- **6e-3-web** ✅ — сессия оцифровки в web: каскадный выбор ячейки, записи с фото, очередь с прогрессом и SENT.
- **6e-2-web-2/4/5/6, fix5–fix8** ✅ — инлайн-правка токена, зум/панорама/яркость, рисование зон и авто-зоны, подсказки OCR-ошибок, обратный аудит, дубли-блокер, deep-link тары.
- **6e-2 / 6e-2-site / 6e-2-site-fix2** ✅ — разметка зон на мобилке, тип зоны «Участок», `_pick_scalar`, `_fix_leading_confusion`.
- **6e-a1…a3, 6e-1** ✅ — сессионный экран OCR, отправка сессии, один вход «Оцифровка».
- **6f-1, 5b–5f, 6i** ✅ — approve с `cell_id`, web-проверка, списки батчей, zones+mapping, preprocess.

**Серия `3.x-offline`** (бранч `fix/2.x-mobile-bundle-c-2`) — на паузе.
**Серии `2.x-lifecycle`, `2.x-shipments`, `2.x-smart-input`, `2.x-lab-portal`, `2.x-rbac`** — закрыты.

### Что осталось (OCR)



- **Разрывы аудита mobile:** каскад выбора ячейки — заглушка; очередь фото без статусов; сессия не переживает перезапуск; авто-зон нет.
- **`c-3.x-migration-8`** — web fallback без зон.
- **ТД-78/79/80/82/83/84/85/86/93/94/96** — см. `PLAN.md`.

### Известные грабли

- **BOM в `mobile/android/gradle.properties`** молча отключает первую строку (`org.gradle.jvmargs`) → D8 падает с OOM при любом `-Xmx`. Проверять фактический `-Xmx` демона.
- **`work-pc-setup/setup.ps1`** шаг 2 **удаляет** `D:\Dev\maven-local`, а в `work-pc-setup/maven-local/` нет `io/flutter`. После запуска восстанавливать артефакты из кэша Gradle. Шага проводки `allprojects.repositories` в скрипте нет.
- **`WMS-Build-Pack/gradle-caches/9.3.1/install_build_env.ps1`** — **не запускать**: сносит `~/.gradle/caches` и копирует из несуществующих путей.
- **Сборка APK на работе (офлайн):** `maven-local` первым в `allprojects.repositories` → `flutter build apk --debug --target-platform android-arm64 --android-skip-build-dependency-validation --dart-define=API_HOST=127.0.0.1 --dart-define=API_SCHEME=http`.
- **applicationId мобилки** — `com.wmsgeology.wms_geology_mobile` (не `com.example.…`).
- **Python и пути:** Windows-Python не понимает MSYS2 `/tmp` — писать в относительный путь, вывод в UTF-8 файл.
- **Троттлинг логина (429)** — перезапуск backend сбрасывает счётчик (кэш в памяти процесса).
- **`ocr_runner.py`** — `python_exe` захардкожен (ТД-79), вне рабочего ПК не заведётся.
- **`npm run build`** — падает на pre-existing MUI 9 в 5 файлах (ТД-81/92). Dev работает.
- **Буфер чата:** `wms_report` шлёт base64 через stdin; сводки >24 КБ молча не копируются.

---

## Стратегия разработки

> **Web — основной клиент. Mobile — по требованию.**

1. **Web-фичи — первый приоритет.**
2. **Mobile — по требованию.**
3. **Роли и права — после.**
4. **`Receipt`** — только для Excel и акта приёмки.

---

## Что готово

### Инфраструктура
- Python 3.14 + Poetry + Django 5.2 + DRF.
- PostgreSQL: Docker (домашний) / портативный (рабочий).
- JWT, OpenAPI, 11 приложений (в т.ч. `apps.ocr`).
- Node 24, Vite 8, React 19, MUI 9.
- Flutter 3.47 + Dart 3.13 + mobile_scanner 7.4.2.
- EasyOCR на портативном Python 3.12 (`D:\Dev\python312`, только рабочий ПК).
- CI: `.github/workflows/ci.yml`.

### Backend (1016 тестов)

| Приложение | Что внутри |
|---|---|
| `storage` | Топология, Pallet, ContainerType, Container (+draft, PENDING_FILLING, DISPOSED, parent), bulk-create, fill-samples, bulk-place, create-in-cell, history, `current_holder`, suggestions |
| `samples` | ResearchType, Site, Laboratory, Well, Sample (+is_encrypted, parent, DISPOSED, SELECTED), SampleWorkOrder, sync, `encrypt` |
| `work_orders` | WorkOrder (self-ref + site, admin, samples_count) |
| `receiving` | Receipt, ReceiptItem, ImportSession, conflicts, act |
| `picking` | PickList, Shipment (+direction), ShipmentItem, ShipmentContainerItem, `repack-samples` |
| `movements` | MoveOperation, MoveOperationItem |
| `inventory` | InventorySession, InventoryScan, ActualizationTask |
| `users` | Role, UserProfile (+laboratory), AuditLog, JWT, `permissions.py` |
| `labels` | QR-сервис, PDF-этикетки, PrintBatch, act_service |
| **`ocr`** (112) | **`OcrBatch` (+name), `OcrTask` (+zones, cell, sent_at), `recognize` (+zones_json, name), `zones` (пересчёт extracted), `approve`, `batches`, `mapping.py`, SENT-гард** |

### Web (React, 235 юнит-тестов)

| Раздел | Что внутри |
|---|---|
| Аутентификация | Zustand, login, protected routes, JWT-интерцептор |
| Layout | MUI sidebar + header по ролям |
| Тара | DataGrid, фильтры, CRUD, PDF, bulk-print, заполнение |
| Пробы | Дерево-таблица, `SampleEditDialog`, геометка |
| Отправка | `ShipmentsPage`, `ShipmentDetailPage`, диалоги |
| **OCR** | **`OcrBatchesPage` (имя inline, пользователь), `OcrBatchDetailPage`, `OcrSessionPage` (каскад, очередь, SENT), `OcrReviewPage` (зоны, авто-зоны, аудит проб, подсказки, готовность), `RangeEditDialog`, `SmartAutocomplete`** |

### Mobile (Flutter, 273 юнит-теста)

| Раздел | Что внутри |
|---|---|
| Офлайн | SQLite, SyncService, SyncQueue, Deferred Login, Auto-detect |
| Сеть | `NetworkProbe`, `NetworkStatusProvider`, `NetworkBadge` |
| Тара | фильтры, пагинация, офлайн-кэш, создание, карточка, заполнение |
| Пробы | поиск, bulk-статус, офлайн-редактирование |
| PDF | online + offline на Dart |
| **OCR** | **`OcrSessionScreen` (имя пакета, отправка, прогресс), `OcrCellScreen`, разметка зон (drag, zoom/pan, чипы)** |

### Документация
- `PROJECT`, `CONTEXT`, `DECISIONS`, `DATABASE`, `API`, `SCENARIOS`, `UI`, `TESTING`, `PLAN`, `PROGRESS`, `ISSUES`, `AGENTS`, `COMMANDS`.

---

## Не трогать

- `RULES.md`, `TEMPLATES.md`.
- Утверждённые решения в `DECISIONS.md`.
- Файл `.env` (только `.env.example`).
- Ветка `fix/2.x-mobile-bundle-c-2` (WIP).
- `work-pc-setup/`, `wms-bundle/`, `D:\Dev\maven-local`, `D:\Dev\android-sdk\ndk\28.2.13676358`.
- Машинные `mobile/android/*` — **не коммитить** (п.15).

---

## Порядок чтения для нового ИИ

1. `RULES.md`
2. `PROJECT.md`
3. `CONTEXT.md` (этот файл)
4. `PLAN.md`
5. `AGENTS.md` — если работа автономным агентом

## Текущее состояние (2026-12-02)
- Серия feature/3.x-migration; зонные пачки закрыты (zones-stack-ui, zones-stack-interact, floor-sample-status).
- Следующая: topology-ocr-create, затем mobile-cell-container-view, topology-locate, zones-mobile.
- Счётчики: web vitest 264; backend storage+samples 330.


## Состояние после topology-ocr-create (2026-12-02)
- OCR из ячейки стеллажа работает; напольная цель — открытый пункт topology-ocr-floor.
- Очередь: mobile-create-ux, zones-create-mobile, web-zone-create, topology-ocr-floor, topology-locate-levels.
- Презентация для показа: docs/report (16 слайдов, интерактив, LAN-ссылки).


## 2026-12-02 — конец дня (статус на завтра)
- Серия feature/3.x-migration, дерево чистое. Закрыто сегодня: mobile-sheet-label, topology-locate, zones-mobile, mobile-lint-zones (7 заходов: lint, схемы уровнем выше, выделение уровня, тап=выделение/шеврон=раскрытие), docs: ui-parity, lan-run (§0.15/§3.6).
- ОТКРЫТА пачка fix/3.x-mobile-create-ux: заход 1 (единый диалог создания — родитель авто из выбранного узла, понятные подписи вместо «код», счётчики секций/ярусов/ячеек с авто-созданием детей) ВЫДАН, юнит-тесты и device-check НЕ пройдены — завтра начать с выполнения блока захода 1.
- Очередь после неё: zones-create-mobile, web-zone-create, topology-ocr-floor, topology-locate-levels.
- Памятка: перед backend поднять БД (§0.1/§0.15 COMMANDS.md); веб для других ПК — §0.15/§3.6; правило гейта mobile по диагностикам файлов — в PROJECT.md.


## 2026-12-03 — веб-порядок закрыт
- web-topology-order смерджен; очередь: mobile-create-ux (ОТКРЫТА, девайс-чек отложен до планшета), zones-create-mobile, web-zone-create, topology-ocr-floor, topology-locate-levels, topology-data-audit.
- Наблюдение: секции 7–9 стеллажа 2 без ярусов — аудит данных (topology-data-audit), не блокер.


## 2026-12-03 — web-zone-create закрыт
- Следующая веб-пачка: web-create-ux (единый диалог создания из «+» комнаты: Стеллаж/Зона + характеристики с авто-созданием детей; подписи «Номер/Обозначение» вместо «Код»; описание узла мелким текстом в дереве).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до появления планшета; после планшета — девайс-чек и закрытие, затем zones-create-mobile.
- Очередь: web-create-ux, mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-03 — диагностика схемы
- Дырки ярусов в веб-схеме = обрезка пагинации в fetchList (данные целые: 61 ярус, у всех секций A–D). Тормоза = запрос на каждый ярус. Пачка topology-scheme-perf после закрытия web-create-ux.
- web-create-ux: заходы 1–4в запушены, диалоги проверены в браузере; ждёт «норм» для закрытия.


## 2026-12-03 — web-create-ux закрыт
- Следующая пачка: topology-scheme-perf (обход пагинации ярусов, один запрос ячеек, сортировка ярусов по коду A–D в дереве и schemeRows).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; добавить авто-выбор свободного яруса (паритет с веб заходом 5).
- Очередь далее: floor-stack-gravity, mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-03 — порядок ярусов закрыт
- Следующая пачка: topology-cells-batch (fetchAllPages для useAllTiers — дырки ярусов у последних секций; один запрос всех ячеек + клиентская фильтрация вместо ~52 запросов — тормоза схемы стеллажа).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; добавить авто-выбор свободного яруса (паритет с веб).


## 2026-12-03 — topology-cells-batch закрыт
- Следующая пачка: floor-stack-gravity (backend: при удалении тары из стопки тара выше опускается на уровень ниже; тесты).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; добавить авто-выбор свободного яруса A–D (паритет с веб заходом 5) и подсказки по иерархии.
- Очередь далее: mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-03 — floor-stack-gravity закрыт
- Следующая пачка: place-card-web (карточка места + «Убрать с места» + перенос напольной тары), затем address-legend-web.
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; авто-выбор свободного яруса + подсказки по иерархии (паритет с веб).
- Очередь далее: mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-03 — финиш сессии
- ОТКРЫТА fix/3.x-place-card-web (заходы 1–6 запушены, device-check подтверждён скриншотами): ждёт «норм» для merge. Состав: карточка места (короткий адрес+легенда, Убрать с места), Хранится в (ACTIVE-only, стиль мета), цвета чипов проб, floor_address backend, пол-режим размещения Комната/Зона/Ряд/Стопка (ярус авто лесенкой).
- ОТКРЫТА fix/3.x-mobile-create-ux (заходы 1–5 запушены): девайс-чек отложен до планшета; добавить авто-выбор свободного яруса и подсказки по иерархии (паритет с веб).
- Очередь: zones-crud-tree (правки/удаление рядов и стопок через дерево + backend-защита), sorting-helper-zones, mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.
- Ярус в стопке не выбирается вручную by design: физически только сверху (гравитация запрещает дырки).


## 2026-12-04 — place-card-web закрыт
- Следующая пачка: zones-crud-tree (правки/удаление рядов и стопок через дерево + backend-защита удаления при таре).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; добавить авто-выбор свободного яруса и подсказки по иерархии (паритет с веб).
- Очередь далее: sorting-helper-zones, mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-04 — zones-crud-tree закрыт
- Следующая пачка: sorting-helper-zones (помощник размещения учитывает зоны/ряды/стопки, свободный ярус = верх+1).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; авто-выбор свободного яруса и подсказки по иерархии (паритет с веб).
- Очередь далее: mobile-tree-description, zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-04 — sorting-helper-zones закрыт
- Следующая пачка: mobile-tree-description (описания узлов дерева на мобильном, паритет с веб).
- ОТКРЫТА fix/3.x-mobile-create-ux: девайс-чек отложен до планшета; авто-выбор свободного яруса и подсказки по иерархии.
- Очередь далее: zones-create-mobile, topology-ocr-floor, topology-locate-levels, topology-data-audit.


## 2026-12-04 — паритет платформ закреплён
- Правило: большинство функций для web и mobile, web-first порядок; исключения по техвозможностям (скан mobile, OCR/Excel web). PROJECT.md §Стратегия обновлён.
- Очередь mobile: zones-create-mobile → mobile-place-card → mobile-sorting-helper → mobile-smart-suggestions → P1 → mobile-pool → P0.
- ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description (заходы 1-2 запушены), fix/3.x-mobile-create-ux.


## 2026-12-04 — единообразие интерфейсов web и mobile
- Тексты UI и сценарии сверять с web-эталоном при порте; отступления только по техневозможности (камера/OCR).
- Аудит порта зафиксирован в PLAN; новый пункт mobile-repack; PROJECT.md §Стратегия дополнен паритетом и единообразием.


## 2026-12-04 — канон карточки docs/PROJECT.md
- Читать карточку из docs/PROJECT.md (корневой PROJECT.md — указатель). Стратегия: паритет платформ + единообразие интерфейсов.


## 2026-12-04 — zones-create-mobile закрыт, очередь mobile-place-card
- Закрыто: zones-create-mobile (девайс-чек отложен). ОТКРЫТЫ/отложены: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Следующая пачка: mobile-place-card (карточка стопки с действиями, паритет web PlaceCardDialog).


## 2026-12-04 — mobile-place-card закрыт, очередь mobile-sorting-helper
- Закрыто: mobile-place-card (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Следующая пачка: mobile-sorting-helper (скоринг, кандидаты-стопки, свободный ярус, Разместить все — паритет web SuggestPlacementDialog).


## 2026-12-04 — mobile-sorting-helper закрыт, очередь mobile-smart-suggestions
- Закрыто: mobile-sorting-helper (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Следующая пачка: mobile-smart-suggestions (подсказки ввода Н/З/ТИ/участок, паритет веб-автокомплита).


## 2026-12-04 — mobile-smart-suggestions закрыт, очередь: P1 реестр проб / партии печати
- Закрыто: mobile-smart-suggestions (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Следующая пачка: паритет веб-реестров — реестр проб (группировка, фильтры, действия утилизация/восстановление) и партии печати на планшете.


## 2026-12-04 — mobile-sample-registry закрыт, очередь: партии печати
- Закрыто: mobile-sample-registry (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Накопленные девайс-чеки при появлении планшета: zones-create, place-card, sorting-helper, smart-suggestions, sample-registry, mobile-tree-description, mobile-create-ux.
- Следующая пачка: партии печати на планшете (паритет web PrintBatchesPage, локальный PDF-контур уже есть: label_service + label_pdf_generator).


## 2026-12-05 — mobile-print-batches закрыт, очередь: zones-edit-mobile / zones-offline-create
- Закрыто: mobile-print-batches (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Накопленные девайс-чеки при появлении планшета: zones-create, place-card, sorting-helper, smart-suggestions, sample-registry, print-batches, mobile-tree-description, mobile-create-ux.
- Следующая пачка: редактирование зон/рядов/стопок на планшете и офлайн-создание зон (паритет веб диалогов зон).


## 2026-12-05 — mobile-zones-edit закрыт, очередь: zones-offline-create / zones-edit-topology
- Закрыто: mobile-zones-edit (девайс-чек отложен). ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux.
- Следующие пачки: zones-offline-create (офлайн-очередь создания зон) и zones-edit-topology (правка/удаление в топологии).


## 2026-12-07 — этап 1 эпика offline-uuid закрыт, дальше этап 2
- Закрыто: offline-uuid-container-backend (uuid тары + идемпотентность, миграция 0015 применена на рабочем ПК).
- Очередь эпика: этап 2 мобильный local-first тары без remap (SQLite v9→v10), этап 3 единый бейдж и чистка артефактов id, этап 4 остальные сущности. zones-offline-create / zones-edit-topology — после эпика.
- ОТКРЫТЫ/отложены до планшета: fix/3.x-mobile-tree-description, fix/3.x-mobile-create-ux; девайс-чеки закрытых мобильных пачек накоплены.


## 2026-12-07 — этап 2 эпика offline-uuid закрыт
- Закрыто: offline-uuid-container-mobile (uuid тары на мобилке, привязка по uuid, единый бейдж, SQLite v10).
- Очередь: этап 3 остаток (бейдж и чистка временных id в samples_screen, print_batches_screen), этап 3б (единый контракт результата создания), этап 4 (справочники, зоны/ряды/стопки, пробы, партии печати), затем zones-offline-create / zones-edit-topology.
- Девайс-чек миграции SQLite v9→v10 на планшете отложен (планшета нет).


## 2026-12-07 — остаток этапа 3 закрыт, очередь: этап 3б, этап 4
- Закрыто: offline-uuid-3-labels (подписи тары). Очередь: этап 3б (единый контракт результата создания вместо разных queued/online текстов), этап 4 (справочники, зоны/ряды/стопки, пробы, партии печати), затем zones-offline-create / zones-edit-topology.


## 2026-12-07 — 3б-1 закрыт, очередь: 3б-2, 3б-3, этап 4
- Закрыто: offline-uuid-3b-create (единый текст результата создания тары и справочников).
- Очередь: 3б-2 (container_detail_screen 1136 строк, containers_list_screen, fill_container_content 774), 3б-3 (sample_edit_dialog 651, 4 места), затем этап 4 эпика (справочники, зоны/ряды/стопки, пробы, партии печати), после — zones-offline-create / zones-edit-topology.


## 2026-12-07 — 3б-2 закрыт, очередь: 3б-3, этап 4
- Закрыто: offline-uuid-3b-detail (единые тексты результата и бейдж в реестре тары, заполнении проб, карточке тары).
- Очередь: 3б-3 (sample_edit_dialog, 4 места с OnlineOutcome.queued), затем этап 4 эпика (справочники, зоны/ряды/стопки, пробы, партии печати), после — zones-offline-create / zones-edit-topology.


## 2026-12-07 — этап 3б завершён, следующий этап 4
- Закрыто: offline-uuid-3b-samples. Единый контракт результата (syncResultMessage) внедрён в создание тары и справочников, реестр тары, заполнение проб, карточку тары и правку пробы.
- Очередь: этап 4 эпика offline-uuid — остальные сущности по uuid-схеме (справочники, зоны/ряды/стопки с локальной таблицей, пробы, партии печати); после эпика — zones-offline-create / zones-edit-topology.
- Девайс-чеки мобильных пачек по-прежнему отложены до планшета.


## 2026-12-07 — этап 4а закрыт, следующий 4б
- Закрыто: offline-uuid-4-catalogs (uuid справочников + идемпотентный create, миграции применены).
- Очередь этапа 4: 4б мобильные справочники по uuid → 4в топология → 4г пробы (проектирование идемпотентности) → 4д зоны/ряды/стопки (локальная таблица) → 4е партии печати. После эпика — zones-offline-create / zones-edit-topology.
- Девайс-чеки мобильных пачек отложены до планшета.


## 2026-12-07 — этап 4б закрыт, следующий 4в (топология)
- Закрыто: offline-uuid-4b-mobile-catalogs (uuid справочников на мобилке + сверка uuid в пушере).
- Очередь: техдолг объединения генераторов uuid → 4в топология (Room/Rack/Section/Tier/Cell) → 4г пробы (проектирование идемпотентности: op_id или натуральный ключ) → 4д зоны/ряды/стопки (локальная таблица SQLite) → 4е партии печати. После эпика — zones-offline-create / zones-edit-topology.
- Девайс-чеки мобильных пачек отложены до планшета.


## 2026-12-07 — этап 4в закрыт, следующая разблокирующая пачка
- Закрыто: offline-uuid-4v-topology (uuid топологии + идемпотентность до валидаторов уникальности).
- Следующая: разблокирующая пачка — единый генератор uuid (newContainerUuid → newUuidV4) и full_address ячейки на сервере (блокер офлайн-создания топологии, см. ISSUES).
- Далее: 4г пробы (проектирование идемпотентности: op_id или натуральный ключ) → 4д зоны/ряды/стопки (локальная таблица SQLite) → 4е партии печати. После эпика — zones-offline-create / zones-edit-topology.


## 2026-12-07 — unlock-address закрыт, следующий этап 4г (пробы)
- Закрыто: серверный full_address ячейки (формат веба) + единый генератор uuid. Блокер офлайн-создания топологии снят.
- Следующая: этап 4г — пробы по uuid; идемпотентность спроектировать до правки (сервер раскрывает диапазоны → ключ по операции или натуральный ключ). Затем 4д зоны (локальная таблица) и 4е партии печати; после эпика — зоны-офлайн/топология.
- Девайс-чеки мобильных пачек отложены до планшета.


## 2026-12-07 — этап 4г закрыт, следующий 4д (зоны/ряды/стопки)
- Закрыто: идемпотентный fill-samples по op_id (бэкенд + мобилка). Полный регресс 1125 → 496 мобилка.
- Очередь: 4д зоны/ряды/стопки (офлайна нет вообще; локальная таблица + миграция + UI, проектирование до правки) → 4е партии печати. После эпика — зоны-офлайн/топология.


## 2026-12-07 — этап 4д закрыт, следующий этап 4е (партии печати)
- Закрыто: зоны/ряды/стопки по схеме эпика; офлайн-создание зон через существующий catalog (501 тест).
- Очередь: этап 4е — партии печати (сначала оценить необходимость офлайна). После эпика — zones-offline-create / zones-edit-topology.

2026-12-08 — этап 4е закрыт (оценкой без кода), эпик завершён
Закрыто: партии печати. Вердикт: офлайн не нужен — серверная сущность (batch_number серверный, статусы и PDF на сервере, container_id требует синхронизации). Эпик offline-uuid завершён.
Следующая: zones-offline-create / zones-edit-topology.

2026-12-08 — zones-offline-create закрыт (оценкой без кода)
Закрыто: офлайн-создание зон/рядов/стопок уже реализовано в offline-uuid-4д (CatalogService/catalog + sync_queue с uuid, кейсы пушера, remap, тесты zone_offline_uuid_test); записи ПЛАНА 502/547 отмечены.
Следующая: zones-edit-topology.

2026-12-08 — zones-edit-topology закрыт (заход 1, код)
Закрыто: правка/удаление зон/рядов/стопок в экране топологии mobile — иконки у узлов зоны/ряда, PlaceCardSheet с правкой/удалением стопки, единые тексты zone_confirm_texts (+6 тестов, mobile 507). analyze 0.
Отложено: узлы Стопка K в дереве mobile (паритет web) — пункт mobile-tree-stack-nodes в ПЛАНЕ; девайс-чек до планшета (ISSUES).

2026-12-08 — zones-device-fixes закрыт (6 заходов, код; девайс-чек отложен — пауза по решению владельца)
Закрыто: перезагрузка схемы на уровне ряда, скролл диалога зоны, плюс-колонка и предзаполнение номера стопки, узлы стопок в дереве, выбор ряда грузит схему, верхний свободный ярус и скролл сетки, авто-раскрытие узлов. mobile 514, analyze 0.
Очередь: mobile-auth-refresh → zones-offline-read → пачка B карточка ячейки → mobile-registry-p1 (529/530/531) → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — mobile-auth-refresh закрыт (заход 1, код; девайс-чек отложен — пауза)
Закрыто: single-flight refresh (параллельные 401 ждут один refresh) и skipRefresh — refresh-запрос не перехватывается собственной 401-петлёй. Устранены рекурсия и гонка ротации, стиравшая свежие токены. mobile 520, analyze 0.
Очередь: zones-offline-read → пачка B карточка ячейки → mobile-registry-p1 (529/530/531) → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — zones-offline-read закрыт (2 захода, код; девайс-чек отложен — пауза)
Закрыто: списки зон/рядов кэшируются в catalog (zone, zone_row) и читаются офлайн; схема зоны кэшируется целиком (вид zone_scheme) и отдаётся офлайн; ошибки не-сети пробрасываются, пустой кэш не подменяет ошибку. mobile 528, analyze 0.
Очередь: пачка B карточка ячейки → mobile-registry-p1 (529/530/531) → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — mobile-cell-card-actions (пачка B) закрыта (3 захода, код; девайс-чек отложен — пауза)
Закрыто: поиск и группировка тары по номеру/Н/З/ТИ (паритет web CellContentsDialog), три действия на строке тары, снятие с поддона с веб-подтверждением, поиск и действия в шторке ячейки. mobile 540, analyze 0.
Очередь: mobile-registry-p1 (529/530/531) → mobile-pool после веб-пула → P0 полевые; отдельно mobile-session-expired-ui.

2026-12-08 — mobile-registry-p1 закрыт (3 захода, код; девайс-чек отложен — пауза)
Закрыто: редактирование пробы из реестра (полный SampleEditDialog), якорь ячейки топологии из тары реестра, офлайн-кэш grouped с ключом страница+фильтры. mobile 551, analyze 0.
Очередь: mobile-add-containers (543) → mobile-repack (494) → mobile-session-expired-ui (497) → топологический паритет → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — mobile-add-containers закрыт (2 захода, код; девайс-чек отложен — пауза)
Закрыто: диалог добавления тар в партию печати (поиск по номеру, серверная пагинация по 50, исключение добавленных, сила-чекбокс, валидация) — паритет веб-эталона AddContainersDialog. mobile 560, analyze 0.
Очередь: mobile-repack (494) → mobile-session-expired-ui (497) → топологический паритет → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — mobile-repack заблокирован: эндпоинт /shipments/{id}/repack-samples/ отсутствует в бэкенде (задеплоен, не трогаем); веб-переупаковка привязана к отгрузке, а в мобилке экранов отгрузок нет. Ветка удалена без коммитов.
Очередь: mobile-session-expired-ui (497) → топологический паритет (451/457/435/447) → mobile-pool после веб-пула → P0 полевые.

2026-12-08 — mobile-session-expired-ui закрыт (3 захода, код; девайс-чек отложен — пауза)
Закрыто: распознавание истёкшей сессии (401 не-сетевой) и единый текст сигнала; сигнал интерцептор→сервис→провайдер (onSessionExpired, флаг isSessionExpired); экран «Сессия истекла, войдите заново» вместо молча пустого «Домой». mobile 569, analyze 0.
Docs: убраны устаревшие дубли чекбоксов web-zone-create/web-create-ux/floor-stack-gravity (каждый уже закрыт ниже по тексту 2026-12-03).
Очередь: topology-locate-levels (435) → топологический паритет (451/457/447) → mobile-pool после веб-пула → P0 полевые.

2026-12-09 — topology-locate-levels закрыт (веб-часть, 7 заходов)
Закрыто: переключатель уровней схемы Стеллаж|Секция|Ярус; уровень Ярус даёт срез по всем секциям; секция+ярус дают пересечение в любом порядке; клик по названию секции и метке яруса на схеме выбирает узел в дереве — синхронизация в обе стороны. web 302, типы чистые.
Грабля: CI-отчёт agent/reports/LATEST.md конфликтует при мерже любой ветки — брать сторону ветки и завершать мерж; блоки закрытия обязаны иметь guard на конфликт.
Остаток вынесен: topology-locate-levels-zones (Зона|Ряд|Стопка, веб), mobile-scheme-levels (порт на планшет).
Очередь: topology-locate-levels-zones → mobile-scheme-levels → топологический паритет (451/457/447) → mobile-pool после веб-пула → P0 полевые.

2026-12-09 — topology-locate-levels-zones закрыт (3 захода, веб)
Закрыто: переключатель Зона|Ряд|Стопка; уровень Стопка переиспользует сетку ряда с одним местом; клик по ряду и стопке на схеме выбирает узел в дереве, текущий выбор подсвечен. web 315, типы наших файлов чистые.
Долг: фикстуры zoneScheme.test.ts без description (tsc краснеет) — пункт techdebt-zonescheme-test-types, существовал до пачки.
Грабля фильтра типов: грепать ошибки tsc по началу строки с путём файла, а не по имени типа в тексте сообщения — иначе чужие ошибки прилипают к нашей пачке.
Очередь: mobile-scheme-levels (порт на планшет) → топологический паритет (451/457/447) → mobile-pool после веб-пула → P0 полевые.

2026-12-09 — mobile-scheme-levels закрыт (7 заходов, планшет)
Закрыто: мобильный порт уровней и интерактива схемы в паритете с веб (пачки 435 и зонных уровней). Переключатели на чипах, срез яруса, пересечение секция×ярус, кликабельные подписи с подсветкой, синхронизация схемы и дерева в обе стороны. mobile 603, analyze 0.
Девайс-чек отложен: планшета нет; проверка на устройстве вынесена пунктом mobile-scheme-levels-device-check.
Грабля патча рендера: заменять ветку целиком с закрытыми скобками — замена только её первой строки ломает структуру (analyze: expected_token).
Очередь: топологический паритет (451/457/447) → mobile-pool после веб-пула → P0 полевые.

2026-12-09 — уточнение очереди и чистка веток
Исправление: ссылки 451/457/447 в прежних строках очереди были номерами строк ПЛАНа, а не идентификаторами пунктов — ориентир был ложным.
Реальная очередь по именам: techdebt-zonescheme-test-types → mobile-create-ux (ветка есть, не влита) → mobile-tree-description (ветка есть, не влита) → topology-data-audit → topology-ocr-floor → mobile-pool после веб-пула → P0 полевые.
Отложено: mobile-scheme-levels-device-check (нет планшета), mobile-repack (нет эндпоинта repack-samples), mobile-pool (ждёт веб-пул).
Чистка: 11 влитых локальных веток fix/3.x-* удалены; mobile-create-ux и mobile-tree-description оставлены — работа не завершена.

2026-12-09 — ocr-quality-a закрыт (3 захода, бэкенд)
Закрыто: канонизация OCR-кодов проб и дедуп. Главная боль по 6 реальным фото — авто-разметка шапки (поля пустые во всех задачах), вынесена отдельными пунктами.
Авто-зоны живут на вебе: useZoneDrawing.autoDetect вызывает клиентскую detectZones. Бэкендовый auto_detector.py мёртв: нет вызовов, нет synonyms.json, формат bbox несовместим с mapping.
Грабля шелла: bash внутри двойных кавычек схлопывает удвоенный обратный слэш — в node-патчах строить его через String.fromCharCode(92), иначе якорь с регуляркой не совпадёт.
Грабля CI: коммит-блок обязан делать pull перед push, иначе отчёт CI отклоняет push и блок уезжает дальше с локальным мержом.
Очередь OCR: ocr-autozones-header → ocr-well-split → ocr-site-prefix-list → ocr-review-bulk-fix.

2026-12-09 — ocr-autozones-header закрыт (7 заходов, web)
Закрыто: авто-разметка шапки OCR (Н/З, номер тары, тип исследования) на реальных фото 76-81.
OCR читает № как Jg/Ng/Nё, з как з/3, ноль как O — все варианты учтены в labelKind и parseContainerLabel.
Справочник типов содержит дубли-перестановки (АД/ДА) как обходной путь пользователя; код терпит перестановку (ДГ→ГД) с приоритетом точного совпадения, данные не мигрировали.
Грабля: bash внутри двойных кавычек съедает удвоенный обратный слэш — в node-патчах все слэши через String.fromCharCode(92).
Грабля: upper() в zoneExtract нормализует Ё→Е ДО regexp метки — вариант Nё нужно писать как N[ЁЕ].
Грабля: старый тест может закреплять баг (ждал 02-КОПТО0098) — после фикса обновлять ожидание, а не код.
Очередь OCR: ocr-workorder-split → ocr-well-split → ocr-site-prefix-list → ocr-review-bulk-fix.

2026-12-09 — ocr-workorder-split закрыт (4 захода, web)
Закрыто: Н/З из нескольких слов и со скобками, тип и участок запасными путями, номер тары между колонками.
Грабля: якоря правок устаревают после соседних заходов (строка с pairHit, однострочный импорт) — перед патчем перечитывать текущий текст.
Грабля: pickScalar вырезает скобки из Н/З, поэтому тип из (ДА) надо брать из сырого текста зоны, а не из извлечённого значения.
Два семейства этикеток: старые (без QR, свободная раскладка) и новые (QR, фиксированные Уч:/Н/З:/Исп:/№: сверху). Захваты между колонками работают только на старых двухколоночных.
Очередь OCR: ocr-container-gap-guard → ocr-new-label-layout → ocr-well-split → ocr-site-prefix-list → ocr-review-bulk-fix.

2026-12-09 — ocr-container-gap-guard закрыт (2 захода, web)
Закрыто: ложный захват номера тары из нумерации п/п на многоколоночных этикетках.
Грабля: «одиночная цифра в зазоре» недостаточно — OCR может не прочитать соседей ряда (10 без 11/12); правило зазора ограничили двумя колонками проб.
Запрошено пользователем и записано: авто-зоны сразу после OCR; самоисправление проб по известным данным; обучение правил исправлений (требует дизайна).
Payload QR новых этикеток всё ещё не подтверждён — ocr-new-label-layout ждёт ответа А/Б/В.
Очередь OCR: ocr-autodetect-after-ocr → ocr-new-label-layout → ocr-sample-autocorrect → ocr-sample-rules-learn → ocr-well-split → ocr-site-prefix-list → ocr-review-bulk-fix.

2026-12-09 — ocr-autodetect-after-ocr закрыт (2 захода, web)
Закрыто: авто-зоны без кнопки при открытии задачи; Н/З с хвостом из букв-двойников.
Грабля: файл захода (useZoneDrawing.ts) остался незакоммиченным — перед коммитом сверять git status со списком файлов захода.
Грабля: якорь импорта по закрывающей скобке вместе с from съедает её на однострочном импорте — менять span от начала import до конца from-фрагмента.
Грабля: push может быть отклонён отчётом CI на удалёнке — fetch + merge --theirs LATEST.md + push.
Очередь OCR: ocr-new-label-layout (ждёт payload QR: А/Б/В) → ocr-sample-autocorrect → ocr-sample-rules-learn → ocr-well-split → ocr-site-prefix-list → ocr-review-bulk-fix.


2026-12-10 — ocr-sample-fixloop закрыт (4 захода, web)
Закрыто: единый источник правды проб (анализатор), панель компактная с дедуп, связка один-к-одному.
Грабля: несколько источников статуса (okrasка/панель/счётчик) расходятся — питать всё из одного анализатора.
Грабля: терпимое oneEditApart без один-к-одному даёт один бокс на несколько проб.
Открыто: гранулярность bbox (OCR склейка/координаты) — ocr-sample-bbox-granularity.
Поглощено: autocorrect→classifier-registry; rules-learn→rules-local/persist/autodiscover; review-bulk-fix→review-loop.
Очередь: classifier-registry → review-loop(+bbox) → rules-local → rules-persist(миграция?) → autodiscover → new-label-layout(QR?) → lexicon → preprocess.


2026-12-10 — classifier-registry закрыт (3 захода, web)
Закрыто: реестр причин, детектор склейки, группа в панели, безопасное разрешение склейки.
Грабля: жадный head забирает I в префикс — хвост считать от известного префикса.
Грабля: склейка=сегментация OCR; авто-предложение только при однозначном контексте (пропуски/разные скважины/горизонталь → ручной/re-OCR).
Перенесено в review-loop: диалог разрешения склейки (crop+ввод двух), полная перегруппировка панели по реестру, нумерация на фото, клик-цикл, раскладка, обводка, ghost-diff, откат, клавиатура, bulk.
Очередь 6 пачек: fixloop✅ → classifier✅ → review-loop → rules-local → rules-persist(миграция?) → autodiscover; backlog new-label-layout(QR?)/lexicon/preprocess.

2026-12-10 — зафиксирована архитектура канонизатор/анализатор (см. DECISIONS). per-row влит (11 заходов). photo-overlay закрыта без кода (идея в visualization). Следующие пачки: canonicalizer-structural, analyzer-grading, ocr-visualization, rules-learned. Открытых пачек нет.

2026-12-10 — пачка fix/3.x-ocr-canonicalizer-structural закрыта (5 заходов, влита в feature/3.x-migration). Решения: список проб самособирается после появления зон (3-5 с после открытия — это норма); счётчик фото = counts.photo (включая вторые половины склеек); контракт «нет зон = пусто» (тесты передают зону); бейджи непрерывны по пробам и масштабируются с зумом; кириллица→латиница без справочника (пробы = латиница). Открытых пачек нет. Следующая: ocr-visualization.

2026-12-10 — пачка fix/3.x-ocr-visualization закрыта (2 захода, влита в feature/3.x-migration). Решения: палитра фото=список через sampleWordColor (зелёный=чисто, фиолетовый=авто-фикс, красный=проблема, null=не проба); клик по чипу проблемы (missing/склейка/OCR-подсказка) ставит highlightWord → голубое кольцо на боксе, повторный клик снимает; список проб самособирается после зон (20-22 строки на #81). Открытый край: ручная правка, чей clean не парсится, не добавляется в список (чинить в analyzer-grading как raw-строку). Открытых пачек нет. Следующая: analyzer-grading.

2026-12-11 — пачка fix/3.x-ocr-analyzer-grading закрыта (6 заходов, влита в feature/3.x-migration). Решения: непарсящаяся правка = raw-строка (не теряется); оценки ok/attention/bad/fixed; эталон = номера списка (fallback на фото при пустом списке); чистый формат (префикс+только цифры) = зелёный без порога уверенности; разделители/буквы в хвосте или чужой префикс = красный; цифровые подстановки/пропуски <=2 = жёлтый; авто-фикс до чистого формата = фиолетовый; насыщенная заливка проблемных боксов; оценки передаются в фото напрямую (не только через связку); список красится по grade; ручная правка = подтверждение = зелёный. Открытых пачек нет. Следующие: edit-persist (сохранение правок), rules-learned.

2026-12-11 — пачка fix/3.x-ocr-edit-persist закрыта (3 захода, влита в feature/3.x-migration). Решения: правки слов хранятся в localStorage по id задачи (безопасный parse); восстановление при открытии; сохранение при изменении с защитой от перезаписи до восстановления; после успешного подтверждения задачи ключ удаляется (forgetPersisted), правки в памяти текущей сессии сохраняются; неподтверждённые правки переживают перезагрузку. Открытых пачек нет. Следующая: rules-learned.

2026-12-11 — пачка fix/3.x-ocr-rules-learned закрыта (4 захода, влита в feature/3.x-migration). Решения: расширенный словарь двойников хвоста (O/Q/D→0, I/L→1, Z→2, E→3, A→4, S→5, G→6, T→7, B→8); выравнивание головы под префикс участка (та же длина, <=2 правок); обучение парам буква→цифра из подтверждённых правок (localStorage wms-ocr-learned, порог count>=2, кэш learnedMap с инвалидацией после merge); выученные пары применяются в хвосте normalizeToken. Открытых пачек нет. Отложенные решения: миграция rules-persist (backend), payload QR новых этикеток.

2026-12-11 — пачка fix/3.x-ocr-rules-persist закрыта (4 захода, влита 5e70096). Пары буква→цифра в OcrMemoryEntry zone_type=sample_char, миграция 0006; API /api/v1/ocr/char-rules/ GET/POST; фронт sync/push, localStorage offline-fallback. Межбраузерная проверка перенесена в device-check photo-canon. Текущая пачка: photo-canon (заход 1 подтверждение→зелёный применён).

2026-12-11 — пачка fix/3.x-ocr-photo-canon закрыта (3 захода, влита). Канон lossless на фото (canonTokenLossless: регистр/пробелы/кириллица→латиница +Э→E; цифры и разделители не трогает), сырой OCR в тултипе бокса, редактор предзаполняется каноном. Принудительный зелёный по факту подтверждения убран: цвет = оценка анализатора подтверждённого текста (правки уже идут через auditWords). Подтвердил мусор без правки → остаётся красным. Следующая: analyzer-consensus.

2026-12-11 — пачка fix/3.x-ocr-analyzer-consensus закрыта (3 захода, влита). Позиционный консенсус групп (якорь участка, вес conf, поддержка>=60%, исключение хвоста-номера, невалидные группы=красный); палитра А в оценках (худшая из консенсуса/списка, list-damage только при реальном списке); предложение правки с сохранением хвоста, within-group флаг длины, нарастание с пропусками. 496 vitest. Следующая: list-photo-sync (сведение списка и фото: замена вместо append, grade строки из слова фото, счётчики).

2026-12-14 — пачка fix/3.x-ocr-list-photo-sync закрыта (5 заходов, влита). Синхронизация списка и фото: canon cyr→lat в плане правки (update вместо дубля), focusBoth (бейдж/строка ↔ фото), бинарные ошибки + errorReasons, бейдж склейки + непрерывные бейджи, zone-apply добавляет неразобранные сырыми строками, findStaleRange-защита от дублей. 499 vitest. Следующая: fix/3.x-ocr-errors-ui.

2026-12-14 — пачка fix/3.x-ocr-errors-ui закрыта (6 заходов, влита). Бинарная модель ошибок вместо палитры А: зелёный = ошибок нет, красный = ошибка; причины в тултипе строки (не разбирается / нет консенсуса / отклонение от группы / повреждение номера / нет в списке / исправлено автоматически). Скважина (middle) только цифры. Чипы проблем: дедуп по номеру, plain-перечень по типу ошибки. Честные счётчики: ждут ручной правки = сырые строки, не хватает = номера вне списка и вне сырых, лишних = разобранные сверх покрытых. 506 vitest, tsc 21.

2026-12-14 — пачка fix/3.x-samples-check-existing закрыта (1 заход, влита). Backend: POST /api/v1/samples/check-existing/ — пакетная сверка номеров с БД (тип/наряд/скважина сужают), RBAC как чтение, утилизированные исключены. 1176 pytest. Следующая: fix/3.x-analyzer-db-crosscheck (web-флаг «уже в БД» + идемпотентность подтверждения).

2026-12-14 — пачка fix/3.x-analyzer-db-crosscheck закрыта (3 захода, влита). Web: сверка с БД через POST /api/v1/samples/check-existing/ (хук useCheckExisting); флаг «уже в БД» — синяя информационная строка списка + группа «Уже в БД» в панели проблем (чипы без повторов, клик → фокус). Идемпотентность на уровне задачи есть (status DONE); межзадачный скип существующих — пачка fix/3.x-approve-skip-existing. 509 vitest, tsc 21.

2026-12-14 — пачка fix/3.x-approve-skip-existing закрыта (2 захода, влита). approve_task режет существующие номера (в рамках типа исследования) помощником split_groups_skipping_existing; ответ дополнен samples_skipped_existing. Межзадачные дубли проб предотвращены. 1182 pytest. OCR-линейка 3.x-migration: сверка с БД (флаг «уже в БД») + скип при подтверждении завершены.

2026-12-15 — пачка fix/3.x-tsc-debt-1 закрыта (1 заход, влита): аннотация data в fetchAllPages (TS7022) + единый тип SuggestResponse в диалоге подсказок. tsc 21→12, vitest 509. Device-check пройден; замечание: кнопка «Разместить» без мгновенной реакции — пачка placement-feedback.

2026-12-15 — пачка fix/3.x-placement-feedback закрыта (2 захода, влита). Диалог подсказок: кнопка стопки блокируется + «Размещаем...» при isPending, у ячейки спиннер, PATCH стопки параллельные (Promise.all), после успеха инвалидируются container/container-history — статус карточки свежий без F5. vitest 509, tsc 12.

2026-12-15 — tsc-debt-2 закрыта (tsc 12→7, vitest 509, pytest 1182). Принят OCR-роадмап П1–П6: скорость → зоны → мобилка → конвейер → модель проблем → polish. Модель проблем: инварианты × уровни × операции, правила в БД, клиент считает находки (вариант А), порог промоушена 2. Железо рабочего ПК: i7-8700, 16 ГБ, Quadro P620 2 ГБ, проект на HDD. Следующая пачка: fix/3.x-ocr-speed-baseline.

2026-12-15 — пачка fix/3.x-ocr-speed-baseline закрыта (3 захода, влита). Тайминги OCR на фото: база 17.5 с (readtext 10.7 + загрузка/импорт 6.5), после параметров 14.6 с (readtext 7.8), после тёплого воркера 7.8 с (загрузка/импорт ~0). Пакет из 3 фото ~24 с последовательно, без минутной очереди. Тёплый воркер: демон ocr_worker.py на 127.0.0.1:51901, фолбэк на локальный путь. Следующая: П2 зоны.

2026-12-15 — пачка fix/3.x-ocr-zones-auto закрыта (2 захода, влита). Заход 1: авто-эффект больше не молчит, когда детект ничего не нашёл (красное сообщение с подсказкой). Заход 2: при сохранённой разметке авто-детект идёт на проверку полноты (compareZoneSets: неотмеченные типы зон, нехватка номеров проб), плашка «Проверка зон…», разметка не перезаписывается. vitest 513, tsc 7. Следующая: П2 zones-validation.

2026-12-15 — пачка fix/3.x-ocr-zones-autofill закрыта (2 захода, влита). Заход 1: дозаполнение отсутствующих основных зон (Н/З, ТИ, пробы, номер тары) в черновик поверх ручных, без перезаписи. Заход 2: повторный авто-прогон после загрузки справочников + кнопка «Авто-зоны» дополняет вместо перестирания. vitest 517, tsc 7. Device-check: номер тары переживает F5, авто-дополнение до 4 зон без кнопки, ручная зона не стирается кнопкой. Следующие: zones-render, zone-reread, header-zones.

2026-12-16 — пачка fix/3.x-ocr-zones-render закрыта (1 заход, влита). Границы и подписи зон видны в режиме просмотра (рисование выкл): обводка и кегль постоянны на экране через unitsPerScreenPx (единицы viewBox на экранный пиксель, учёт вписывания и зума). vitest 521, tsc 7. Device-check: просмотр/зум/рисование/сохранение+F5. Далее по порядку: zone-reread, header-zones, zones-validation, zones-ui.

2026-12-16 — zone-reread заход 1 влит: механизм перечтения зоны (кроп+runner+разбор). Ограничение: одиночная цифра тары без подсказок не читается → заход 2 zone-reread-hints (options в протоколе демона: allowlist/mag_ratio/paragraph). Далее: заход 2, затем веб-кнопка.

2026-12-16 — подзаход hints влит: перечтение зоны с подсказками работает (демон, без препроцесса для тары, холодный старт). Остаток качества одиночной цифры → ISSUES + пачка zone-reread-quality. Далее заход 3: веб-кнопка «Перечитать зону» + плашка значения.

2026-12-16 — пачка zone-reread закрыта целиком (заходы 1, hints, web): перечтение зоны кнопкой у чипа, подсказки демона, проводка в поля. Далее по плану: reread-verdicts (плашка+ТИ/участок), header-zones, zones-validation, zones-ui, zone-reread-quality.

2026-12-16 — пачка reread-verdicts влита: перечтение зон полностью автоматизировано (кнопка у чипа, авто-перечтение в применении, авто-применение при загрузке, память перечтений гасит photo-предупреждение). Далее по плану: header-zones, zones-validation, zones-ui, zone-reread-quality.

2026-12-16 — пачка zones-validation влита. Далее: prefill-canon (Н/З сразу канон + порядок авто-применения), затем zones-ui (эскиз обсудить), header-zones (формат обсудить), zone-reread-quality.

2026-12-16 — prefill-canon влита. Открыта zones-autosave (режим А): авто-сохранение+авто-применение при изменениях, кнопки убрать, защита ручных правок.

2026-12-16 — zones-autosave влита. Источник «Уже в БД 29» — тара #226 (номер 3, ACTIVE, 60 проб от 23.11). Открыта zones-autosave-guard. Далее: check-existing-narrow, zones-ui, header-zones, zone-reread-quality.

2026-12-16 — autosave-guard влит: авто-режим разметки полностью безопасен для ручных правок. Далее по порядку: check-existing-narrow (сужение сверки «Уже в БД» типом/Н/З задачи), zones-ui (эскиз обсудить), header-zones (формат обсудить), zone-reread-quality.

2026-12-16 — narrow влит. Открыта list-integrity (список 29/PRS и розовые строки при смене ТИ). Далее: zones-ui (эскиз), header-zones (формат), zone-reread-quality. Данные тары #226 не трогали (нужно явное согласие).

2026-12-16 — list-integrity закрыт оценкой. Открыта reasons-visibility (причины в тултипах). Далее: zones-ui (эскиз), header-zones (формат), zone-reread-quality.

2026-12-16 — reasons-visibility влита; розовый = авто-фикс ждёт подтверждения (правдивая оценка). Открыта confirm-autofix-bulk. Далее: zones-ui (эскиз), header-zones (формат), zone-reread-quality.

2026-12-16 — reasons-visibility влита; розовый = авто-фикс ждёт подтверждения (правдивая оценка). Открыта confirm-autofix-bulk. Далее: zones-ui (эскиз), header-zones (формат), zone-reread-quality.

2026-12-17 — bulk откатан по §10. Открыта auto-fix-trusted (доверенные авто-фиксы в оценке). В плане: edits-persist, list-sync, edits-panel-collapse.

2026-12-17 — trusted влита; открыта edits-persist (hydrated-флаг персиста). Далее list-sync (префилл от edited words, сырая строка на месте, порядок, замер пустого префилла), panel-collapse.

2026-12-17 — edits-persist влита; открыта list-sync (префилл от edited words, сырая строка на месте, порядок). Вопрос подтверждений ручных правок открыт (текущий контракт = подтверждение только «другой проба»).

2026-12-17 — edits-persist влита; открыта list-sync (префилл от edited words, сырая строка на месте, порядок). Вопрос подтверждений ручных правок открыт (текущий контракт = подтверждение только «другой проба»).

2026-12-17 — list-sync влита; открыта ack-persist (подтверждения переживают F5). Далее panel-collapse; вопрос подтверждений ручных правок открыт.

2026-12-17 — ack-persist влита; открыта panel-collapse (свёрнутая панель правок со счётчиками). Вопрос подтверждений ручных правок открыт (оставить для «другой пробы» / убрать совсем).

2026-12-17 — panel-collapse влита. Открыт вопрос подтверждений ручных правок (оставить для «другой пробы» / убрать совсем). Следующие по плану: zones-ui / header-zones — порядок за пользователем.
