# AUDIT.md — аудит док-системы

> Финальный аудит миграции блочных доков (П1-П4, 2026-12-17).
> Обновляется вручную при крупных изменениях.

<!-- b:summary -->
## [итоги миграции]

### П1 docs-system (закрыта)
- Ядро `wms-docs`: 13 команд (blocks/get/append/replace/new issue/find/index/counters/close/retire/lint/verify/handoff).
- Блочный стандарт в TEMPLATES.md (§8).
- Умная функция `wms-docs` в COMMANDS.md §13.2/13.3 (экран + буфер + ИТОГ).
- Защита от перезаписи хвостов (блоки >100 строк).

### П2 docs-system-ops (закрыта)
- Операции `close/retire/lint/verify/handoff` + тесты.
- Точный фильтр дублей в lint (исключены декор/поля записей).
- Универсальная обёртка `wms-run` для любых команд/алиасов.

### П3 migration-a (закрыта)
- CONTEXT: 6 блоков (where/pitfalls/reading/queue/counters gen/log), хвост-лог (400 строк) перенесён в PROGRESS [хроника].
- PROGRESS: титул на первую строку + блок [серии] (указатели на 2.x-web/mobile, 3.x-offline/migration).
- ISSUES: блоки [открытые]/[архив].
- PLAN: 8 блоков (active/next/discuss/features/techdebt/later/arch/roadmap).
- Перенос §17 из RULES в PROJECT.

### П4 migration-b (закрыта)
- DECISIONS: 4 блока (summaries/details/glossary/not-mean).
- TESTING: 4 блока (levels/run/state/unit).
- INDEX.md — оглавление всех блоков во всех доках.

<!-- b:current -->
## [текущее состояние]

- **Блочные доки:** CONTEXT, PROGRESS, ISSUES, PLAN, DECISIONS, TESTING, LESSONS, INDEX.
- **verify:** 17 доков целы.
- **lint:** 6 замечаний (исторические дубли в PLAN/PROGRESS/DECISIONS — легитимная история, не баги).
- **Операции:** `wms-docs close/retire/append/replace` работают на блочных доках.

<!-- b:debt -->
## [остатки]

- 6 ⚠ из lint — исторические повторы (девайс-чеки отложены, очередь мобильная, Web: 24 юнит-теста, оверлей зон). Не чиним — это история.
- Хвостовые заметки в ISSUES (после "Решённые") не помечены статусами ✅/🟡 — отложено в П6.
- CI-lint (автоматическая проверка целостности) — в очереди П5 заход 3.

<!-- toc:auto -->
