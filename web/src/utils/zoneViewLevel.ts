/**
 * Уровни схемы напольной зоны (topology-locate-levels-zones).
 *
 * Переключатель Зона|Ряд|Стопка сужает охват схемы:
 * зона — обзор всех рядов, ряд — стопки выбранного ряда,
 * стопка — ярусы одной стопки. Уровень доступен, если выбран
 * соответствующий узел; запрошенный уровень прижимается
 * к самому глубокому доступному.
 *
 * Не путать с ZoneSchemeLevel из API: там числовой ярус стопки.
 */

/// Уровень просмотра схемы зоны.
export type ZoneViewLevel = "zone" | "row" | "place";

/// Подписи уровней для переключателя (единые для веб и планшета).
export const ZONE_VIEW_LEVEL_LABELS: Record<ZoneViewLevel, string> = {
    zone: "Зона",
    row: "Ряд",
    place: "Стопка",
};

/// Порядок уровней от мелкого к глубокому.
const LEVEL_ORDER: ZoneViewLevel[] = ["zone", "row", "place"];

/// Что выбрано в дереве зоны.
export interface ZoneSelection {
    zoneId: number | null;
    rowId: number | null;
    placeId: number | null;
}

function isAvailable(level: ZoneViewLevel, sel: ZoneSelection): boolean {
    if (level === "place") return sel.placeId !== null;
    if (level === "row") return sel.rowId !== null;
    return sel.zoneId !== null;
}

/// Доступные уровни при текущем выборе, от мелкого к глубокому.
export function availableZoneLevels(sel: ZoneSelection): ZoneViewLevel[] {
    return LEVEL_ORDER.filter((lvl) => isAvailable(lvl, sel));
}

/// Уровень по умолчанию — самый глубокий доступный; ничего не выбрано — null.
export function defaultZoneLevel(sel: ZoneSelection): ZoneViewLevel | null {
    const avail = availableZoneLevels(sel);
    return avail.length > 0 ? avail[avail.length - 1] : null;
}

/// Запрошенный уровень, прижатый к самому глубокому доступному.
/// Запрос null — уровень по умолчанию; ничего не выбрано — null.
export function clampZoneLevel(
    requested: ZoneViewLevel | null,
    sel: ZoneSelection,
): ZoneViewLevel | null {
    const fallback = defaultZoneLevel(sel);
    if (requested === null) return fallback;
    if (fallback === null) return null;
    const requestedIdx = LEVEL_ORDER.indexOf(requested);
    const fallbackIdx = LEVEL_ORDER.indexOf(fallback);
    return LEVEL_ORDER[Math.min(requestedIdx, fallbackIdx)];
}

/// Состояние выбора после клика по названию ряда на схеме.
export function rowPickState(rowId: number): { rowId: number; placeId: null; level: ZoneViewLevel } {
    return { rowId, placeId: null, level: "row" };
}

/// Состояние выбора после клика по названию стопки на схеме.
export function placePickState(
    placeId: number,
    rowId: number,
): { rowId: number; placeId: number; level: ZoneViewLevel } {
    return { rowId, placeId, level: "place" };
}