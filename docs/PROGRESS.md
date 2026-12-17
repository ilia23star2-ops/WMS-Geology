# PROGRESS.md — история закрытых заходов

✅ ocr-sample-classifier-registry (2026-12-10) — 3 захода web: реестр корневых причин (склейка/кириллица/двойники/разделители/низкая уверенность/прочее), детектор склейки по высоте bbox, группа Склейка в панели, безопасное разрешение (ориентация+контекст, пропуски/разные скважины → ручной путь); ветка влита. Диалог склейки и полная перегруппировка → review-loop.
✅ ocr-sample-fixloop (2026-12-10) — 4 захода web: ядро исправления проб, компактная панель с дедуп, анализатор (класс/счётчик/порядок/связка один-к-одному), проводка единого счётчика; серых=проблем; device-check #77/#81; ветка влита. Гранулярность bbox унесена в ocr-sample-bbox-granularity.
✅ ocr-autodetect-after-ocr (2026-12-09) — 2 захода web: авто-зоны при открытии задачи с пустой разметкой (useRef-флаг на задачу, сохранённые зоны не трогаем); normalizeWorkOrder для Н/З с хвостом из букв-двойников (O/О→0, Б→6, З→3, I/L→1) как запасной путь детекции и извлечения; +4 теста (98→102); device-check на фото 76 (Н/З 02-НЕЙВ00006, авто-зоны сами), 77 и 79 без регрессий; ветка влита.
✅ ocr-container-gap-guard (2026-12-09) — 2 захода web: захват цифры между колонками только при одиночной цифре и ровно двух колонках проб (старые этикетки); на многоколоночных новых зазор выключен и номер берётся из строки №:; +4 теста (94→98); device-check на фото 74 (номер 1) и 81 (номер 4) подтвердил; ветка влита.
✅ ocr-workorder-split (2026-12-09) — 4 захода web: Н/З со скобками и из нескольких слов (склейка без пробела), тип исследования из скобок и из сырого текста зоны, участок из префикса проб и из однословной строки (matchSiteCode), номер тары цифрой между колонками проб; +18 тестов (76→94); device-check на фото 79/81 подтвердил; ветка влита. Фото 74 показало: на многоколоночных новых этикетках захват между колонками берёт номер строки — вынесено ocr-container-gap-guard; фиксированная раскладка новых этикеток с QR — ocr-new-label-layout.
✅ ocr-autozones-header (2026-12-09) — 7 заходов web: метка Н-з и Н/З с ведущим номером, значение Н/З внутри одного токена, O→0 в хвосте, варианты № Jg/Ng/Nё, номер тары №N/M и «6 ящ.», тип исследования через перестановку букв (ДГ=ГД, точное совпадение приоритетнее), защита проб от захвата в метки; +31 тест (44→76); device-check на фото 77/79/80 подтвердил; ветка влита. Фото 81 показало остаток: Н/З с пробелом и маркером № не собирается — вынесено ocr-workorder-split.
✅ ocr-quality-a (2026-12-09) — 3 захода: канонизатор кодов проб (классы путаницы Б/З/C-S, снятие мусора, граница префикса по справочнику), спасение токенов в mapping вторым шансом, дедуп по каноническому ключу, расширенный поиск и склейка разорванных кодов; +26 тестов (149→175); ветка влита. Разбор 6 реальных фото показал: главная боль не нормализация, а авто-разметка шапки — вынесено пунктами ocr-autozones-header, ocr-well-split, ocr-site-prefix-list, ocr-review-bulk-fix.
✅ mobile-scheme-levels (2026-12-09) — 7 заходов: логика уровней стеллажа и зоны на Dart, переключатели Стеллаж|Секция|Ярус и Зона|Ряд|Стопка на чипах, схема яруса со срезом по секциям и пересечением в любом порядке, кликабельные подписи секций/ярусов/рядов/стопок с подсветкой и синхронизацией дерева, уровень Стопка = сетка одного места; +34 теста (569→603), analyze 0; ветка влита. Девайс-чек отложен (планшета нет) — пункт mobile-scheme-levels-device-check.
✅ topology-locate-levels-zones (2026-12-09) — 3 захода: логика уровней зоны (доступность/дефолт/прижатие, +13 тестов), переключатель Зона|Ряд|Стопка и рендер по уровню (Стопка = сетка одного места), клик по названию ряда и подписи стопки выбирает узел в дереве с подсветкой; web 315 passed, типы наших файлов чистые; ветка влита. Найден чужой долг типов в zoneScheme.test.ts — вынесен пунктом techdebt-zonescheme-test-types.
✅ topology-locate-levels (2026-12-09, веб-часть) — 7 заходов: логика уровней (доступность/дефолт/прижатие), переключатель Стеллаж|Секция|Ярус, рабочий уровень Ярус, клик по секции/ярусу выбирает узел в дереве с подсветкой, срез яруса по всем секциям, пересечение секция×ярус в обе стороны; +24 теста, web 302 passed, типы чистые; ветка влита (мерж 7e5b88b, конфликт CI-отчёта разрешён). Остаток вынесен пунктами topology-locate-levels-zones и mobile-scheme-levels.
✅ mobile-session-expired-ui (2026-12-08) — 3 захода: утилита распознавания истёкшей сессии (401 не-сетевой) и единый текст сигнала; сигнал интерцептор ApiClient (onSessionExpired при невосстановимом 401) → AuthService → флаг isSessionExpired в AuthProvider со сбросом при входе/логауте; экран SessionExpiredScreen в AuthGate с кнопкой «Войти заново». +9 тестов, mobile 569 passed, analyze 0; ветка влита; девайс-чек отложен (пауза, требует реально истёкшего токена).
⛔ mobile-repack (2026-12-08) — заблокирован: в бэкенде нет эндпоинта repack-samples (проверены все @action ShipmentViewSet), бэкенд задеплоен и менять нельзя; веб-вариант привязан к отгрузке, мобильных экранов отгрузок нет. Отложен до появления эндпоинта или отгрузок в мобилке.
✅ mobile-add-containers (2026-12-08) — 2 захода: чистая логика отбора тар (поиск номер/id, исключение добавленных, число страниц) и диалог добавления тар в партию с поиском и пагинацией; +9 тестов, mobile 560 passed, analyze 0; ветка fix/3.x-mobile-add-containers влита; девайс-чек отложен (пауза).
✅ mobile-registry-p1 (2026-12-08) — 3 захода: Редактировать в реестре проб (полный диалог), якорь ячейки (topology_anchor + initialCellId + К ячейке), офлайн-кэш grouped (ключ по фильтрам); +11 тестов, mobile 551 passed, analyze 0; ветка fix/3.x-mobile-registry-p1 влита; девайс-чек отложен (пауза).
✅ mobile-cell-card-actions (2026-12-08, пачка B) — 3 захода: container_search (поиск/группировка), действия на строке тары и pallet_remove_payload, поиск и три действия в шторке ячейки со снятием с поддона; +12 тестов, mobile 540 passed, analyze 0; ветка fix/3.x-mobile-cell-card-actions влита; девайс-чек отложен (пауза).
✅ zones-offline-read (2026-12-08) — 2 захода: кэш и офлайн-чтение списков зон/рядов (catalog zone/zone_row) и кэш схемы зоны (zone_scheme) с офлайн-фолбэком; 401 кэшем не подменяется; +8 тестов, mobile 528 passed, analyze 0; ветка fix/3.x-zones-offline-read влита; девайс-чек отложен (пауза).
✅ mobile-auth-refresh (2026-12-08) — заход 1: single-flight refreshAccess и skipRefresh для refresh-запроса; устранены рекурсия 401-петли и гонка ротации refresh-токена (стирала свежие токены → молча пустые экраны); +6 тестов, mobile 520 passed, analyze 0; ветка fix/3.x-mobile-auth-refresh влита; девайс-чек отложен (пауза).
✅ zones-device-fixes (2026-12-08) — 6 заходов: обновление схемы на уровне ряда, скролл диалога, плюс-колонка стопки и nextPlaceCode, узлы стопок в дереве, выбор ряда грузит схему, schemeTopLevel и скролл сетки, авто-раскрытие узлов; mobile 514 passed, analyze 0; ветка fix/3.x-zones-device-fixes влита; девайс-чек отложен (пауза).
✅ zones-edit-topology (2026-12-08) — заход 1: правка/удаление зон/рядов/стопок в экране топологии (иконки узлов зоны/ряда, PlaceCardSheet стопки, zone_confirm_texts +6 тестов); mobile 507 passed, analyze 0; ветка fix/3.x-zones-edit-topology влита; девайс-чек отложен; отложен паритет mobile-tree-stack-nodes.
✅ docs-zones-offline-create-close (2026-12-08) — пачка закрыта оценкой без кода: офлайн-создание зон/рядов/стопок реализовано в offline-uuid-4д (CatalogService/catalog + sync_queue + uuid, кейсы пушера, remap, тесты); записи ПЛАНА 502/547 отмечены.
✅ docs-offline-uuid-4e-close (2026-12-08) — этап 4е закрыт оценкой без кода: партии печати — серверная сущность (batch_number серверный, статусы/PDF на сервере, container_id требует синхронизации); офлайн-контур не нужен. Эпик offline-uuid завершён.
✅ `c-3.x-migration-6e-5-ocr-memory-1` (2026-11-23) — Модель памяти исправлений: OcrMemoryEntry (zone_type, raw_token, resolved_value, hit_count, last_used_at), уникальность на паре, миграция 0005. 4 теста, apps/ocr 138. Merge 4210b83 в feature/3.x-migration.
✅ `c-3.x-migration-6e-5-ocr-memory-2` (2026-11-23) — Обучение из approve: пары «канон сырого токена → подтверждённый код» по site / research_type / work_order_coded / work_order_incoming; точные совпадения не пишем, номер тары и даты не учим (решение 1.127). 5 тестов, apps/ocr 143. Merge 222ffbb.
✅ `c-3.x-migration-6e-5-ocr-memory-3b` (2026-11-23) — Чтение памяти в резолвере (заход 3): справочник не решил токен → пара из OcrMemoryEntry, вердикт resolved с reason «из памяти исправлений», растут hit_count и last_used_at. 3b — два seam-дефекта: вердикт по Н/З текущего искался по ключу work_order_outgoing (в extracted такого ключа нет, вердикт и память для coded были мертвы) и w.number вместо w.order_number (500 на recognize и POST /zones/ при любом Н/З в БД). Контракт: zone_type = work_order_coded, API.md поправлен. 4+2 теста, apps/ocr 149, backend 1054. Пачка 6e-5-ocr-memory закрыта: модель → обучение → чтение. Грабля: тесты молчали, потому что ни один не создавал WorkOrder до вызова _zone_verdicts.
✅ `c-3.x-migration-6e-4-resolve-4b` (2026-11-24) — Mobile-сигнал: OcrRecognizeResult парсит zone_verdicts, needsAttention считает фото с needs_input, SnackBar после отправки показывает «требуют уточнения: N (проверь в web)». 275 мобильных тестов зелёные. Пачка 6e-4-resolve закрыта целиком: канонизатор → резолвер → вердикты в API → web-чип → мобильный сигнал. CI зелёный (run 45107238058). Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-4a-3` (2026-11-20) — Web видит вердикты: OcrReviewPage читает task.raw_ocr_data.zone_verdicts через parseVerdicts (устойчив к мусору и отсутствию поля) и передаёт в ContainerHeaderFields пропом verdicts; чип уточните стал видим оператору. 7 тестов util, CI зелёный (run 44731535810). Остался 4b — чип в mobile. Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-4a-2` (2026-11-20) — Web-чип уточните: util ocrVerdicts.ts (тип ZoneVerdict + verdictHint) и чип в ContainerHeaderFields.tsx через необязательный проп verdicts (по умолчанию []), старые вызовы не ломаются. Подсказка берётся из reason вердикта needs_input. 4 теста util, 239 по web. CI зелёный (run 44729191069). Проп из OcrReviewPage прокину в 4a-3, чип в mobile — 4b. Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-4a-1` (2026-11-20) — Вердикты резолвера персистятся в task.raw_ocr_data[zone_verdicts] в трёх точках (pre-pass recognize, success-ветвь, zones POST) — там же, где extracted. Web и mobile читают их без новых запросов, тем же путём что extracted. 5 тестов вердиктов, 134 по apps/ocr. CI зелёный (run 44727903331). Грабля: внутри одинарных кавычек bash нельзя писать backslash-апостроф — кавычка закрывает строку, команда не выполняется, лог маскируется под прошлый успех; guard откатил правку. Чипы в web/mobile — заходы 4a-2 и 4b. Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-3` (2026-11-20) — Выдача вердиктов резолвера в API: добавочное поле zone_verdicts в ответах POST /ocr/recognize/ и POST /ocr/tasks/{id}/zones/ (zone_type, raw, canonical, value, resolved, needs_input, reason); zones теперь возвращает и extracted (пересчёт по сохранённым зонам). Хелперы _dicts_for_mapping и _zone_verdicts убрали дублирование справочников в views.py. Контракт расширен добавочно, старые клиенты не задеты. 4 теста, всего по apps/ocr 133. CI зелёный (run 44725118562). Показ вердиктов в web/mobile — заход 4 (согласовать интерфейс). Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-2` (2026-11-20) — Резолвер значений зон в apps/ocr/services/resolve.py: канонизация токена через canon.py + сопоставление со справочником, переданным вызывающим кодом; вердикты resolved (однозначно) / needs_input (не найдено или неоднозначно). Чистые функции без импорта моделей — тестируются без БД. 6 тестов, всего по apps/ocr 129. Проводка canon в mapping.py — заход 3, выдача resolved клиентам — заход 4 (согласовать контракт и UI). CI зелёный (run 44722616297). Merge в feature/3.x-migration.
✅ `c-3.x-migration-6e-4-resolve-1` (2026-11-20) — Канонизатор OCR-токена вынесен в apps/ocr/services/canon.py: верхний регистр + гомоглифы кириллица→латиница (Т→T, З→S, П→T, Ь→пусто), снап префикса к справочнику Левенштейн≤1 (ST и TTST→TST), OCR-замены в цифровой части (O→0, I/L→1, T→1 первым символом после префикса). 11 чистых тестов, CI зелёный по отчёту LATEST.md. Проводка в mapping.py и резолвер по справочникам БД — заход 2. Merge в feature/3.x-migration.
✅ `c-3.x-migration-agent-infra` (2026-11-20) — пачка из 3 заходов. (1) CI починен и реально гоняет тесты: убраны hashFiles-условия на уровне job, пути тестов как в проекте, полный env из .env.example, Python 3.14 / Node 24 / Flutter 3.47.6, DejaVu из системного пакета (шрифт игнорируется git, ТД-98). (2) scripts/agent/run.sh — единые команды входа test-be/test-web/test-mobile/check-mig/all с машиночитаемой строкой AGENT_SUMMARY. (3) job Report пишет agent/reports/LATEST.md (таблица job/step) и коммитит с [skip ci] — браузерный агент читает итог проверок по raw без токена, минуя закрытый хост objects. Грабли: YAML run с curl -H "X: Y" plain-скаляром ломает парсер (запуск с 0 job); Codespaces на работе недоступен (relay закрыт), решение 1.129. Merge f9270b3, 14f293d, ba937eb.
✅ `c-3.x-migration-agent-infra-1` (2026-11-20) — CI починен и реально прогоняет тесты: убраны hashFiles-условия на уровне job, пути тестов как в проекте, полный env из .env.example, Python 3.14 / Node 24 / Flutter 3.47.6, npm run build отключён (ТД-81/92), DejaVu из системного пакета (шрифт игнорируется git). Было: 928 красных запусков, backend падал на несуществующих путях tests/unit и tests/integration и на 7 недостающих env-переменных. Стало: 1016 backend / 235 web / 273 mobile зелёные в облаке. Merge f9270b3. Новый ТД-98.
✅ `c-3.x-migration-6e-3-backend` (2026-11-20) — Имя пакета OCR: авто «адрес ячейки + дата» и вручную. Backend: name в recognize/batches, SENT-гард, POST /zones/ пересчитывает extracted. Web: inline-переименование пакета, пользователь в списке, аудит проб исключает Н/З и его OCR-двойники (зоны sample + скаляры шапки). Mobile: поле «Имя пакета», name уходит первым recognize. Backend 1016 (112 apps/ocr), Web 235 (26 файлов), Mobile 273. Device-check пройден: пакет #32 «Тара мобайл», #29 автоимя. Merge bae05c7, docs d5df0a9 и 48f947f (AGENTS.md, PROJECT 39-40). Закрыты ТД-95, ТД-97.
✅ `c-3.x-migration-6e-3-web` (2026-11-19) — Web: сессия оцифровки — каскадный выбор ячейки (комната → стеллаж → секция → ярус → ячейка) через готовые хуки topology, записи с фото в Zustand-store (переживают навигацию), очередь отправки с прогрессом/статусами по каждому фото, первое фото создаёт пакет, остальные в него же с cell_id записи, PATCH /ocr/batches/{id}/ {status:"SENT"} после очереди (как в мобилке), светлый стиль web (paper/table), каскад сдвига зон авто-детекта убран. Web 225 (23 файла), Backend 1001, Mobile 270. Device-check пройден (4 стадии). Merge c29b90a. ТД-96 (F5-персистентность), ТД-97 (имя пакета).
✅ `c-3.x-migration-6e-2-web-4/5/6` (2026-11-19) — Web: зум фото (колесо к курсору, слайдер, 1:1, вписать), панорама мышью и стрелками, яркость/контраст/инверсия/ЧБ; рисование зон протяжкой в пикселях оригинала с автораздвижкой; авто-зоны по меткам этикетки и справочникам (ICP → ТИ, имя участка, номер тары числом или «Ящ.1» → тип+номер); сохранение разметки POST /zones/; подсказки «похоже на ошибку OCR» (TSTT234501 ↔ TST1234501) с просмотром на фото и исправлением; чипы аномалий и префиксов с переходом к мини-зоне; правило префикса по справочнику; сверка количества проб с фото; подсветка ровно одного бокса. Web 208 (21 файл), Backend 1001, Mobile 270. Device-check пройден (4 стадии). Merge 2fc52ba. ТД-93/94/95.
✅ `c-3.x-migration-6e-2-web-2` (2026-11-19) — Web: инлайн-правка OCR-токенов двойным кликом по слову (Enter/Esc), вердикт относительно фото (restored/confusable/ocr-fix/unparsed/divergent), расхождение требует подтверждения и блокирует approve, правка обновляет свою строку и не плодит дублей, панель правок с отменой. Web 106. Device-check пройден. Merge 0587345.
✅ `c-3.x-migration-6e-2-web` (2026-11-19) — Web: проверка OCR доведена до рабочего инструмента. fix2–fix4: нормализация OCR-токенов, склейка строк, мини-зоны проб (клик фото↔строка), цвета статусов, панель готовности. fix5: сверка номера тары с фото (ложный зелёный убран), аномалии только внутри скважины, рефактор 1051→496 строк (5 компонентов, 3 хука, helpers). fix6: обратный аудит «нет на фото» + дубли как блокер. fix7: вкладки Шапка/Пробы, подсказки под полями, компактная строка-статус. fix8: deep-link ?open → карточка тары, иконка вместо кнопки, голубая рамка активной пробы. Web 86 (13 файлов), Backend 1001 (97 apps/ocr), Mobile 270. Device-check пройден. Merge d49e09b. ТД-92: 3 TS2769 (MUI v9).
✅ `c-3.x-migration-6e-2-site-fix2` (2026-11-18) — Backend: _fix_leading_confusion — OCR читает 1 как T сразу после валидного префикса (TSTT234501→TST1234501); trailing-класс не тронут, обычные TST1234 целы. container_number из зоны подтверждён device-check (task #25: Номер тары = 1). Backend 999 (95 apps/ocr), Mobile 270. Device-check пройден.
✅ `c-3.x-migration-6e-2-site` (2026-11-18) — тип зоны Участок: backend ZONE_TYPES+mapping (site_from_zone), mobile uiOrder/label/цвет; _pick_scalar v2 (токен формата из широкой зоны, одиночная лексема не ломается). Backend 996 (92 apps/ocr), Mobile 270. Device-check пройден.
✅ `c-3.x-migration-6e-2` (2026-11-18) — Mobile: разметка зон на фото. Экран разметки: drag-прямоугольник → тип зоны, zoom/pan жестами (1 палец рисует, 2 zoom/pan), легенда-чипы в цвет зоны без подписей на фото, авторазграничение пересекающихся зон с зазором (separateZone). Модель OcrZoneMark + ImageFrame + конвертация в пиксели оригинала; zones_json в recognize. Mobile: 269 тестов. Device-check пройден.
✅ `c-3.x-migration-6e-a3` (2026-11-18) — Mobile: отправка сессии (recognize→sendBatch→clear), прогресс «Фото N/M · адрес», Provider<OcrService>, +2 теста (246). 6e-a2-fix: один вход «Оцифровка». 6e-a3-pre: ASCII-safe вывод ocr_runner (cp1251 + рубль). Web: метка SENT + остаться на окне после approve. Инфра: wms_report base64 через stdin (лимит 32767). Backend 988, Mobile 246, Web 30. Device-check пройден.
✅ `c-3.x-migration-6e-a2` (2026-11-18) — Mobile: замена входа «Оцифровка» на сессионный экран. `home_screen.dart`: `OcrNewScreen` → `OcrSessionScreen`. Удалён устаревший `ocr_new_screen.dart`. Закрыт ТД-90.
## Серия `feature/3.x-migration` (OCR)

**Дата:** 2026-11-13 — 🟡 активна (переоткрыта).
✅ `c-3.x-migration-6e-a1` (2026-11-17) — Mobile: экран сессии OCR. `OcrSession` (ChangeNotifier) + `CellPhotos` в `MultiProvider`, `OcrSessionScreen` (список ячеек, QR → полный адрес из `/storage/cells/{id}/`), `OcrCellScreen` (камера/галерея, сетка фото, удаление), пункт drawer «Оцифровка (сессия)». Фиксы по ходу: `onChanged` (счётчик фото не обновлялся при возврате из осмотра), нижний отступ под системную навигацию (`MediaQuery.paddingOf` + `viewInsetsOf`), `context.mounted` в `_scanQr`; сняты 2 неиспользуемых импорта, `firstOrNull` (это dart:collection, не material) заменён на цикл. 13 тестов `ocr_session_test.dart`. Device-check пройден (4 стадии). Mobile: 244 тестов; Backend: 985.
✅ `c-3.x-migration-6e-1` (2026-11-17) — Mobile: batch OCR. `OcrNewScreen`: список фото в памяти, отправка одним батчем (первое фото → `cell_id`, остальные → `batch_id`). 6a-fix2: запрос `/storage/cells/{id}/` для `full_address`. Backend: `OcrRecognizeView` сохраняет `cell_id` при создании батча. Device-check пройден: batch #13, cell #11, 3 задачи. Mobile: 231 тест; Backend: 985 тестов.
✅ `c-3.x-migration-6f-1` (2026-11-17) — Backend: approve с `batch.cell_id` → `Pallet.get_or_create` + `Container.ACTIVE`; приоритет `payload.cell_id > task.cell_id > batch.cell_id`; модели `OcrBatch.cell` FK, `OcrTask.cell` FK, `OcrBatch.sent_at`; миграция `0003_cell_and_sent_at`; 10 тестов `test_approve_view`. Device-check пройден (4 стадии: подготовка → batch.cell → приоритеты → БД+негатив). Backend: 985 тестов.
✅ `c-3.x-migration-6f-1-pre` (2026-11-17) — Pre-existing fixes: `apps/samples/views.py` encrypt action (4 бага: `log_audit` из `services`, `TYPE_CODED`, `transaction` import, RBAC `get_permissions` elif encrypt); `test_sorting.py` stale reason; `test_encryption.py` stale `ORDER_TYPE_CODED`. Backend: 985 тестов.
**Ветка:** `feature/3.x-migration`.
**Контекст:** Миграция старых этикеток. Отказ от Tesseract в пользу ML Kit.

### Что закрыто
- ✅ **`c-3.x-migration-3`** (2026-11-13) — серверный OCR: модели `OcrBatch`/`OcrTask`, `POST /api/v1/ocr/recognize/`, `ocr_runner.py` (EasyOCR на портативном Python 3.12), `scripts/ocr_warmup.py` (warmup с монитором), `scripts/ocr_smoke.sh` (сквозной smoke с JWT + DB-verify), 14 unit-тестов (`test_bbox.py`, `test_ocr_recognize_view.py`). Fix: `safe_bbox` вынесен в `services/bbox.py` — numpy-типы в bbox не сериализовались в JSON.
- ✅ **`c-3.x-migration-5f`** (2026-11-13) — Web OCR review v2: предзаполнение формы из `raw_ocr_data.extracted`, двусторонняя подсветка `bbox ↔ поле` (`activeField`), диапазоны проб через `SmartAutocomplete` + `baseSampleOptions` (как в `FillContainerContent`), `RangeEditDialog` (skip/selected), группировка по скважинам (авто из `parseSampleInput`). Web: 30 тестов. Backend 44 `apps/ocr` + 44 в других (918 всего).
- ✅ **`c-3.x-migration-6j`** (2026-11-16) — OCR: bbox scale (preprocess → tuple `(path, sx, sy)`; `ocr_runner` масштабирует bbox обратно к оригиналу), prefix filter (valid_prefixes = site+lab+match_patterns; ST→TST через Levenshtein≤1; ILM11 отбрасывается), OCR-fix `O→0`, `I/l→1` в trailing, Latin↔Cyrillic в research_type. 80 `apps/ocr`.
- ✅ **`c-3.x-migration-6i`** (2026-11-16) — `ocr_preprocess.py`: EXIF auto-rotate, resize (MAX=2000, MIN short=800), grayscale, autocontrast cutoff=2, unsharp mask. Вызывается из `ocr_runner.py` перед EasyOCR, temp-файл удаляется в `finally`. Замер: `ST12345013` → `TST120901` (без потери T). 4 pure-теста, 65 `apps/ocr`.
- ✅ **`c-3.x-migration-6a-fix5a`** (2026-11-16) — extraction: `mapping.py` fuzzy match `Site`/`ResearchType`/`ContainerType` в тексте. Справочники передаются из `views.py` параметром. +8 pure-тестов +1 db-интеграция.
- ✅ **`c-3.x-migration-6a-fix5b`** (2026-11-16) — web `OcrReviewPage`: prefill `site`/`container_type` из `extracted`; fallback проб (если `parseSampleInput` упал — raw с warning); `words[]` клики (клик по слову → подсветка поля; клик в поле → подсветка слов). Backend: 61 `apps/ocr`; Web: 30.
- ✅ **`c-3.x-migration-6a`** (2026-11-16) — Mobile «Оцифровка»: экран `OcrNewScreen` (камера / галерея / QR ячейки / отправка), `OcrService.recognize()`, `ApiClient.uploadMultipart()`, `QrCellScannerDialog`, `models/ocr_task.dart`. Backend: `recognize` принимает `cell_id`; `mapping.py` — расширенный regex (`TST1234501`, `TST-1234501`, `TAA-A-34076001`) + fallback `work_order_coded`. Backend: 52 `apps/ocr`; Mobile: 231 тестов; Web: 30.
- ✅ **`c-3.x-migration-5b`** (2026-11-13) — Web OCR review: `OcrReviewPage.tsx` (двухпанельный layout: `<img>` + bbox-overlay + форма), `api/ocr.ts` (`useOcrTask`, `useApproveOcrTask`, `resolveImageUrl`), `utils/parseSampleGroups.ts` (`prefix | middle | from-to` → `SampleGroup[]`), 6 unit-тестов (`parseSampleGroups.test.ts`), `vite.config.ts` proxy `/media`. Device-check пройден (4 стадии: media→стр→approve→verify). Container #215 создан, 3 пробы `PENDING_PLACEMENT`, `OcrTask.DONE`, `OcrBatch.COMPLETED`. Web: 24 → 30 тестов.
- ✅ **`c-3.x-migration-5a`** (2026-11-13) — approve-API: `POST /api/v1/ocr/tasks/{id}/approve/`, сервис `apps/ocr/services/approve.py` (композиция `fill_container_with_samples` + `bulk_place_containers` + `log_audit`), сериализатор `OcrApproveSerializer` (наследник `FillSamplesSerializer` + `container_type_id` + `cell_id`), 4 эндпоинта (batches list/create, batch detail, task detail, task approve), 8 unit-тестов (`test_approve_view.py`). 23 passed total.
- ✅ **`c-3.x-migration-1`** — Экран OCR переведен с Tesseract на ML Kit (`MlKitOcrService`). Удален нерабочий плагин `tesseract_ocr`.
- ✅ **`c-3.x-migration-2`** — Добавлены кнопки «Сделать фото» и «Из галереи» на экран OCR. Добавлена адаптивная верстка.

---

## Серия `feature/2.x-sorting`

**Дата:** 2026-11-11 — закрыта.
**Ветка:** `feature/2.x-sorting` (влита в `main`, архив).
**Контекст:** Помощник по сортировке. Рекомендации ячеек для тар с учетом Н/З, ТИ и Участка.

### Что закрыто
- ✅ **`c-2.x-sorting-1`** (2026-11-11) — backend: сервис `suggest_placement`, эндпоинт `suggest-placement`.
- ✅ **`c-2.x-sorting-2`** (2026-11-11) — web: диалог рекомендаций, группировка, динамическая заполненность, кнопка «Разместить все».

### Метрики
- **Backend: 904 теста.**
- **Web: 24 юнит-теста.**

---


## Серия `feature/2.x-pool`
**Дата:** 2026-11-10 — закрыта.
**Ветка:** `feature/2.x-pool` (влита в `main`, архив).
**Контекст:** Пул (Корзина) для тар и проб. Хранение в БД, UI (страница + панель).

### Что закрыто
- ✅ **`c-2.x-pool-1`** (2026-11-10) — backend: модели `Pool`, `PoolItem`, CRUD API.
- ✅ **`c-2.x-pool-2`** (2026-11-10) — web: `PoolPage`, фильтры, плашки «В пуле», блокировка чекбоксов.

### Метрики
- **Backend: 901 тест.**
- **Web: 24 юнит-теста.**

---


## Серия `feature/2.x-rbac`

**Дата:** 2026-11-10 — активна.
**Ветка:** `main`.
**Контекст:** Роли и права (RBAC). Защита API и UI в соответствии с бизнес-логикой.

### Что закрыто

- ✅ **`c-2.x-rbac-1`** (2026-11-10) — backend + web: `permissions.py`, фильтрация QuerySet по лаборатории для `lab_worker`, ограничение создания/удаления для `worker`, скрытие кнопок и настройка `Sidebar` на фронтенде. Тесты: backend 385 passed, web 24 passed.

### Метрики

- **Backend: 385 тестов** (в рамках измененных приложений).
- **Web: 24 юнит-теста.**

---



> Хронология. Свежее — сверху.
> Метрики раз в серию — в конце каждого раздела.

---


## Серия `feature/3.x-offline`

**Дата:** 2026-10-28 — активна.
**Ветка:** `fix/2.x-mobile-bundle-c-2` (долгоживущий offline-бранч).
**Контекст:** Офлайн-режим мобильного приложения. SQLite + SyncQueue + Deferred Offline Login + USB + auto-detect + scanWindow + инкрементальный Pull. Backend на старте серии — 779 тестов.

### Что закрыто (backend)
- ✅ **`c-2.x-smart-input-bundle-2`** (2026-11-06) — подсказки в «Диапазон проб»: база (`TST1209`) вместо полного номера, `appendOnSelect=-` (клик → `TST1209-`), исключение полностью использованных баз из списка.

- ✅ **`c-2.x-smart-input-bundle-1`** (2026-11-06) — контекстные подсказки для создания тары и заполнения пробами. `SmartInputSuggestionsView` (эндпоинт `GET /storage/suggestions/`), MUI `Autocomplete` + `SmartAutocomplete`, фильтрация Н/З по участку и ТИ. 3 backend-теста.


- ✅ **`c-6a-pre`** (2026-10-30) — починка pre-existing.
- ✅ **`c-6a`** (2026-10-30) — `GET /health/` + денормализация `ContainerSerializer` + `select_related`.
- ✅ **`c-6b`** (2026-10-30) — `?updated_since=<ISO 8601>`.

### Что закрыто (mobile, сеть и сканер)

- ✅ **`c-1`** — SQLite: `containers`, `samples`, DAO.
- ✅ **`c-2`** — `SyncService` (Pull), 50/стр.
- ✅ **`c-3`** — `SyncQueue` + `SyncPusher`.
- ✅ **`c-4`** — `SyncProvider` + `SyncScreen`.
- ✅ **`c-4.5`** — Deferred Offline Login.
- ✅ **`c-4.6`** — USB-режим.
- ✅ **`c-6c`** — auto-detect сети.
- ✅ **`c-6d-fix`** — scanWindow 220×220.
- ✅ **`c-6d-fix-3`** — landscape-фикс.
- ✅ **`c-6g`** — `NetworkStatusProvider` (heartbeat 10 с) + `NetworkBadge`.
- ✅ **`c-6g-tap-ping`** (2026-11-02) — тап на иконке → `pingNow()`.
- ✅ **`c-6h`** — синхронизация disabled при офлайне.
- ✅ **`c-6g-login`** — иконка на `LoginScreen`.

### Что закрыто (mobile, карточка тары)

- ✅ **`c-7a`** — шапка + 3 вкладки + адаптив.
- ✅ **`c-7b`** + **`c-7b-fix`** — `ContainerEditForm` + `CatalogService`.
- ✅ **`c-7f`** + **`c-7f-fix`** — `FillContainerContent`.
- ✅ **`c-7g`** — вкладка «Пробы».
- ✅ **`c-7h`** + **`c-7h-fix`** + **`c-7h-fix-2`** — история сканов.

### Что закрыто (mobile, PDF, размещение, офлайн-справочники)

- ✅ **`c-7d`**, **`c-7f-1`**, **`c-7f-2`** — PDF online + offline.
- ✅ **`c-7c`** — Разместить / Местоположение.
- ✅ **`c-7-offline-catalog`**, **`c-7e-1`**, **`c-7e-2`**, **`c-7e-3`** — офлайн-справочники + история.

### Что закрыто (mobile, Drawer, реестр, офлайн-пробы, `c-9`)

- ✅ **`c-9-drawer`**, **`c-9-container-list`**, **`c-9-container-list-order`**, **`c-9-overflow-fix`**, **`c-9-overflow-fix-2`**, **`c-9-container-create`**, **`c-9-container-list-actions`** (2026-11-02).
- ✅ **`c-9-fill-offline-2a`**, **`2a-fix`**, **`2b`**, **`2c-1`**, **`2c-2`**, **`2c-3`**, **`2c-3-fix-1/2/3a/3b`**, **`2c-4`** — офлайн-редактирование проб.
- ✅ **`c-9-auto-sync`**, **`c-9-natural-sort`**, **`c-6b-updated-since-pull`** (2026-11-02).

### Что закрыто (mobile, офлайн-создание тары и справочников)

- ✅ **`c-8-catalog-create-offline`** (2026-11-06) — офлайн-создание справочников через `sync_queue`. `SyncPusher` маппит ID (local → server) после POST, а также обновляет `payload` и `endpoint` зависимых операций (например, создание тары). Исправлен баг `ContainerDao.saveAll`, который затирал локальные изменения (`pending_sync`) при Pull.


- ✅ **`c-8-catalog-create`** (2026-11-03) — офлайн-создание справочников.
- ✅ **`c-2d-2a`** (2026-11-03) — SQLite v8, маппинг negative→server после `bulk-create`, офлайн-создание тары.
- ✅ **`c-2d-2a-fix-3`** (2026-11-03) — `Container.fromJson` fallback на `*_id`, серверный формат JSON, история для negative-ID.

### Что закрыто (mobile, офлайн-операции на офлайн-тарах)

- ✅ **`c-2d-2c`** (2026-11-05) — офлайн-`fill-samples` / `bulk-place` на офлайн-тарах: `localRef`, `remapEndpoint`, `SyncPusher.pushAll` + `processedIds`.
- ✅ **`c-2d-2c-fix-1`** (2026-11-05) — при офлайн-`bulkPlace` локально обновлять `containers` (`updateLocationLocal`, `ACTIVE`, адрес).
- ✅ **`c-2d-2c-fix-2`** (2026-11-05) — `NamedCatalog.fullAddress`, полный путь `В4/1/1/B/2`.

### Что закрыто (mobile, офлайн-редактирование шапки тары)

- ✅ **`c-8b-status`** (2026-11-06) — ручная смена статуса тары: `status` dropdown в `ContainerEditForm` (5 значений), `containerStatusToApi`, отправка через `update` (офлайн -> `sync_queue`). Тесты: 227 passed.

### Что закрыто (mobile, офлайн-редактирование шапки тары)

- ✅ **`c-8b`** (2026-11-05) — `ContainerService.update` офлайн → `sync_queue` PATCH + `updateFieldsLocal` + `pending_sync`; `UpdateOutcome {online, queued}`; `SyncPusher` PATCH `/storage/containers/{id}/` → `clearPendingSync`; `_onSaveEdit` при `queued` перечитывает кэш + SnackBar.
- ✅ **`c-8b-fix-1`** (2026-11-05) — UI: `useSafeArea`, sticky «Сохранить» вне `ListView`.
- ✅ **`c-8b-fix-2`** (2026-11-05) — `update` ловит **все не-4xx** (сеть/таймаут/5xx/unknown) → `sync_queue` (фикс «Не удалось сохранить: требуется подключение»); payload с `*_name` (`container_type_name` / `draft_site_name` / `draft_research_type_name`) — `Container.fromJson` видит новые имена после офлайн-сохранения; убрано «(черновик)» из лейблов шапки и формы.
- ✅ **`c-8b-fix-3`** (2026-11-05) — ТД-66: `ContainerEditForm` больше не блокирует сохранение при `_catalogsError != null` (5xx/DB-ошибки загрузки справочников). Dropdown'ы `container_type` / `draft_site` / `draft_research_type` — `disabled` + баннер «Справочники не загружены. Повторить», в payload не идут. Текстовые поля (`container_number`, `comment`, `position_on_pallet`, `draft_work_order_*`) — редактируются и сохраняются всегда. Бонус: `safeValue` для `draft_site` / `draft_research_type` — защита от `DropdownButton` assertion, если текущий ID не в справочнике. Репро вручную не воспроизведено (сетевые ошибки ловит `CatalogService` без исключения) — защитная правка.
- ✅ **`c-8b-fix-4`** (2026-11-05) — окно редактирования шапки тары приподнято: высота `(screen − viewInsets.bottom) × 0.95` вместо `0.9 × (screen − safeBottom)`. Убран `Padding(bottom: insets) + SizedBox(0.95 * screen)` — при открытой клавиатуре давал overflow. Синтаксис `_openEditSheet` починен (незакрытая скобка). `c-9-overflow-fix-4` снят с плана — overflow 3.5 / 7.2 px не воспроизводится.
### Что закрыто (web, комментарий тары)

- ✅ **`c-2f-comment-web`** (2026-11-05) — `ContainerDetailDialog.tsx`: в шапке `Комментарий` + `Шаблон`; `ContainersPage.tsx`: колонка «Комментарий» — `comment` с fallback на `comment_template_text`.

### Инфраструктура (рабочий ПК, прокси)

- **`setup.ps1` обязателен после `git reset --hard`**.
- **`checkRevocation=false`** + **`aapt2FromMavenOverride`** + **`kotlin.incremental=false`** + **`kotlin.compiler.execution.strategy=in-process`** + **`org.gradle.parallel=false`** + **`org.gradle.workers.max=2`**.
- **`android.aapt2FromMavenOverride=D:/Dev/android-sdk/build-tools/36.0.0/aapt2.exe`** — в `mobile/android/gradle.properties` + `~/.gradle/gradle.properties`.
- **NDK `source.properties`** — `setup.ps1` без BOM.
- **`flutter run --android-skip-build-dependency-validation`** — обязателен.
- **`export FLUTTER_STORAGE_BASE_URL=https://storage.flutter-io.cn`** — в каждом окне Git Bash.

### Что осталось

- ⬜ **`c-8-catalog-create-offline`** — офлайн-создание справочников через `sync_queue` (`CatalogService.create` пока только онлайн). **Следующий.**
- ⬜ **`c-9-overflow-fix-4`** — 2 overflow (3.5 px, 7.2 px), `ТД-61`.
- ⏸ **`c-5`** — sneakernet через флешку (отложено).
- ✅ **`c-8a`**, **`c-8c`**, **`c-8d`**, **`c-8e`** — сняты с плана после аудита 2026-11-05.

- ✅ **`c-2.x-shipments-2`** (2026-11-06) — детали рейса OUTBOUND: тары в рейсе (`ShipmentContainerItem`), «Добавить тары» (`AddContainersToShipmentDialog`), «Убрать», «Собрать рейс», «Отправить». При `send` тары → `IN_TRANSIT`, пробы синхронизируются.
- ✅ **`c-2.x-shipments-2-fix`** (2026-11-06) — `origin_laboratory` (FK → Laboratory) для «Откуда», миграция `0005`. UI: «Откуда»/«Куда» в форме, «Участок» скрыт для OUTBOUND, автообновление (staleTime 0 + invalidate вместо setQueryData).
- ✅ **`c-2.x-shipments-2-fix-2`** (2026-11-06) — `Autocomplete` с `freeSolo` для «Откуда»/«Куда» (`inputValue`/`onInputChange`), автосоздание организации в справочнике `Laboratory` при создании рейса. `AddContainersToShipmentDialog` включает `PENDING_PLACEMENT` (не только `ACTIVE`). Колонка «Откуда» в списке рейсов.

### Метрики

- **Backend: 842 теста** (без изменений).
- **Web: 24 юнит-теста** (без изменений).
- **Mobile: 218 юнит-тестов** (было 32 в `2.x-mobile`; +186 за `3.x-offline`).

---


## Серия `feature/2.x-shipments`

**Дата:** 2026-11-06 — активна.
**Ветка:** `feature/2.x-shipments`.
**Контекст:** Рейсы (OUTBOUND «Отправка»). Раздельная UI для OUTBOUND и INBOUND. Модель `ShipmentContainerItem` (тары в рейсе, не пробы).

### Что закрыто

- ✅ **`c-2.x-shipments-1`** (2026-11-06) — модель `ShipmentContainerItem`, `Shipment.name`, `sent_at` переделан с `auto_now_add` на `null=True` (баг: ставился при создании). Endpoints `add-containers` / `remove-container` / `send`. Тесты: 855 passed (+13 в picking).
- ✅ **`c-2.x-shipments-1a`** (2026-11-06) — автогенерация `shipment_number` (ОТ-YYYY-NNN для OUTBOUND, ПР-YYYY-NNN для INBOUND). Поле `shipment_number` в сериализаторе теперь `required=False`. Тесты: 858 passed (+3).
- ✅ **`c-2.x-shipments-1b`** (2026-11-06) — страница «Отправка» (`ShipmentsPage` + `CreateShipmentDialog`), роут `/shipments`, пункт в sidebar. UI: создание рейса с автогенерацией, редирект на детали. Тесты: 24 passed web.


### Метрики

- **Backend: 858 тестов.**
- **Web: 24 юнит-теста.**

---



## Серия `feature/2.x-lifecycle`

**Дата:** 2026-11-09 — активна.
**Ветка:** `feature/2.x-lifecycle`.
**Контекст:** Реализация решений 1.109-1.121 (статусы тары/пробы, is_disposable, утилизация, parent_*, шифрование).

### Что закрыто

- ✅ **`c-2.x-lifecycle-1`** (2026-11-09) — решение 1.109: `ContainerType.is_disposable` (миграция storage/0011), `Container.STATUS_DISPOSED`, `_handle_container_after_dispose` / `_handle_container_after_restore` в `services.py`. Логика: при утилизации последней пробы одноразовая тара → `DISPOSED`, многоразовая → `PENDING_FILLING`. При restore: место есть → `ACTIVE`, нет → `PENDING_PLACEMENT`. UI: 4-я вкладка «Типы тары» в «Справочниках», `ContainerTypeDialog`, чекбокс «Показать утилизированные» в реестре тары, иконка `Recycling` для `DISPOSED`.
- ✅ **`c-2.x-lifecycle-3a`** (2026-11-09) — backend: `Container.parent_container_id` (FK → self), `Sample.parent_sample_id` (FK → self). Миграции `storage/0012` + `samples/0008`. Сериализаторы: `parent_container*` / `parent_sample*` (read-only, денормализация). Фикс: `ContainerTypeSerializer` теперь возвращает `is_disposable` (пропущено в `c-2.x-lifecycle-1-ui`). Тесты: 874 passed (+8 `test_parent`).
- ✅ **`c-2.x-lifecycle-3b`** (2026-11-09) — web: `parent_container` / `parent_container_number` / `parent_sample` / `parent_sample_number` в интерфейсах `Container` / `Sample`.

- ✅ **`c-2.x-lifecycle-2a`** (2026-11-09) — backend: убран `Sample.STATUS_CONSUMED`, data-migration `CONSUMED → DISPOSED`. Обновлены `_PROTECTED_SAMPLE_STATUSES`, `inventory/offline_import`, тесты. Миграция `samples/0007`.
- ✅ **`c-2.x-lifecycle-2b`** (2026-11-09) — web: убран `CONSUMED` из `SampleStatus`, `SAMPLE_STATUS_LABELS`, `STATUS_COLORS` (`FillContainerContent`, `SamplesTreeTable`), `ActualizationPage`.
- ✅ **`c-2.x-lifecycle-2c`** (2026-11-09) — mobile: убран `SampleStatus.consumed`, `_parseStatus` мапит `CONSUMED → disposed` (старый кэш). `flutter analyze` OK, 227 тестов.


### Метрики

- **Backend: 867 тестов.**
- **Web: 24 юнит-теста.**

---



## Серия `feature/2.x-web-v2`

**Дата:** 2026-10-12 — 2026-10-27.
**Ветка:** `feature/2.x-web-v2` (влита в `main`, архив).
**Контекст:** Web: приёмка, ручной ввод тары, полный CRUD, полировка. Backend на старте — 552 теста.

### Что закрыто (backend)


- ✅ **`bundle-1`**, **`bundle-2`**, **`bundle-5`**, **`bundle-6a`**, **`bundle-6b`**, **`bundle-7a-1`**, **`bundle-7a-2`**, **`bundle-7a-2b`**.
- ✅ **`receiving-1a`..`receiving-3d-3-fix-2`** — парсер Excel, `apply_shipment_import`, `conflicts`, `resolve-conflicts`, `check`, `complete`, `act`, `import-shipment`.
- ✅ **`3f-1` / `3f-1b`** — PDF «Акт приёмки».
- ✅ **`2f-1`** — фильтры draft, 409 + `?force=true`.
- ✅ **`2f-2b`** — dispose/restore.
- ✅ **`2f-4c-1`** — QR топологии.
- ✅ **`2f-5a-1`** — каскадное удаление `ReceiptItem`.
- ✅ **`2f-5c-1`** — `PENDING_FILLING`.
- ✅ **`2f-10`** — `bulk-place`.
- ✅ **`2f-11c`** — `cell_id`/`pallet_id`.
- ✅ **`2f-12a`** — `create-in-cell`.
- ✅ **`2f-8` / `2f-8-fix` / `2f-8-fix-2`** — WorkOrder + stale-тесты.
- ✅ **`2f-14a`** — аудит.
- ✅ **`2f-17b`** — `print_batch_status`.

### Что закрыто (web)

- ✅ **`bundle-7a-3`..`bundle-7a-4c-2c`**, **`receiving-3d-1`..`3d-3`**, **`3f-2`**, **`2f-1`..`2f-17c`**, **`3.x-offline-auth`** (полный список — в предыдущих версиях, все закрыты).


### Метрики

- Заходов закрыто: 75.
- Backend: 779 тестов.
- Web: 24 юнит-теста.
- Mobile: 32 → 43 (на старте `3.x-offline`).

---


## Серия `feature/2.x-mobile`

**Дата:** 2026-10-10 — 2026-10-12.
**Ветка:** `feature/2.x-mobile` (влита в `main`, архив).

### Что закрыто

- ✅ **`bundle-1a`..`5`** — Flutter init, API, auth, сканер, список проб.
- ✅ **`docs/2.x-mobile-update`**.


### Метрики

- Заходов: 8.
- Итог: 32 юнит-теста.

---


## Серия `feature/2.x-web`

**Дата:** 2026-10-10.
**Ветка:** `feature/2.x-web` (влита в `main`, архив).

### Что закрыто

- ✅ **`bundle-1a`..`9`** — инициализация, ESLint, MUI, `axios`, `authStore`, `ProtectedRoute`, sidebar, 4 карточки, DataGrid тары/проб, партии печати, bulk, справочники.


### Метрики

- Заходов: 10.
- Backend: 552 теста.
- Web: 6 юнит-тестов.

---


## Серия `feature/2.1-label-generator`

**Дата:** 2026-10-09 — 2026-10-10.
**Ветка:** `feature/2.1-label-generator` (влита в `main`, архив).

### Что закрыто

- ✅ **`bundle-1`..`4d-4`** — QR-сервис, PDF-этикетка, `label.pdf/`, `PrintBatch`, раскладка A4, QR-сетка 8×11, API печати партии.


### Метрики

- Заходов: 7.
- Итог: 552 теста (было 433).

---


## Серия `feature/2.0-excel-parser`

**Дата:** 2026-10-09.
**Ветка:** `feature/2.0-excel-parser` (влита в `main`, архив).

### Что закрыто

- ✅ **`bundle-1`..`3`** — парсер `.xlsx`, сервис импорта, `POST /receiving/import-sessions/upload/`.


### Метрики

- Заходов: 3.
- Итог: 433 теста (было 400).

---


## Серия `feature/1.3-backend-v2`

**Дата:** 2026-10-08 — 2026-10-09.
**Ветка:** `feature/1.3-backend-v2` (влита в `main`, архив).

### Что закрыто

- ✅ **`bundle-1`..`8b`** — справочники, seeds, Sample FK, Container comment/draft, WorkOrder site FK, модели + API приёмки, Shipment, ContainerType laboratory.


### Метрики

- Заходов: 13.
- Итог: 400 тестов (было 268).

---


## Серия `feature/1.2-mobile-init`

**Дата:** 2026-10-08.
**Ветка:** `feature/1.2-mobile-init` (влита в `2.x-mobile`).

### Что закрыто

- ✅ **`bundle-1`..`2`** — Flutter init, API-клиент с JWT.


### Метрики

- Заходов: 3.
- Итог: 12 тестов mobile.

---


## Серия `feature/1.1-backend-api`

**Дата:** 2026-10-07 — 2026-10-08.
**Ветка:** влита в `main`, архив.

### Что закрыто

- ✅ **`bundle-1`..`9`** — сериализаторы, ViewSets, JWT, OpenAPI.


### Метрики

- Заходов: 9.
- Итог: 268 тестов (было 128).

---


## Серия `feature/1.0a-topology-v2`

**Дата:** 2026-10-07.
**Ветка:** влита в `main`, архив.

### Что закрыто

- ✅ **`bundle-1`..`3`** — storage v2, samples (soft-delete) + inventory, picking + movements.


### Метрики

- Заходов: 3 код + 4 docs.
- Итог: 128 тестов (было 78).

---


## Серия `feature/1.0-backend-init`

**Дата:** 2026-10-07.
**Ветка:** влита в `main`, архив.

### Что закрыто

- ✅ **`bundle-1`..`10`** — Poetry init, Django skeleton, 6 приложений, модели, seeds.


### Метрики

- Заходов: 11.
- Итог: 78 тестов.

---


## Серия `feature/0.2-prep-code`

**Дата:** 2026-10-07.
**Ветка:** docs → `main` (commit `0a72c9f`).

### Что закрыто

- ✅ Структура папок, `.env.example`, CI, `TEMPLATES-PROJECT.md`.


### Метрики

- Заходов: 3.

---


## Серия `feature/0.1-foundation`

**Дата:** 2026-10-07.
**Ветка:** docs → `main` (commit `2e7ea42`).

### Что закрыто

- ✅ Стартовые доки (README, LICENSE, .gitignore, PROJECT, CONTEXT, DECISIONS), DATABASE, API, SCENARIOS, TESTING.


### Метрики

- Заходов: 1.
- ✅ **c-8-catalog-create-offline** (2026-11-06) — офлайн-создание справочников через sync_queue. SyncPusher маппит ID (local -> server) после POST, обновляет payload и endpoint зависимых операций. Исправлен баг ContainerDao.saveAll, затиравший локальные изменения при Pull.



## 2026-12-02 — зоны: интерактив и статусы проб
- zones-stack-interact (e5e4a2d): floor-режим CreateInCellDialog, просмотр тары из сетки, Стопка N, правая +, refetch; vitest 264.
- floor-sample-status (0e2d958): условный sync в fill-samples; pytest storage+samples 330.


## 2026-12-02 — OCR из топологии
- topology-ocr-create (80e8abb), 4 захода: OCR-кнопка из ячейки; автосоздание записи сессии; draft-поля тары при approve; участок «КОД — Имя» + zone_verdicts в типе.
- Проверки: vitest 264; pytest ocr+storage 351. Device-check: шапка Н/З/ТИ/участок заполнены, пробы На хранении.


## 2026-12-02 — мобилка: тара из ячейки
- mobile-cell-container-view (1eb6bbd): тап по таре из ячейки открывает карточку; возврат обновляет список.
- mobile-sheet-label: строка в шторке = значения Н/З ТИ номер (TST AAA 4); mobile 420 тестов.


## 2026-12-02 — topology-locate
- topology-locate: сворачиваемая мини-схема яруса, чёрная обводка 3px + белое кольцо, Tooltip, адрес; vitest 264. Уровни — открытый пункт topology-locate-levels.


## 2026-12-02 — zones-mobile
- zones-mobile, 4 захода: модели/сервис зон (+2 теста), экран схем, визуальные схемы, зоны деревом в комнате; mobile 422 теста. Создание — zones-create-mobile, веб-кнопка — web-zone-create.


## 2026-12-02 — mobile-lint-zones (7 заходов)
- lint-чистка zones-файлов (library, package-import, spread, интерполяция); правило гейта по диагностикам — в PROJECT.md.
- Схемы уровнем выше (сброс яруса при раскрытии секции/стеллажа), «Схема зоны» в дереве, выделение уровня с подсветкой, тап=выделение/шеврон=раскрытие; mobile 422 теста.


## 2026-12-03 — web-topology-order (1 заход)
- topologyOrder.ts + 3 теста; применение в TopologyPage (дерево, rackGroups, schemeGroups, сетка ячеек, ряды зоны); prefer-const в ocrSampleAudit; web 32 теста, lint 0 ошибок.


## 2026-12-03 — web-zone-create (2 захода)
- Строка «Добавить зону» для выбранной комнаты; кнопка «Создать ряд» в пустой зоне и над схемой; web 32 теста, lint 0 ошибок; проверка в браузере — норм.


## 2026-12-03 — web-create-ux (5 заходов)
- Единый диалог создания из + комнаты (Стеллаж/Зона + авто-дети), подписи Номер/Обозначение и подсказки по иерархии, авто-адрес и авто-QR, авто-выбор свободного яруса, одна кнопка ряда, + у зоны = ряд, Стопка в тултипе; web 33 теста; проверка в браузере — норм.


## 2026-12-03 — topology-tier-order (1 заход)
- sortTiers и schemeRows сортируют по коду яруса (A–D снизу вверх / D–A сверху вниз), level_number — тай-брейк; null-уровни мобильных ярусов больше не ломают порядок; web 33 теста; браузер — норм.


## 2026-12-03 — topology-cells-batch (1 заход)
- fetchAllPages для useAllTiers и резолвов скана; useCellsForTiers — один запрос всех ячеек + cellsForTierIds; 3 теста утилиты; web 34 теста; браузер: все 13 секций с ярусами, схема быстрая — норм.


## 2026-12-03 — floor-stack-gravity (6 заходов)
- Сервис уплотнения + команда ремонта; хуки удаления/переноса/смены статуса; стопка = только ACTIVE; ремонт рабочей БД (3 тары опущены, IN_TRANSIT сняты); device-check: перенос 233 → стопка осела; полный suite зелёный.


## 2026-12-04 — place-card-web закрыт (7 заходов)
- Карточка места + Убрать с места + перенос; Хранится в (ACTIVE-only, мета-стиль, выравнивание); цвета чипов проб; floor_address backend + тест; пол-режим размещения Комната/Зона/Ряд/Стопка (nextStackLevels + тесты); легенды адресов в карточках места и ячейки; device-check подтверждён.


## 2026-12-04 — zones-crud-tree закрыт (4 захода)
- Гарды удаления ряда/стопки (409/force) + 6 тестов; правки в диалоге и узлы стопок в дереве; хуки update/delete zones.ts; описания в схеме и дереве; 409-тексты без программной терминологии; device-check подтверждён.


## 2026-12-04 — sorting-helper-zones закрыт (6 заходов)
- floor_suggestions + тесты; веб-блок стопок в помощнике; ранжирование floorsFirst; скоринг без инфляции + тест приоритета; синхронизация проб при PATCH + тесты; device-check подтверждён.


## 2026-12-04 — zones-create-mobile закрыт (2 захода)
- Создание зоны/ряда/стопки на планшете в паритете с web ZoneEntityDialog; кнопки в экране зон и дереве; 426 тестов, analyze 0/0 по файлам заходов. Девайс-чек отложен до планшета.


## 2026-12-04 — mobile-place-card закрыт (2 захода)
- Карточка стопки на планшете в паритете с web PlaceCardDialog: адрес, ярусы, тары, Открыть/Переместить/Убрать с подтверждением и PATCH снятия; 428 тестов, analyze 0/0 по файлам заходов. Девайс-чек отложен до планшета.


## 2026-12-04 — mobile-sorting-helper закрыт (3 захода)
- Помощник размещения на планшете в паритете с web SuggestPlacementDialog: модели и сервис рекомендаций, диалог Куда поставить? с ячейками и стопками, Разместить все, кнопки в реестре тары. 434 теста, analyze 0/0. Девайс-чек отложен до планшета.


## 2026-12-04 — mobile-smart-suggestions закрыт (3 захода)
- Подсказки ввода на планшете в паритете с веб SmartAutocomplete: сервис /storage/suggestions/ с контекстными фильтрами, виджет поля с фильтрацией и дописыванием «-», внедрение в поля Н/З и Диапазон проб форм создания и заполнения тары. 442 теста, analyze 0/0. Девайс-чек отложен до планшета.


## 2026-12-04 — mobile-sample-registry закрыт (3 захода)
- Реестр проб на планшете в паритете с веб: группировка Н/З+ТИ→тара→проба, фильтры, пагинация групп, утилизация с причиной и восстановление, пункт меню. 446 тестов, analyze 0/0. Ограничения паритета (пул, переход к ячейке, полное редактирование, офлайн-кэш) зафиксированы в PLAN. Девайс-чек отложен до планшета.


## 2026-12-05 — mobile-print-batches закрыт (3 захода)
- Партии печати на планшете в паритете с веб: список с созданием (Этикетки/Только QR), экран партии с действиями по статусу (готовность, печать, отмена, удаление), позиции тары, серверный PDF в системный вьювер. 450 тестов, analyze 0/0. Диалог добавления тар упрощён (зафиксировано в PLAN). Девайс-чек отложен до планшета.


## 2026-12-05 — mobile-zones-edit закрыт (3 захода)
- Правка/удаление зон, рядов и стопок на планшете: сервис удаления, description в моделях, точки входа в экране зон и карточке стопки, подтверждения удаления. 455 тестов, analyze 0/0. Топология и офлайн-создание зон вынесены в отдельные пачки. Девайс-чек отложен до планшета.


## 2026-12-07 — offline-uuid-1 (этап 1 эпика) закрыт
- uuid тары: UUIDField (unique, default uuid4), приём uuid в bulk-create, идемпотентный повтор (тот же uuid возвращает существующую тару), uuid в ContainerSerializer, миграция 0015_container_uuid, правки DATABASE.md/API.md. 4 новых теста, полный бэкенд-регресс 1109 passed.
- Раннер бэкенда: только poetry run (backend/.venv). Системный python без Django/pytest — из-за него первый прогон захода упал.


## 2026-12-07 — offline-uuid-1-fix: миграция 0015 починена
- AddField с default=uuid.uuid4 + unique=True применяет один uuid ко всем существующим строкам → IntegrityError на непустой БД. Переписано в три шага, применено к рабочей БД (89 тар), добавлен тест на разные uuid при массовом создании.
- Урок: гейт обязан проверять результат migrate (showmigrations [X]), а не только тесты и доки.


## 2026-12-07 — offline-uuid-2 (этап 2 эпика) закрыт
- Мобильный слой: uuid генерится при создании тары и уходит в payload одинаково онлайн и офлайн; SQLite v9→v10 (колонка uuid + индекс), ContainerDao.getByUuid.
- Пушер связывает локальные и серверные тары по uuid (индекс — только фолбэк для legacy-записей очереди); убрана привязка по порядку и падение при несовпадении длин.
- Единый бейдж SyncPendingBadge «Ожидает синхронизации»; «Тип #5» заменён именем типа из справочника; временный отрицательный id не показывается (карточка стопки → «Заготовка»).
- 467 тестов, analyze 0/0. Обновлён устаревший тест payload bulkCreate: uuid теперь отправляется всегда.


## 2026-12-07 — offline-uuid-3 (остаток этапа 3) закрыт
- Единые подписи тары через placeContainerLabel в реестре проб и в деталях партии печати (список позиций, диалог «Добавить тары»): временный отрицательный id не показывается, пустой номер → «Заготовка», серверный без номера → #id (паритет с веб).
- В print_batches_screen артефактов не было — файл не тронут. 469 тестов, analyze 0/0.


## 2026-12-07 — offline-uuid-3б-1 закрыт
- syncResultMessage в sync_pending_badge.dart: базовый текст результата одинаков онлайн и офлайн, несинхронизированность добавляется одной канонической фразой «Ожидает синхронизации».
- Подключено в create_containers_dialog («Создано тар: N») и catalog_create_dialog («Создано: название» — раньше офлайн название терялось). Doc-комментарии приведены в соответствие.
- 6 новых тестов, всего 475, analyze 0/0.


## 2026-12-07 — offline-uuid-3б-2 закрыт
- Реестр тары: размещение одним текстом «Тара размещена» (+ каноническая фраза при очереди); после создания показывается только подсказка, результат уже сообщил диалог.
- Заполнение проб: «Сохранено · Ожидает синхронизации»; самодельный чип «офлайн» → SyncPendingBadge(compact: false).
- Карточка тары: шапка «Тара сохранена», массовый статус «Пробы обновлены: N», размещение «Тара размещена» — одинаково онлайн и офлайн; doc-комментарии обновлены.
- 479 тестов, analyze 0/0. Урок: при вырезании блока граница должна быть привязана к началу строки, иначе indexOf ловит внутренний отступ.


## 2026-12-07 — offline-uuid-3б-3 закрыт, этап 3б завершён
- sample_edit_dialog: _showQueuedAndPop заменён на _showResultAndPop(done, queued) — 8 вызовов (4 онлайн-ветки + 4 офлайн-ветки id<0). Раньше онлайн и локальные ветки сообщений не показывали вовсе.
- Единые формулировки: Сохранено / Проба утилизирована / Проба возвращена / Проба удалена + каноническая фраза «Ожидает синхронизации» при очереди.
- 3 новых теста, всего 482, analyze 0/0. Этап 3б (единый контракт результата создания и операций) завершён целиком.


## 2026-12-07 — offline-uuid-4а (справочники) закрыт
- uuid у ResearchType/Site/Laboratory/ContainerType; приём uuid в сериализаторах + идемпотентный create через UuidIdempotentCreateMixin (повтор с тем же uuid возвращает существующую запись).
- Миграции samples 0011 и storage 0016 — трёхшаговые (AddField null → uuid каждой строке → unique), применены к непустой рабочей БД. 9 новых тестов, полный регресс 1119 passed.
- Урок: в node-пейлоадах нельзя литеральные одинарные кавычки внутри bash-строки в одинарных кавычках — команда разваливается молча; маркеры это ловят.
- Урок: grep по короткому имени миграции ([X] 0011) ловит чужие старые миграции — проверять полные имена.


## 2026-12-07 — offline-uuid-4б (мобильные справочники) закрыт
- CatalogService.create: uuid генерится на клиенте и уходит в payload одинаково онлайн и офлайн; только для site/research_type/laboratory/container_type (топология — этап 4в). Переданный uuid сохраняется.
- CatalogDao: findByUuid (чистая) + getByUuid; пушер сверяет uuid ответа (не маппит вслепую при несовпадении) и восстанавливает локальную запись по uuid, если negative id уже исчез.
- Новый генератор newUuidV4 (utils/uuid_v4.dart) без внешних зависимостей. 10 новых тестов, всего 492, analyze 0/0.


## 2026-12-07 — offline-uuid-4в (топология) закрыт
- uuid у Room/Rack/Section/Tier/Cell; миграция storage 0017 трёхшаговая, применена к непустой БД (96 строк топологии).
- Главный фикс: UuidIdempotentCreateMixin проверяет uuid ДО валидаторов уникальности (run_validation). Раньше идентичный повтор отклонялся как дубль — это касалось и справочников из 4а (скрытый дефект закрыт).
- Мобилка: withCatalogUuid расширен на топологию. 6 новых тестов, полный регресс 1125 passed, мобилка 492.
- Урок: маркер должен буквально совпадать с записанным текстом (дважды ловил сам себя: заголовок ISSUES и подсчёт uuid-полей с учётом BulkContainerSerializer).


## 2026-12-07 — unlock-address закрыт (адрес ячейки + единый генератор)
- Сервер собирает full_address ячейки в формате веба, если клиент не прислал. Снят блокер офлайн-создания топологии (клиент слал только code и падал на 400).
- Единый генератор: дубль newContainerUuid удалён, используется newUuidV4; лишний импорт сервиса убран из теста.
- Уроки: (1) страж готовности не должен ловить подстроку импорта — повторный заход молча пропускает правку; (2) `const` объявляется до первого использования; (3) после удаления функции убирать её импорт из тестов, иначе unused_import ломает гейт.


## 2026-12-07 — offline-uuid-4г (пробы) закрыт
- Заход 1 (бэкенд): fill_op_id на Sample (миграция 0012, одношаговая — поле nullable), дедупликация в fill_container_with_samples (повтор с тем же op_id возвращает созданные пробы), op_id в FillSamplesSerializer, передача во вьюхе. 3 теста.
- Заход 2 (мобилка): чистая функция fillSamplesPayload с op_id (генерация newUuidV4), вызов в fillSamples. Пейлоад общий для онлайн и офлайн — оп-ид стабилен на всю операцию. 4 теста, всего 496.
- Урок: клиент не знает ид отдельных проб (сервер раскрывает диапазоны), поэтому идемпотентность по оп-ид на операцию, а не по уде на сущность. Локальные отрицательные ид проб закрываются перечитыванием (cleanupAfterPull).


## 2026-12-07 — offline-uuid-4д закрыт (зоны/ряды/стопки)
- Заход 1 (бэкенд): миграция 0018 трёхшаговая, идемпотентные сериализаторы; 243 теста.
- Заход 2 (мобилка): офлайн-создание зон через существующую таблицу catalog без миграции БД; 501 тест.
- Уроки: (1) в каждом нод-скрипте с несколькими включениями проверять синтаксис маркеров до запуска; (2) перед написанием тестов читать конструкторы используемых классов.

2026-12-11 — fix/3.x-ocr-photo-canon (3 захода): канон на фото + сырой тултип + редактор-канон; оценка вместо принудительного зелёного; CYR_LAT +Э. 484 vitest, tsc 21.

2026-12-11 — fix/3.x-ocr-analyzer-consensus (3 захода): консенсус+палитра А+proposed/length/seq. 496 vitest, tsc 21. Device-check #81: палитра работает; выявлена отдельная задача сведения списка/фото (дубли 7, счётчики 22/29).

2026-12-14 — fix/3.x-ocr-list-photo-sync (5 заходов): canon cyr→lat, focusBoth, бинарные ошибки + причины, бейджи склеек, zone-apply merge + findStaleRange. 499 vitest, tsc 21. Остаточные дефекты (чипы-повторы, счётчики, зелёные строки с ошибками) вынесены в ocr-errors-ui.

2026-12-14 — fix/3.x-ocr-errors-ui (6 заходов): причины авто-фиксов/префикса, middle только цифры, цвет строки бинарно + причины в тултипе, дедуп чипов + plain, честные счётчики (honestCounts). 506 vitest, tsc 21. Device-check #81: счётчики сходятся (покрыто+ждут+не хватает=фото), чипы без повторов, бинарные цвета, фокус бейдж↔фото↔строка, F5.

2026-12-14 — fix/3.x-samples-check-existing (1 заход): экшен check-existing + RBAC + Q, 5 pytest-тестов (совпадение, тип сужает, пустой список, bad payload, disposed исключён). 1176 pytest. Device-check: fetch 200 existing[] с тарой/статусом, чужой тип → пусто, пустой numbers → пусто.

2026-12-14 — fix/3.x-analyzer-db-crosscheck (3 захода): помощник dbCrosscheck + хук useCheckExisting, синяя строка «уже в БД», группа «Уже в БД» в AuditAlerts (дедуп, фокус). 509 vitest, tsc 21. Device-check: оба сценария (с номерами в БД и без), POST check-existing 200, F5.

2026-12-14 — fix/3.x-approve-skip-existing (2 захода): помощник скипа (4 теста) + approve_task (2 интеграционных: частичный и полный скип). 1182 pytest. Device-check: approve с существующими номерами → skipped>0, дублей нет; свежая задача → skipped 0.

2026-12-15 — fix/3.x-tsc-debt-1 (1 заход): topology.ts аннотация деструктуризации data; SuggestPlacementDialog — SuggestResponse, ранний возврат с floor_suggestions. Рефакторинг без изменения поведения, новых тестов нет. tsc 12, vitest 509.

2026-12-15 — fix/3.x-placement-feedback (2 захода): мгновенная реакция кнопок (isPending стопки, спиннер ячейки), Promise.all для стопки, инвалидация карточки/истории в трёх onSuccess. UI-wiring, новых тестов нет; vitest 509, tsc 12. Device-check: реакция сразу, статус карточки без F5, уровни 1..N.

2026-12-15 — fix/3.x-tsc-debt-2 (1 заход): ZoneEntityDialog — типизирован payload ряда; CreateNodeDialog — qr_code секции и TierCode яруса; SamplesTreeTable — удалён мёртвый импорт. tsc 12→7, vitest 509. Device-check: создание стеллажа и зоны из «+» работает; ориентация ряда — отдельный дефект (ISSUES).

2026-12-15 — fix/3.x-ocr-speed-baseline (3 захода): 1) тайминги этапов; 2) batch_size=16, canvas_size=1600, torch 6 потоков (readtext −27%); 3) тёплый воркер-демон с фолбэком (−6.4 с на фото). 10 тестов протокола+таймингов, регресс recognize-view зелёный. Device-check: 7.6–8.0 с на фото, пакет последовательно.

2026-12-15 — fix/3.x-ocr-zones-auto (2 захода): 1) нет молчания при пустом результате авто-детекта; 2) авто-проверка полноты существующей разметки без перезаписи (zoneCompare + плашка «Проверка зон»). 4 новых теста, vitest 513. Device-check: плашка на неполной разметке, отсутствие плашки на полной, восстановление разметки из пустоты.

2026-12-15 — fix/3.x-ocr-zones-autofill (2 захода): 1) mergeMissingZones + дозаполнение черновика; 2) повторный авто-прогон при загрузке справочников (autoHadCatalogs) + мердж в кнопке «Авто-зоны». 4 новых теста (zoneAutofill), vitest 517. Device-check: сохранение номера тары через F5, авто-дополнение до 4 зон, ручная зона остаётся после кнопки и после F5.

2026-12-16 — fix/3.x-ocr-zones-render (1 заход): unitsPerScreenPx (новая чистая функция + 4 теста), ImageWithBboxes — обводка зон 2.5/1.6 экранных px и подписи 13 экранных px, подписи больше не gated by drawMode. vitest 521. Device-check: границы и подписи всех 5 зон в просмотре, толщина постоянная при зуме, новая рамка остаётся после выключения рисования и после F5.

2026-12-16 — fix/3.x-ocr-zone-reread заход 1: кроп зоны Pillow во временный JPEG + вызов ocr_runner (тёплый демон) + чистый разбор значения (тара: дробь→min, артефакты №/N; Н/З: очистка; ТИ: upper). 10 тестов, pytest 20. Device-check: список зон, перечтение проб conf 0.95, маршрут 401; тара без подсказок пусто → ISSUES, фикс заходом 2.

2026-12-16 — fix/3.x-ocr-zone-reread-hints: options в протоколе демона (allowlist/mag_ratio/preprocess), unpack_result терпит пары paragraph, should_preprocess (тара off), холодный старт демона через OCR_PYTHON. 30 тестов. Device-check: холодный/тёплый старт, пробы 0.95, маршрут 401; тара сырой текст 7 4 → value пусто (неоднозначно) → оператор на вебе.

2026-12-16 — fix/3.x-ocr-zone-reread-web: кнопка перечтения у каждого чипа зоны, инфо-плашка результата, экшен applyReread в хуке (значение сразу в поле шапки: тара/Н/З), чистые formatRereadNotice/rereadFieldPatch + 8 тестов. vitest 529, tsc 7 базовых. Device-check: перечтение тары → поле Номер тары = 3 без применения; Н/З обновляется; пробы через применение; тип тары — ручной выбор.

2026-12-16 — fix/3.x-ocr-reread-verdicts: проводка перечтения на ТИ/участок через справочники; авто-перечтение зон без значений внутри «Применить к полям»; авто-применение один раз на задачу при загрузке; память перечтений (withRereadValue) и фото-номер готовности (resolvePhotoContainerNumber). vitest 539, tsc 7 базовых. Device-check: перезагрузка → поля/пробы сами; перечтение тары → предупреждение photo гаснет; расхождение → подсказка.

2026-12-16 — fix/3.x-ocr-zones-validation: чистая валидация разметки (слова вне зон, пустые зоны с учётом памяти перечтений, пересечения пар), плашка-предупреждение в тулбаре, компактная плашка применения (compactList: 3 элемента + счётчик). vitest 557, tsc 7 базовых. Device-check: плашка базовая вне зон 1/пересечения 1–2, пустых зон нет после перечтения, применение компактное без дубля.

2026-12-16 — fix/3.x-ocr-prefill-canon: Н/З в префилле канонизируется normalizeWorkOrder (сразу 000, не ООО); авто-применение ждёт готовности справочников/префиксов (иначе 30 сырых строк при загрузке). vitest 557, tsc 7 базовых. Device-check: загрузка → Н/З канон, номер тары 3 совпадает с фото.

2026-12-16 — fix/3.x-ocr-zones-autosave: авто-сохранение (debounce ~0.9 с) и авто-применение при изменениях, кнопки Применить/Сохранить убраны; схематичная плашка наличия зон, памятка под чипами, прогресс-бар; single-flight apply + дедуп дописывания проб. vitest 563, tsc 7 базовых.

2026-12-16 — fix/3.x-ocr-zones-autosave-guard: shouldAutoFill (пустое поле или равно прошлому авто-значению), память lastAutoRef в хуке, guard на всех скалярах apply включая fallback ТИ из скобок и участка по префиксу проб; applyReread пишет память; страница передаёт текущие значения полей. vitest 566, tsc 7 базовых. Device-check: ручная правка Н/З переживает авто-применение, пустое поле заполняется автоматом.

2026-12-16 — fix/3.x-ocr-check-existing-narrow: страница шлёт в сверку контекст задачи (research_type id + work_order текущий); в чужом контексте флаг «Уже в БД» не флагует, в своём остаётся правдивым (номера тары #226 от 23.11). vitest 566, tsc 7 базовых. Device-check: ПА → 0, ДА → 29.

2026-12-16 — list-integrity закрыт оценкой без кода: список 29/«не хватает PRS» = состояние после ручного удаления строки, префилл при F5 честно восстанавливает 30; розовый = оценка bad с причинами, скрытыми в тултипе фото → вынесено reasons-visibility. Данные тары #226 не тронуты.

2026-12-17 — fix/3.x-ocr-confirm-autofix-bulk откатан (ветка удалена, правки сняты): авто-подтверждение через карту правок рассогласовало три слоя. Рабочее состояние: ручное подтверждение двойным кликом. Далее auto-fix-trusted.

2026-12-17 — fix/3.x-ocr-edits-persist: hydrated-флаг персиста (StrictMode mount больше не затирает память правок пустотой); ручные правки переживают F5. vitest 574, tsc 7 базовых. Device-check: правки живут после перезагрузки.

2026-12-17 — fix/3.x-ocr-list-sync: префилл списка от edited words (правки живут в списке после F5, сырая строка не возвращается); порядок внутри скважины по канону из полей (rangeOrderKey), а не по rawInput (исправленная строка не уезжает наверх). vitest 577, tsc 7 базовых. Device-check: 077 между 076 и 078 после F5 и правки.

2026-12-17 — fix/3.x-ocr-ack-persist: подтверждения правок персистятся (ackStorage, ключ wms-ocr-ack-<задача>), восстанавливаются на mount вместе с картой правок; forget/clear снимают оба ключа. vitest 580, tsc 7 базовых. Device-check: после F5 чип «подтверждено вручную», повторного подтверждения нет.

2026-12-17 — fix/3.x-ocr-panel-collapse: панель правок свёрнута по умолчанию, заголовок одной строкой со счётчиками (всего/авто/вручную/не подтверждено; editPanelCounts + 3 теста), раскрытие по клику; чипы/вердикты/«Подтвердить» прежние. vitest 583, tsc 7 базовых. Device-check: строка-заголовок, счётчики сходятся, раскрытие/сворачивание работает.

2026-12-17 — fix/3.x-ocr-auto-fix-trusted (2 захода): анализатор доверяет авто-фиксам канонизатора (причина «исправлено автоматически» убрана, оценка ok без кликов); текст бокса/редактора фото и label строки списка = канон (normalizeToken + rangeDisplayLabel, нули вместо буквы O); устаревший тест оценок актуализирован (§12.4). vitest 574, tsc 7 базовых. Device-check стадии 1-2 ок; персист и список вынесены в edits-persist/list-sync.

2026-12-17 — метрики серии OCR-проверки (§16.3): пачек влито 7 (reasons-visibility, trusted, edits-persist, list-sync, ack-persist, panel-collapse + docs-пачки); откатов 1 (confirm-autofix-bulk по §10); «не норм» с первого прогона 5 из 7; идей отложено 4 (confirm-free, header-zones, zones-ui, learned-ui); правил добавлено 6 (RULES §17). Уроки: guard-маркер = дословная подстрока добавленного; шаблоны со скобками грепать grep -F; персист state молчит до восстановления (StrictMode); фото/список/счётчики питаются одним каноном анализатора.
