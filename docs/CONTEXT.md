# CONTEXT.md — где мы сейчас

> **Обновлено:** 2026-12-18 · **Блоков:** 10

Одна страница. Обновляется в конце каждой сессии.
ИИ читает третьим (после `RULES.md` и `PROJECT.md`).


---

<!-- b:tldr -->
## ⚡ Коротко

- **Серия:** feature/3.x-migration (OCR). Ветка та же.
- **Очередь:** sample-range-preview-persist → sample-multi-select → photo-sample-select → sample-status-edit → catalogs-crud → orgs-rework → research-types-rework → sites-rework → pallet-types → status-cascade → mobile-cell-manual → sample-mark-ocr → docs-debt.
- **Тесты:** backend 1182 · web 583 · mobile 603 · tsc 7.
- **Ждёт планшета:** mobile-create-ux, mobile-tree-description.
- **Блокеров нет.** Открытые проблемы — наблюдения и долг ([ISSUES.md](ISSUES.md)).

<!-- b:where -->
## Где мы

**Активная серия:** `feature/3.x-migration` (OCR, переоткрыта 2026-11-13).
**Ветка:** `feature/3.x-migration`.

**Текущий заход:** confirm-free + edit-replace + confirm-cleanup + single-canon + prefix-align + rule-key + learned-ui закрыты 2026-12-21 (мержи 1441c08, 813e4c3, 5412f33, 2e446b8, 8462792, 232cd5f, 0a09eb3), rawinput-source закрыт 2026-12-22 (мержи 4f8e59c, 9f7f8ff), prefill-order закрыт 2026-12-22 (мерж 8159cec); apply-order закрыт 2026-12-22 (мерж b1708d2); header-zones закрыт 2026-12-22 (мерж 4afe13e); zones-ui часть 1 закрыта 2026-12-23 (мерж 81b59d5); zones-ui часть 2 отменена 2026-12-23 (1.150); debt-reconcile закрыт 2026-12-23; repack-samples закрыт 2026-12-23 (мерж 44c4ddb); zones-clear-hang закрыт 2026-12-23 (мерж 14828b1); zones-auto-gaps закрыт 2026-12-23 (мерж a13d9bc); primary-clean закрыт 2026-12-23 (мерж 4db42ee); zones-container-gap закрыт 2026-12-24 (мерж ca0e0f0); sample-badges закрыт 2026-12-24 (мерж b98a9fe); canon-gaps закрыт 2026-12-24 (мерж 52b70b8); очередь: sample-range-preview-persist → sample-multi-select → photo-sample-select → sample-status-edit → catalogs-crud → orgs-rework → research-types-rework → sites-rework → pallet-types → status-cascade → mobile-cell-manual → sample-mark-ocr → docs-debt; rule-types ретайрнут (1.147). Серия «универсальная система ошибок» — решение 1.146. Топология: mobile-create-ux и mobile-tree-description отложены до планшета.
Остаток OCR: очередь в PLAN.md; аудит синхронизации 2026-12-21 завёл три пачки и И-9.

**Тесты (замерено 2026-11-23, run.sh all на рабочем ПК):**
- **Backend: 1182** (в т.ч. **149** в `apps.ocr`)
- **Web: 590** (86 файлов)
- **Mobile: 603**

### Закрыто в серии OCR (последнее сверху)

- **prefill-order** ✅ 8159cec — один зонный префилл списка (buildListPrefill), хук только шапка; правки оператора не перезаписываются (И-9). Красные флаги при ручной смене номера — семантика аудита, приняты.
- **rawinput-source** ✅ 9f7f8ff — закрыт полностью (дисплей 4f8e59c + фабрика 9f7f8ff): сырьё не рисуется как номер (rangeDisplayLabel → UNPARSED_LABEL; useSampleHints не матчит сырьё и не даёт его в чипы). Структурный остаток закрыт: единая фабрика makeRawRange, дедуп по канону, список ≤ фото.
- **apply-order** ✅ b1708d2 — выученное правило старше статической таблицы двойников в хвосте номера (1.148); голова — словарь, шапка — память.
- **header-zones** ✅ 4afe13e — перечит зоны разбирает значение тем же парсером; искажения маркера № и пробелы в дроби.
- **zones-ui-panel** ✅ 81b59d5 — компактная полоса зон над фото со сворачиванием; счётчики в чистом слое (1.149). Часть 2 (двойной клик по зоне) ❌ отменена (1.150).
- **debt-reconcile** ✅ 2026-12-23 — реестр долга: записи → ТД-106…111, ложная снята, размеры 745/832, И-9 решён.
- **repack-samples** ✅ 44c4ddb — POST /shipments/{id}/repack-samples/: перенос проб, аудит обеих тар, тара в рейс; device-check отложен.
- **zones-clear-hang** ✅ 14828b1 — очистка стирает зоны, шапку и список; пустой набор на сервере; бар только в-flight (1.152).
- **zones-auto-gaps** ✅ a13d9bc — labelKind узнаёт испорченный маркер тары Jё/Јё; ТИ на 126 не находится (слова «ДГ» в OCR нет, решение А).
- **primary-clean** ✅ 4db42ee — один парсер Н/З (паритет квантификаторов, склейка без пробела), бэкфилл extracted 63 задачи; номер тары в зазоре колонок → zones-container-gap.
- **zones-container-gap** ✅ ca0e0f0 — допроход зазора тары (ретраи двойного чтения, рамка по слову), паритет авто-зоны/F5, список без дублей; ops-команды бэкфилла/перепроверки.
- **learned-ui** ✅ 0a09eb3 — экран выученных правил: список со счётчиками, откат без миграции; GET char-rules расширен полем rules. Сброс руками не проверен (нет фото с повторяющимися ошибками), покрыт backend-тестами.
- **rule-key** ✅ ca6d8f8 — ключ правила памяти из трёх полей; конфликтующие пары не перезаписываются; счётчик backend уточнён до 1214 (прежний 1182 был stale). И-10 закрыт.
- **prefix-align** ✅ 8462792 — голова номера срезом по длине префикса; PRSO6501077 → PNS06501077 без ручной правки; +4 теста.
- **single-canon** ✅ 2e446b8 — счётчики терпят двойников OCR через confusableEqual; полная консолидация канонов отклонена (1.145).
- **confirm-cleanup** ✅ 5412f33 — мёртвый код подтверждений удалён: acknowledged, acknowledge, unconfirmedCount, edits_confirmed, модуль ackStorage. Хук 275 → 241 строка.
- **confirm-free** ✅ 1441c08 — подтверждения ручных правок убраны (1.141), живой цвет боксов при наборе (1.144).
- **edit-replace** ✅ 813e4c3 — канон OCR-двойников: правка заменяет сырую строку (1.143), +4 теста.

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

<!-- b:pitfalls -->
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

<!-- b:strategy -->
## Стратегия разработки

> Канон — [PROJECT.md](PROJECT.md), раздел «Стратегия разработки». Кратко: паритет платформ, web-first.
> Прежний подход отменён решением от 2026-12-04 (см. [DECISIONS.md](DECISIONS.md), «Паритет платформ»).

---

<!-- b:ready -->
## Что готово

### Инфраструктура
- Python 3.14 + Poetry + Django 5.2 + DRF.
- PostgreSQL: Docker (домашний) / портативный (рабочий).
- JWT, OpenAPI, 11 приложений (в т.ч. `apps.ocr`).
- Node 24, Vite 8, React 19, MUI 9.
- Flutter 3.47 + Dart 3.13 + mobile_scanner 7.4.2.
- EasyOCR на портативном Python 3.12 (`D:\Dev\python312`, только рабочий ПК).
- CI: `.github/workflows/ci.yml`.

### Backend (1182 теста)

| Приложение | Что внутри |
|---|---|
| `storage` | Топология, Pallet, ContainerType, Container (+draft, PENDING_FILLING, DISPOSED, parent), bulk-create, fill-samples, bulk-place, create-in-cell, history, `current_holder`, suggestions |
| `samples` | ResearchType, Site, Laboratory, Well, Sample (+is_encrypted, parent, DISPOSED, SELECTED), SampleWorkOrder, sync, `encrypt` |
| `work_orders` | WorkOrder (self-ref + site, admin, samples_count) |
| `receiving` | Receipt, ReceiptItem, ImportSession, conflicts, act |
| `picking` | PickList, Shipment (+direction), ShipmentItem, ShipmentContainerItem |
| `movements` | MoveOperation, MoveOperationItem |
| `inventory` | InventorySession, InventoryScan, ActualizationTask |
| `users` | Role, UserProfile (+laboratory), AuditLog, JWT, `permissions.py` |
| `labels` | QR-сервис, PDF-этикетки, PrintBatch, act_service |
| **`ocr`** (149) | **`OcrBatch` (+name), `OcrTask` (+zones, cell, sent_at), `recognize` (+zones_json, name), `zones` (пересчёт extracted), `approve`, `batches`, `mapping.py`, SENT-гард** |

### Web (React, 583 юнит-теста)

| Раздел | Что внутри |
|---|---|
| Аутентификация | Zustand, login, protected routes, JWT-интерцептор |
| Layout | MUI sidebar + header по ролям |
| Тара | DataGrid, фильтры, CRUD, PDF, bulk-print, заполнение |
| Пробы | Дерево-таблица, `SampleEditDialog`, геометка |
| Отправка | `ShipmentsPage`, `ShipmentDetailPage`, диалоги |
| **OCR** | **`OcrBatchesPage` (имя inline, пользователь), `OcrBatchDetailPage`, `OcrSessionPage` (каскад, очередь, SENT), `OcrReviewPage` (зоны, авто-зоны, аудит проб, подсказки, готовность), `RangeEditDialog`, `SmartAutocomplete`** |

### Mobile (Flutter, 603 юнит-теста)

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

<!-- b:dont -->
## Не трогать

- `RULES.md`, `TEMPLATES.md`.
- Утверждённые решения в `DECISIONS.md`.
- Файл `.env` (только `.env.example`).
- Ветка `fix/2.x-mobile-bundle-c-2` (WIP).
- `work-pc-setup/`, `wms-bundle/`, `D:\Dev\maven-local`, `D:\Dev\android-sdk\ndk\28.2.13676358`.
- Машинные `mobile/android/*` — **не коммитить** (п.15).

---

<!-- b:reading -->
## Порядок чтения для нового ИИ

1. `RULES.md`
2. `PROJECT.md`
3. `CONTEXT.md` (этот файл)
4. `PLAN.md`
5. `AGENTS.md` — если работа автономным агентом

<!-- b:queue -->
## [очередь]
1. sample-badges — бейджи проб в списке.
2. docs-debt — кодовые хвосты ТД-106/107/109/110.

<!-- b:counters gen -->
backend 1258 · web 674 · mobile 603 · tsc 7 · 2026-12-25
<!-- b:log -->

Лог состояний перенесён в PROGRESS, блок [хроника] (migration-a, 2026-12-17). Ничего не удалено.

<!-- toc:auto -->

- [⚡ Коротко](#коротко)
- [Где мы](#где-мы)
  - [Закрыто в серии OCR (последнее сверху)](#закрыто-в-серии-ocr-последнее-сверху)
  - [Что осталось (OCR)](#что-осталось-ocr)
  - [Известные грабли](#известные-грабли)
- [Стратегия разработки](#стратегия-разработки)
- [Что готово](#что-готово)
  - [Инфраструктура](#инфраструктура)
  - [Backend (1182 теста)](#backend-1182-теста)
  - [Web (React, 583 юнит-теста)](#web-react-583-юнит-теста)
  - [Mobile (Flutter, 603 юнит-теста)](#mobile-flutter-603-юнит-теста)
  - [Документация](#документация)
- [Не трогать](#не-трогать)
- [Порядок чтения для нового ИИ](#порядок-чтения-для-нового-ии)
- [[очередь]](#очередь)
