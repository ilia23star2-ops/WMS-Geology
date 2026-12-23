/**
 * Сводка счётчиков панели зон (zones-ui, 2026-12-23).
 * Вынесено из JSX ZoneDrawToolbar: порядок и текст должны быть покрыты тестами,
 * иначе при переезде панели в фото счётчики незаметно поменяются.
 */
export interface ZonePanelCounters {
    zones: number;
    previewCount: number;
    dirty: boolean;
    saving: boolean;
    savedCount: number | null;
}

/** «Зон: 5 · читается значений: 14 · сохранено: 5» — порядок как в прежней панели. */
export function zonePanelSummary(c: ZonePanelCounters): string {
    let s = "Зон: " + c.zones;
    if (c.previewCount > 0) s += " · читается значений: " + c.previewCount;
    if (c.dirty) s += " · авто-сохранение…";
    if (c.saving) s += " · сохраняем…";
    if (c.savedCount !== null) s += " · сохранено: " + c.savedCount;
    return s;
}